#!/usr/bin/env node
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const file = process.argv[2];
if (!file) {
  console.error('Usage: node test_auto_sequential.mjs local-build.js');
  process.exit(1);
}
const source = fs.readFileSync(file, 'utf8');
const start = source.indexOf('function abxGetAutomaticDownloadCapability()');
const end = source.indexOf('\n    /* Escape text', start);
assert.ok(start >= 0 && end > start, 'download helper section exists');
const functions = source.slice(start, end);

function makeSandbox(info, userAgent = 'Chrome/159') {
  const calls = [];
  const clicked = [];
  const revoked = [];
  let nextId = 0;
  const sandbox = {
    Blob, Promise, Error, String, setTimeout,
    navigator: { userAgent },
    URL: {
      createObjectURL() { return `blob:test-${++nextId}`; },
      revokeObjectURL(url) { revoked.push(url); }
    },
    updateOverlay() {},
    document: {
      createElement() { return { click() { clicked.push(true); }, remove() {} }; },
      body: { appendChild() {}, removeChild() {} }
    },
    GM_info: info,
    GM_download(details) { calls.push(details); return { abort() {} }; }
  };
  vm.createContext(sandbox);
  vm.runInContext(functions, sandbox);
  return { sandbox, calls, clicked, revoked };
}

const cases = [
  [{ scriptHandler: 'Tampermonkey', downloadMode: 'browser', platform: { browserName: 'firefox' } }, 'Firefox/150', true, 'Tampermonkey Firefox Browser API', 'browser-api-completion-callbacks'],
  [{ scriptHandler: 'Violentmonkey', downloadMode: 'browser', platform: { browserName: 'chrome' } }, 'Chrome/159', true, 'Violentmonkey Chromium Browser API', 'browser-api-completion-callbacks'],
  [{ scriptHandler: 'Violentmonkey', downloadMode: 'browser', platform: { browserName: 'firefox' } }, 'Firefox/150', false, 'Violentmonkey Firefox tab-download fallback', 'violentmonkey-firefox-tab-download'],
  [{ scriptHandler: 'Violentmonkey', downloadMode: 'native', platform: { browserName: 'chrome' } }, 'Chrome/159', false, 'Violentmonkey Native mode fallback', 'browser-api-mode-not-enabled'],
  [{ scriptHandler: 'Tampermonkey', downloadMode: 'native', platform: { browserName: 'chrome' } }, 'Chrome/159', false, 'Tampermonkey Native mode fallback', 'browser-api-mode-not-enabled'],
  [{ scriptHandler: 'Violentmonkey', platform: { browserName: 'chrome' } }, 'Chrome/159', false, 'Violentmonkey without Browser API mode', 'browser-api-mode-unavailable'],
  [{ scriptHandler: 'Greasemonkey', downloadMode: 'browser', platform: { browserName: 'chrome' } }, 'Chrome/159', false, 'Unverified manager fallback', 'unsupported-manager']
];
for (const [info, ua, expected, label, expectedReason] of cases) {
  const { sandbox } = makeSandbox(info, ua);
  const capability = sandbox.abxGetAutomaticDownloadCapability();
  assert.equal(capability.supported, expected, label);
  assert.equal(capability.reason, expectedReason, label + ' reason');
}

const { sandbox, calls, clicked, revoked } = makeSandbox({ scriptHandler: 'Violentmonkey', downloadMode: 'browser', platform: { browserName: 'chrome' } });
await sandbox.downloadFile('hello', 'a.md', 'text/markdown', false);
assert.equal(clicked.length, 1, 'disabled mode clicks native anchor');
assert.equal(calls.length, 0, 'disabled mode does not call GM_download');

let resolved = false;
const pending = sandbox.downloadFile('hello', 'a.md', 'text/markdown', true).then(() => { resolved = true; });
assert.equal(calls.length, 1);
assert.equal(calls[0].url, 'blob:test-2', 'GM_download receives blob URL string');
assert.equal(resolved, false, 'promise waits for callback');
assert.equal(revoked.length, 0, 'URL remains alive while pending');
calls[0].onload({ readyState: 4 });
await pending;
assert.equal(resolved, true);
assert.deepEqual(revoked, ['blob:test-2'], 'URL revoked after success');

const second = sandbox.downloadFile('<html></html>', 'a.html', 'text/html', true);
calls[1].onerror({ message: 'Violentmonkey says no' });
await assert.rejects(second, /Violentmonkey says no/);
assert.deepEqual(revoked, ['blob:test-2', 'blob:test-3'], 'URL revoked after error');

const canceled = sandbox.downloadFile('skip', 'skip.md', 'text/markdown', true);
calls[2].onerror({ error: 'USER_CANCELED' });
assert.equal((await canceled).cancelled, true, 'USER_CANCELED resolves as cancellation');
assert.deepEqual(revoked, ['blob:test-2', 'blob:test-3', 'blob:test-4'], 'URL revoked after cancellation');

