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

function makeHarness({ canTrackDownloads = false } = {}) {
  const events = [];
  const downloadResolvers = [];
  let releasePrint = null;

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
    generateMarkdown() { events.push('generate-markdown'); return '# chat'; },
    generateHTML(title, conversation, mode, sources, options) {
      events.push(options && options.pdfMode ? 'generate-pdf-html' : 'generate-html');
      return '<html></html>';
    },
    sanitizeFilename(value) { return value; },
    downloadFile(content, filename, mime, waitForCompletion) {
      events.push('download:' + filename + ':wait=' + waitForCompletion);
      if (!waitForCompletion) return Promise.resolve({});
      return new Promise(resolve => downloadResolvers.push(() => resolve({})));
    },
    printHTMLInPageFrame() {
      events.push('print-pdf');
      return new Promise(resolve => {
        releasePrint = () => {
          events.push('print-complete');
          resolve();
        };
      });
    },
    abxWaitForNextDownload(completedFilename, nextFilename) {
      events.push('manual-download-step:' + completedFilename + '->' + nextFilename);
      return Promise.resolve();
    },
    abxCanUseAutomaticSequentialDownloads() { return canTrackDownloads; },
    async sleep() {},
    alert(message) { events.push('alert:' + message); },
    console: { error() {} }
  };

  vm.createContext(sandbox);
  vm.runInContext(exportFunction + '\nthis.startExport = startExport;', sandbox);
  return {
    sandbox,
    events,
    resolveNextDownload() {
      const resolve = downloadResolvers.shift();
      assert.ok(resolve, 'a completion-aware download is pending');
      resolve();
    },
    releasePrint() {
      assert.ok(releasePrint, 'the PDF print flow is pending');
      const resolve = releasePrint;
      releasePrint = null;
      resolve();
    }
  };
}

async function flushMicrotasks() {
  for (let i = 0; i < 12; i++) await Promise.resolve();
  await new Promise(resolve => setImmediate(resolve));
  for (let i = 0; i < 8; i++) await Promise.resolve();
}

// Case 1: HTML + PDF, sequential option OFF, manager supports reliable
// completion callbacks. The HTML Save As operation must finish before print.
{
  const h = makeHarness({ canTrackDownloads: true });
  const pending = h.sandbox.startExport(
    'chat', false, true, 'auto', true, 'printing', 'printing', false, false
  );
  await flushMicrotasks();

  assert.ok(h.events.includes('download:chat.html:wait=true'),
    'PDF co-export uses the completion-aware download API even when sequential mode is off');
  assert.ok(!h.events.includes('print-pdf'),
    'PDF printing does not start while the HTML Save As operation is pending');
  assert.ok(!h.events.some(value => value.startsWith('manual-download-step:')),
    'no manual continuation popup is used');

  h.resolveNextDownload();
  await flushMicrotasks();
  assert.ok(h.events.includes('print-pdf'),
    'PDF printing starts after the HTML download completion callback');
  h.releasePrint();
  await pending;
}

// Case 2: Markdown + HTML + PDF, sequential option OFF. Supported managers
// complete each selected download before starting the next and before printing.
{
  const h = makeHarness({ canTrackDownloads: true });
  const pending = h.sandbox.startExport(
    'chat', true, true, 'auto', true, 'printing', 'printing', false, false
  );
  await flushMicrotasks();
  assert.ok(h.events.includes('download:chat.md:wait=true'), 'Markdown uses completion-aware download');
  assert.ok(!h.events.some(value => value.startsWith('download:chat.html:')),
    'HTML waits until Markdown Save As completes');
  assert.ok(!h.events.includes('print-pdf'), 'PDF waits until both downloads complete');

  h.resolveNextDownload();
  await flushMicrotasks();
  assert.ok(h.events.includes('download:chat.html:wait=true'), 'HTML starts after Markdown completes');
  assert.ok(!h.events.includes('print-pdf'), 'PDF still waits for HTML completion');

  h.resolveNextDownload();
  await flushMicrotasks();
  assert.ok(h.events.includes('print-pdf'), 'PDF starts after all companion downloads complete');
  h.releasePrint();
  await pending;
  assert.ok(!h.events.some(value => value.startsWith('manual-download-step:')),
    'no manual continuation popup is used on the supported manager');
}

// Case 3: The manager cannot report Save As completion. Print first, then start
// ordinary downloads, so the native print dialog never overlaps a download dialog.
{
  const h = makeHarness({ canTrackDownloads: false });
  const pending = h.sandbox.startExport(
    'chat', false, true, 'auto', true, 'printing', 'printing', false, false
  );
  await flushMicrotasks();
  assert.ok(h.events.includes('print-pdf'), 'PDF is opened first when completion callbacks are unavailable');
  assert.ok(!h.events.some(value => value.startsWith('download:')),
    'downloads are not started while the print dialog is pending');
  h.releasePrint();
  await flushMicrotasks();
  assert.ok(h.events.includes('download:chat.html:wait=false'),
    'ordinary HTML download starts after the print flow returns');
  await pending;
  assert.ok(!h.events.some(value => value.startsWith('manual-download-step:')),
    'no additional PDF-specific prompt is used');
}

// Case 4: PDF-only export remains the normal native print flow.
{
  const h = makeHarness({ canTrackDownloads: false });
  const pending = h.sandbox.startExport(
    'chat', false, false, 'auto', true, 'printing', 'printing', false, false
  );
  await flushMicrotasks();
  assert.ok(h.events.includes('print-pdf'), 'PDF-only export prints normally');
  assert.ok(!h.events.some(value => value.startsWith('download:')),
    'PDF-only export does not create download operations');
  h.releasePrint();
  await pending;
}

// Case 5: Non-PDF exports retain the existing sequential-setting behavior.
{
  const h = makeHarness({ canTrackDownloads: true });
  const pending = h.sandbox.startExport(
    'chat', false, true, 'auto', true, false, 'printing', false, false
  );
  await pending;
  assert.ok(h.events.includes('download:chat.html:wait=false'),
    'HTML-only export still uses native browser download when sequential mode is off');
  assert.ok(!h.events.includes('print-pdf'), 'HTML-only export does not open PDF printing');
}

console.log('PASS automatic PDF co-export sequencing, unsupported-manager print-first fallback, PDF-only flow, and unchanged non-PDF downloads. Offline orchestration regression only.');
