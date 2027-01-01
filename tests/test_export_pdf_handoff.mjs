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
  let releaseManualStep = null;
  const manualStepPending = new Promise(resolve => { releaseManualStep = resolve; });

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
    printHTMLInPageFrame(html, suggestedFilename) {
      events.push('print-pdf');
      events.push('print-filename:' + suggestedFilename);
      return new Promise(resolve => {
        releasePrint = () => {
          events.push('print-complete');
          resolve();
        };
      });
    },
    abxWaitForNextDownload(completedFilename, nextFilename) {
      events.push('manual-download-step:' + completedFilename + '->' + nextFilename);
      return manualStepPending;
    },
    abxGetAutomaticDownloadCapability() {
      return {
        supported: canTrackDownloads,
        scriptHandler: canTrackDownloads ? 'TestManager' : 'UnsupportedManager',
        browser: canTrackDownloads ? 'Chromium' : 'Unknown',
        downloadMode: canTrackDownloads ? 'browser' : 'native',
        reason: canTrackDownloads ? 'browser-api-completion-callbacks' : 'browser-api-mode-not-enabled'
      };
    },
    async sleep() {},
    alert(message) { events.push('alert:' + message); },
    console: {
      info(message, details) {
        events.push('console:' + message + ':' + (details && details.reason || 'no-reason'));
      },
      error() {}
    }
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
    },
    releaseManualStep() {
      assert.ok(releaseManualStep, 'the manual sequential continuation is pending');
      const resolve = releaseManualStep;
      releaseManualStep = null;
      resolve();
    }
  };
}

async function flushMicrotasks() {
  for (let i = 0; i < 12; i++) await Promise.resolve();
  await new Promise(resolve => setImmediate(resolve));
  for (let i = 0; i < 8; i++) await Promise.resolve();
}

// Case 1: One companion download + PDF, Sequential OFF. Wait for its Save As
// operation to finish before opening the print dialog.
{
  const h = makeHarness({ canTrackDownloads: true });
  const pending = h.sandbox.startExport(
    'chat', false, true, 'auto', true, 'printing', 'printing', false, false
  );
  await flushMicrotasks();
  assert.ok(h.events.includes('download:chat.html:wait=true'),
    'PDF co-export uses completion-aware download for its one companion file');
  assert.ok(!h.events.includes('print-pdf'),
    'PDF printing waits for the companion download to complete');

  h.resolveNextDownload();
  await flushMicrotasks();
  assert.ok(h.events.includes('print-pdf'),
    'PDF printing starts after the HTML completion callback');
  assert.ok(h.events.includes('print-filename:chat'),
    'PDF print receives the same sanitized export title used by companion filenames');
  h.releasePrint();
  await pending;
}

// Case 2: Markdown + HTML + PDF, Sequential OFF. Launch both companion
// downloads in parallel but wait for both before native PDF printing.
{
  const h = makeHarness({ canTrackDownloads: true });
  const pending = h.sandbox.startExport(
    'chat', true, true, 'auto', true, 'printing', 'printing', false, false
  );
  await flushMicrotasks();
  assert.ok(h.events.includes('download:chat.md:wait=true'), 'Markdown uses GM_download');
  assert.ok(h.events.includes('download:chat.html:wait=true'),
    'HTML starts without waiting for Markdown when Sequential is OFF');
  assert.equal(h.events.includes('print-pdf'), false,
    'PDF waits while both Save As operations are unresolved');

  h.resolveNextDownload();
  await flushMicrotasks();
  assert.equal(h.events.includes('print-pdf'), false,
    'PDF still waits for the second companion download');
  h.resolveNextDownload();
  await flushMicrotasks();
  assert.ok(h.events.includes('print-pdf'),
    'PDF starts only after both parallel downloads complete');
  h.releasePrint();
  await pending;
}

