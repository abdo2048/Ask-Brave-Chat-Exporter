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

const start = src.indexOf('function printHTMLInPageFrame(html, suggestedFilename) {');
const marker = '\n\n/* =========================================================================\n * EXPORT FLOW';
const end = src.indexOf(marker, start);
assert.ok(start >= 0 && end > start, 'printHTMLInPageFrame function region exists');
const fn = src.slice(start, end);

class FakeElement {
  constructor(tagName) {
    this.tagName = tagName;
    this.id = '';
    this.title = '';
    this.textContent = '';
    this.style = {};
    this.attributes = {};
    this.children = [];
    this.parentNode = null;
    this.listeners = new Map();
    this._srcdoc = '';
  }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  appendChild(child) {
    child.parentNode = this;
    this.children.push(child);
    return child;
  }
  remove() {
    if (!this.parentNode) return;
    this.parentNode.children = this.parentNode.children.filter(child => child !== this);
    this.parentNode = null;
  }
  addEventListener(type, callback, options = {}) {
    const list = this.listeners.get(type) || [];
    list.push({ callback, once: !!options.once });
    this.listeners.set(type, list);
  }
  removeEventListener(type, callback) {
    const list = this.listeners.get(type) || [];
    this.listeners.set(type, list.filter(item => item.callback !== callback));
  }
  dispatch(type) {
    const list = [...(this.listeners.get(type) || [])];
    for (const item of list) {
      if (item.once) this.removeEventListener(type, item.callback);
      item.callback.call(this, { type, target: this });
    }
  }
  click() { this.dispatch('click'); }
  querySelector(selector) {
    const id = selector.startsWith('#') ? selector.slice(1) : null;
    const visit = node => {
      for (const child of node.children) {
        if (id && child.id === id) return child;
        const nested = visit(child);
        if (nested) return nested;
      }
      return null;
    };
    return visit(this);
  }
  set srcdoc(value) {
    this._srcdoc = value;
    queueMicrotask(() => this.dispatch('load'));
  }
  get srcdoc() { return this._srcdoc; }
}

async function settleMicrotasks() {
  for (let i = 0; i < 12; i++) await Promise.resolve();
  await new Promise(resolve => setImmediate(resolve));
  for (let i = 0; i < 8; i++) await Promise.resolve();
}

function makeHarness(beforePrintResults, printDurations = [], printErrors = []) {
  let nextTimerId = 0;
  let fakeNow = 1000;
  const FakeDate = { now: () => fakeNow };
  const timers = new Map();
  const created = [];
  const printCalls = [];
  const body = new FakeElement('body');
  let currentDocumentTitle = 'Original Brave tab title - Ask Brave';
  const fakeDocument = {
    get title() { return currentDocumentTitle; },
    set title(value) { currentDocumentTitle = String(value); },
    body,
    documentElement: body,
    visibilityState: 'visible',
    hasFocus: () => true,
    createElement(tag) {
      const el = new FakeElement(tag);
      created.push(el);
      if (tag === 'iframe') {
        el.contentDocument = {
          body: {},
          title: 'Synthetic PDF preview',
          fonts: { ready: Promise.resolve() },
          querySelector(selector) {
            return selector === '.container' ? {} : null;
          }
        };
        el.contentWindow = {
          listeners: new Map(),
          addEventListener: FakeElement.prototype.addEventListener,
          removeEventListener: FakeElement.prototype.removeEventListener,
          dispatch: FakeElement.prototype.dispatch,
          focus() {},
          print() {
            const index = printCalls.length;
            printCalls.push({
              beforeprint: !!beforePrintResults[index],
              documentTitle: fakeDocument.title,
              loadTimeoutStillActive: [...timers.values()].some(item => item.delay === 20000)
            });
            fakeNow += Number(printDurations[index] || 0);
            if (printErrors[index]) throw new Error('mock print failure');
            if (beforePrintResults[index]) this.dispatch('beforeprint');
          }
        };
      }
      return el;
    }
  };

  const context = vm.createContext({
    Promise,
    Date: FakeDate,
    Error,
    String,
    Math,
    JSON,
    requestAnimationFrame(callback) {
      Promise.resolve().then(() => callback(fakeNow));
      return ++nextTimerId;
    },
    navigator: { userAgent: 'Mozilla/5.0 Firefox/150.0' },
    window: { focus() {} },
    document: fakeDocument,
    prepareSandboxedPrintHTML: value => value,
    setTimeout(callback, delay) {
      const id = ++nextTimerId;
      timers.set(id, { callback, delay });
      return id;
    },
    clearTimeout(id) { timers.delete(id); },
    console: { info() {}, warn() {}, error() {} }
  });
  vm.runInContext(`${fn}\nthis.printHTMLInPageFrame = printHTMLInPageFrame;`, context);
  return { context, body, created, printCalls, timers, documentTitle: () => fakeDocument.title };
}

