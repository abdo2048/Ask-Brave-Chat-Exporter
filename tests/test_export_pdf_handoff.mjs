#!/usr/bin/env node
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const file = process.argv[2];
if (!file) {
  console.error('Usage: node test_export_pdf_handoff.mjs local-build.js');
  process.exit(1);
}

const source = fs.readFileSync(file, 'utf8');
const start = source.indexOf('async function startExport(');
const marker = '\n\n/* =========================================================================\n * CLIPBOARD-WRITE CAPTURE';
const end = source.indexOf(marker, start);
assert.ok(start >= 0 && end > start, 'startExport function region exists');
const exportFunction = source.slice(start, end);

function makeHarness({ automaticDownloads = false } = {}) {
  const events = [];
  let releaseHandoff;
  const handoffPending = new Promise(resolve => { releaseHandoff = resolve; });

  const sandbox = {
    Promise,
    Error,
    CONFIG: { EXPORT_MODE: 'auto' },
    showOverlay() { events.push('show-overlay'); },
    updateOverlay(message) { events.push('overlay:' + message); },
    hideOverlay() { events.push('hide-overlay'); },
    abxBeginExportDiagnostics() { return { counts: {} }; },
    abxUpdateExportDiagnostics() {},
    abxFinishExportDiagnostics() {},
    async abxBuildVisibleConversation() {
      events.push('capture');
      return { conversation: [], usedMode: 'auto' };
    },
    getCurrentChatURL() { return 'https://search.brave.com/'; },
    generateHTML() { events.push('generate-html'); return '<html></html>'; },
    sanitizeFilename(value) { return value; },
    async downloadFile(content, filename, mime, waitForCompletion) {
      events.push('download:' + filename + ':wait=' + waitForCompletion);
      return {};
    },
    async printHTMLInPageFrame() { events.push('print-pdf'); },
    abxWaitForNextDownload(completedFilename, nextFilename, buttonText) {
      events.push('handoff:' + completedFilename + '->' + nextFilename + ':' + buttonText);
      return handoffPending;
    },
    abxCanUseAutomaticSequentialDownloads() { return automaticDownloads; },
    async sleep() {},
    alert(message) { events.push('alert:' + message); },
    console: { error() {} }
  };

  vm.createContext(sandbox);
  vm.runInContext(exportFunction + '\nthis.startExport = startExport;', sandbox);
  return { sandbox, events, releaseHandoff };
}

async function flushMicrotasks() {
  for (let i = 0; i < 12; i++) await Promise.resolve();
}

// Case 1: HTML + PDF with sequential downloads disabled. The print path must
// wait for an explicit handoff after the browser has handled the HTML download.
{
  const h = makeHarness();
  const pending = h.sandbox.startExport(
    'chat', false, true, 'auto', true, 'printing', 'printing', false, false
  );
  await flushMicrotasks();

  const downloadIndex = h.events.findIndex(value => value.startsWith('download:chat.html:'));
  const handoffIndex = h.events.findIndex(value => value.startsWith('handoff:chat.html->PDF print preview:'));
  assert.ok(downloadIndex >= 0, 'HTML download is started');
  assert.ok(handoffIndex > downloadIndex, 'PDF handoff is requested after the HTML download starts');
  assert.ok(!h.events.includes('print-pdf'), 'PDF printing waits for the user handoff');

  h.releaseHandoff();
  await pending;
  assert.ok(h.events.indexOf('print-pdf') > handoffIndex, 'PDF printing starts only after the handoff is released');
}

// Case 2: PDF-only export has no preceding download and must not show a handoff.
{
  const h = makeHarness();
  const pending = h.sandbox.startExport(
    'chat', false, false, 'auto', true, 'printing', 'printing', false, false
  );
  await pending;
  assert.ok(!h.events.some(value => value.startsWith('handoff:')), 'PDF-only export has no download handoff');
  assert.ok(h.events.includes('print-pdf'), 'PDF-only export prints normally');
}

// Case 3: Supported automatic sequencing waits through its download callback
// path and must not add the manual handoff.
{
  const h = makeHarness({ automaticDownloads: true });
  const pending = h.sandbox.startExport(
    'chat', false, true, 'auto', true, 'printing', 'printing', false, true
  );
  await pending;
  assert.ok(!h.events.some(value => value.startsWith('handoff:')), 'automatic sequencing does not show the manual handoff');
  assert.ok(h.events.indexOf('print-pdf') > h.events.findIndex(value => value.startsWith('download:')),
    'PDF printing follows the automatically sequenced HTML download');
}

console.log('PASS PDF handoff after non-automatic downloads, PDF-only flow, and automatic sequencing. Offline orchestration regression only.');