const aborted = sandbox.downloadFile('skip', 'skip.html', 'text/html', true);
calls[3].onabort();
assert.equal((await aborted).cancelled, true, 'onabort resolves as cancellation');
assert.deepEqual(revoked, ['blob:test-2', 'blob:test-3', 'blob:test-4', 'blob:test-5'], 'URL revoked after abort');

const failed = sandbox.downloadFile('fail', 'fail.md', 'text/markdown', true);
calls[4].onerror({ error: 'not_whitelisted' });
await assert.rejects(failed, /not_whitelisted/, 'real errors still reject');

const detailedCancel = sandbox.downloadFile('skip', 'skip.md', 'text/markdown', true);
calls[5].onerror({ error: 'not_succeeded', details: 'USER_CANCELED' });
assert.equal((await detailedCancel).cancelled, true, 'cancellation in details is recognized');

const detailedFailure = sandbox.downloadFile('fail', 'fail.md', 'text/markdown', true);
calls[6].onerror({ error: 'not_succeeded', details: 'SERVER_FORBIDDEN' });
await assert.rejects(detailedFailure, /SERVER_FORBIDDEN/, 'details are preserved for genuine failures');

const tmChrome = makeSandbox({ scriptHandler: 'Tampermonkey', downloadMode: 'browser', platform: { browserName: 'chrome' } }, 'Chrome/159');
const tmChromeAmbiguous = tmChrome.sandbox.downloadFile('skip', 'skip.md', 'text/markdown', true);
tmChrome.calls[0].onerror({ error: 'not_succeeded' });
const ambiguousResult = await tmChromeAmbiguous;
assert.equal(ambiguousResult.ambiguous, true, 'bare Tampermonkey Chrome not_succeeded is recorded as ambiguous');
assert.equal(ambiguousResult.cancelled, undefined, 'ambiguous result is not reported as confirmed cancellation');

const tmChromeFailure = tmChrome.sandbox.downloadFile('fail', 'fail.md', 'text/markdown', true);
tmChrome.calls[1].onerror({ error: 'not_succeeded', details: 'SERVER_FORBIDDEN' });
await assert.rejects(tmChromeFailure, /SERVER_FORBIDDEN/, 'detailed Tampermonkey Chrome failure remains fatal');

const tmFirefox = makeSandbox({ scriptHandler: 'Tampermonkey', downloadMode: 'browser', platform: { browserName: 'firefox' } }, 'Firefox/150');
const tmFirefoxFailure = tmFirefox.sandbox.downloadFile('fail', 'fail.md', 'text/markdown', true);
tmFirefox.calls[0].onerror({ error: 'not_succeeded' });
await assert.rejects(tmFirefoxFailure, /not_succeeded/, 'Tampermonkey Firefox bare not_succeeded remains fatal');

const vmChrome = makeSandbox({ scriptHandler: 'Violentmonkey', downloadMode: 'browser', platform: { browserName: 'chrome' } }, 'Chrome/159');
const vmChromeFailure = vmChrome.sandbox.downloadFile('fail', 'fail.md', 'text/markdown', true);
vmChrome.calls[0].onerror({ error: 'not_succeeded' });
await assert.rejects(vmChromeFailure, /not_succeeded/, 'Violentmonkey bare not_succeeded remains fatal');

assert.ok(source.includes('Download files one at a time'), 'sequential option uses an action-oriented label');
assert.ok(source.includes('Where supported, the next Save As prompt opens after the current download finishes.'), 'sequential option has concise helper copy');
assert.ok(source.includes('Compatibility and PDF behavior'), 'manager requirements and PDF behavior are grouped in a disclosure');
assert.ok(source.includes('Settings | Backup → Use browser download API'), 'Violentmonkey setting breadcrumb matches its sidebar');
assert.ok(!source.includes('Settings → Backup → Use browser download API'), 'stale Violentmonkey setting path is absent');
assert.ok(!source.includes('Wait for each Save As dialog'), 'ambiguous sequential setting label is absent');
assert.ok(source.includes('manualSequentialDownloads && previousDownloadFilename'), 'manual fallback is wired into export flow');
assert.ok(source.includes('Automatic Save As completion is unavailable in this manager/browser mode.'), 'manual fallback explains why a Continue step is required');
assert.ok(source.includes('[ABX] Download sequencing capability:'), 'runtime diagnostics explain the selected download path');
assert.ok(source.includes('await abxWaitForNextDownload(previousDownloadFilename, htmlFilename)'), 'manual fallback calls continuation popup');
assert.ok(!source.includes('function abxConfirmAmbiguousDownload'), 'ambiguous results do not open a blocking popup');
assert.ok(source.includes("diagnosticAttempt.counts.unconfirmedDownloads = ambiguousDownloads"), 'ambiguous results are recorded in diagnostics');
assert.ok(source.includes('@updateURL'), 'stable artifact retains its update URL');
console.log('PASS manager/browser/Browser API capability matrix, Violentmonkey Firefox fallback reason, Blob URL cleanup, cancellation, ambiguity diagnostics, failures, and fallback wiring');