// Case 1: Firefox enters the print algorithm. The preview-load timeout must
// already be cleared, and the temporary preview must close when print() returns.
{
  const h = makeHarness([true]);
  const pending = h.context.printHTMLInPageFrame(
    '<html><head></head><body><div class="container"></div></body></html>',
    'Expected Export Filename'
  );
  await settleMicrotasks();
  await pending;
  assert.equal(h.printCalls.length, 1, 'automatic print is invoked once');
  assert.equal(h.printCalls[0].loadTimeoutStillActive, false,
    'preview-load timeout is cleared before the native print flow');
  assert.equal(h.printCalls[0].documentTitle, 'Expected Export Filename',
    'native print sees the sanitized export filename as the initiating tab title');
  assert.equal(h.documentTitle(), 'Original Brave tab title - Ask Brave',
    'the original Brave tab title is restored after print returns');
  assert.equal(h.body.children.length, 0,
    'successful automatic print removes the temporary preview');
}

// Case 2: print() returns without beforeprint. Keep the preview and expose a
// retry control; a trusted retry that enters printing then closes the preview.
{
  const h = makeHarness([false, true]);
  const pending = h.context.printHTMLInPageFrame(
    '<html><head></head><body><div class="container"></div></body></html>',
    'Expected Export Filename'
  );
  await settleMicrotasks();
  assert.equal(h.printCalls.length, 1, 'automatic print is attempted once');
  assert.equal(h.printCalls[0].documentTitle, 'Expected Export Filename',
    'automatic attempt uses the export filename');
  assert.equal(h.documentTitle(), 'Original Brave tab title - Ask Brave',
    'original tab title is restored after an immediate silent return');
  assert.equal(h.body.children.length, 1,
    'preview stays mounted when the browser silently skips printing');

  const host = h.body.children[0];
  const retry = host.querySelector('#abx-print-retry');
  const status = host.querySelector('#abx-print-status');
  assert.ok(retry, 'retry button exists');
  assert.equal(retry.style.display, 'block', 'retry button is exposed after silent return');
  assert.equal(status.style.display, 'grid', 'retry explanation is exposed after silent return');

  retry.click();
  await settleMicrotasks();
  await pending;
  assert.equal(h.printCalls.length, 2, 'user retry invokes print a second time');
  assert.equal(h.printCalls[1].documentTitle, 'Expected Export Filename',
    'user retry also uses the export filename');
  assert.equal(h.documentTitle(), 'Original Brave tab title - Ask Brave',
    'original tab title remains restored after retry');
  assert.equal(h.body.children.length, 0,
    'preview closes after retry enters the print algorithm');
}


// Case 3: Firefox may open and complete the native dialog without delivering
// beforeprint to the iframe listener. A blocking print() call still counts as
// successful; the false-positive retry screen must not remain.
{
  const h = makeHarness([false], [900]);
  const pending = h.context.printHTMLInPageFrame(
    '<html><head></head><body><div class="container"></div></body></html>',
    'Expected Export Filename'
  );
  await settleMicrotasks();
  await pending;
  assert.equal(h.printCalls.length, 1, 'automatic print is invoked once when beforeprint is absent');
  assert.equal(h.printCalls[0].documentTitle, 'Expected Export Filename',
    'delayed print uses the export filename');
  assert.equal(h.documentTitle(), 'Original Brave tab title - Ask Brave',
    'original tab title is restored after delayed print return');
  assert.equal(h.body.children.length, 0,
    'a print call that blocks long enough is treated as a completed print flow even without beforeprint');
}

// Case 4: A thrown print invocation must restore the page title before exposing retry.
{
  const h = makeHarness([false, true], [], [true, false]);
  const pending = h.context.printHTMLInPageFrame(
    '<html><head></head><body><div class="container"></div></body></html>',
    'Expected Export Filename'
  );
  await settleMicrotasks();
  assert.equal(h.printCalls.length, 1, 'failed automatic print is attempted once');
  assert.equal(h.printCalls[0].documentTitle, 'Expected Export Filename',
    'failed print attempt still receives the export filename');
  assert.equal(h.documentTitle(), 'Original Brave tab title - Ask Brave',
    'original tab title is restored when print throws');

  const retry = h.body.children[0].querySelector('#abx-print-retry');
  assert.ok(retry, 'retry control remains available after a thrown print');
  retry.click();
  await settleMicrotasks();
  await pending;
  assert.equal(h.printCalls.length, 2, 'retry follows the thrown print invocation');
  assert.equal(h.printCalls[1].documentTitle, 'Expected Export Filename',
    'retry uses the export filename after an exception');
  assert.equal(h.documentTitle(), 'Original Brave tab title - Ask Brave',
    'original tab title is restored after retry succeeds');
}

console.log('PASS in-page PDF preview timeout cleanup, Chrome suggested filename handoff, title restoration, print retry, and delayed-return success detection. Offline mocked-browser regression only.');