// Case 3: Markdown + HTML + PDF, Sequential ON. The optional setting
// serializes the companion downloads before PDF printing.
{
  const h = makeHarness({ canTrackDownloads: true });
  const pending = h.sandbox.startExport(
    'chat', true, true, 'auto', true, 'printing', 'printing', false, true
  );
  await flushMicrotasks();
  assert.ok(h.events.includes('download:chat.md:wait=true'), 'Markdown starts first');
  assert.equal(h.events.some(value => value.startsWith('download:chat.html:')), false,
    'HTML waits for Markdown');
  assert.equal(h.events.includes('print-pdf'), false, 'PDF waits for both downloads');

  h.resolveNextDownload();
  await flushMicrotasks();
  assert.ok(h.events.includes('download:chat.html:wait=true'), 'HTML starts after Markdown');
  assert.equal(h.events.includes('print-pdf'), false, 'PDF still waits for HTML');

  h.resolveNextDownload();
  await flushMicrotasks();
  assert.ok(h.events.includes('print-pdf'), 'PDF starts after the second download completes');
  h.releasePrint();
  await pending;
}

// Case 4: Without completion callbacks, PDF prints first. Sequential OFF
// preserves parallel ordinary downloads after the print flow returns.
{
  const h = makeHarness({ canTrackDownloads: false });
  const pending = h.sandbox.startExport(
    'chat', true, true, 'auto', true, 'printing', 'printing', false, false
  );
  await flushMicrotasks();
  assert.ok(h.events.includes('print-pdf'), 'PDF is opened first without completion callbacks');
  assert.equal(h.events.some(value => value.startsWith('download:')), false,
    'downloads do not start while the print dialog is pending');

  h.releasePrint();
  await flushMicrotasks();
  assert.ok(h.events.includes('download:chat.md:wait=false'), 'Markdown starts after print');
  assert.ok(h.events.includes('download:chat.html:wait=false'), 'HTML also starts after print');
  assert.equal(h.events.some(value => value.startsWith('manual-download-step:')), false,
    'Sequential OFF does not introduce a continuation popup');
  await pending;
}

// Case 5: Without completion callbacks, Sequential ON retains the original
// opt-in manual fallback between multiple non-PDF downloads.
{
  const h = makeHarness({ canTrackDownloads: false });
  const pending = h.sandbox.startExport(
    'chat', true, true, 'auto', true, 'printing', 'printing', false, true
  );
  await flushMicrotasks();
  assert.ok(h.events.includes('print-pdf'), 'PDF is opened before unsupported downloads');
  assert.equal(h.events.some(value => value.startsWith('download:')), false,
    'no downloads start during printing');

  h.releasePrint();
  await flushMicrotasks();
  assert.ok(h.events.includes('download:chat.md:wait=false'), 'first file starts after print');
  assert.ok(h.events.some(value => value.startsWith('manual-download-step:chat.md->chat.html')),
    'existing sequential fallback appears only when the setting is ON');
  assert.ok(h.events.includes('console:[ABX] Download sequencing capability::browser-api-mode-not-enabled'),
    'unsupported mode is recorded before the manual Continue fallback appears');
  assert.equal(h.events.includes('download:chat.html:wait=false'), false,
    'second file waits for the existing Continue action');
  h.releaseManualStep();
  await flushMicrotasks();
  assert.ok(h.events.includes('download:chat.html:wait=false'),
    'HTML starts after the user continues the existing sequential fallback');
  await pending;
}

// Case 6: PDF-only export remains the normal print flow.
{
  const h = makeHarness({ canTrackDownloads: false });
  const pending = h.sandbox.startExport(
    'chat', false, false, 'auto', true, 'printing', 'printing', false, false
  );
  await flushMicrotasks();
  assert.ok(h.events.includes('print-pdf'), 'PDF-only export prints normally');
  assert.equal(h.events.some(value => value.startsWith('download:')), false,
    'PDF-only export creates no companion downloads');
  h.releasePrint();
  await pending;
}

// Case 7: Non-PDF HTML export still uses the ordinary anchor path when OFF.
{
  const h = makeHarness({ canTrackDownloads: true });
  const pending = h.sandbox.startExport(
    'chat', false, true, 'auto', true, false, 'printing', false, false
  );
  await pending;
  assert.ok(h.events.includes('download:chat.html:wait=false'),
    'HTML-only export retains native browser download when Sequential is OFF');
  assert.equal(h.events.includes('print-pdf'), false, 'HTML-only export does not open print');
}

console.log('PASS PDF co-export ordering, Sequential OFF parallel semantics, Sequential ON ordering, unsupported-manager fallback, and unchanged non-PDF downloads. Offline orchestration regression only.');
