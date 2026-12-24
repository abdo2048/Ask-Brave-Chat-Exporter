#!/usr/bin/env node
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const file = process.argv[2];
if (!file) {
  console.error('Usage: node tests/test_pdf_preview_timeout.mjs candidate.js');
  process.exit(1);
}
const src = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
new vm.Script(src, { filename: file });
const start = src.indexOf('function printHTMLInPopup(');
const end = src.indexOf('\n}\n', start);
assert.ok(start >= 0 && end > start, 'printHTMLInPopup function region exists');
const fn = src.slice(start, end + 3);

async function simulate() {
  let nextTimer = 0;
  let loadTimerId = null;
  let loadHandler = null;
  let activeLoadTimerAtPrint = null;
  let printCalls = 0;
  const timers = new Map();
  const status = { style: {} };
  const closeButton = { style: {}, addEventListener() {} };
  const frame = {
    style: {},
    addEventListener(type, handler) { if (type === 'load') loadHandler = handler; },
    removeEventListener(type, handler) { if (type === 'load' && loadHandler === handler) loadHandler = null; },
    contentDocument: {
      body: {}, title: 'Test preview', fonts: { ready: Promise.resolve() },
      querySelector(selector) { return selector === '.container' ? {} : null; }
    },
    contentWindow: {
      location: { href: 'about:srcdoc' },
      focus() {},
      print() {
        printCalls++;
        activeLoadTimerAtPrint = timers.has(loadTimerId);
        // Firefox may keep running timers while the native print dialog is open.
        // Simulate the 20-second load timer firing during that modal wait.
        if (timers.has(loadTimerId)) timers.get(loadTimerId)();
      }
    }
  };
  const outer = {
    title: '', open() {}, write() {}, close() {},
    getElementById(id) {
      if (id === 'abx-print-frame') return frame;
      if (id === 'abx-print-status') return status;
      if (id === 'abx-print-close') return closeButton;
      return null;
    }
  };
  const printWindow = {
    closed: false, document: outer,
    addEventListener() {}, focus() {}, close() { this.closed = true; }
  };
  const context = vm.createContext({
    URL: { revokeObjectURL() {} },
    Promise,
    navigator: { userAgent: 'Mozilla/5.0 Firefox/150.0' },
    prepareSandboxedPrintHTML: value => value,
    setTimeout(callback, delay) {
      const id = ++nextTimer;
      timers.set(id, callback);
      if (delay === 20000) loadTimerId = id;
      return id;
    },
    clearTimeout(id) { timers.delete(id); }
  });
  vm.runInContext(fn, context);
  const pending = context.printHTMLInPopup(printWindow,
    '<html><head></head><body><div class="container"></div></body></html>');
  assert.ok(loadHandler, 'preview load handler was registered');
  loadHandler();
  await Promise.resolve();
  await Promise.resolve();
  return { pending, get printCalls() { return printCalls; }, activeLoadTimerAtPrint: () => activeLoadTimerAtPrint, timers };
}

const result = await simulate();
await result.pending;
assert.equal(result.printCalls, 1, 'print dialog is still invoked');
assert.equal(result.activeLoadTimerAtPrint(), false,
  'the preview-load timeout is cleared before the native print dialog can remain open');
console.log('PASS validated preview load clears its timeout before printing; a long Firefox print dialog cannot raise the load-timeout error. Offline mocked-browser regression only.');
