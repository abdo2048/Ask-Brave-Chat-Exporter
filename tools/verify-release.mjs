#!/usr/bin/env node
import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const scriptPath = path.join(root, 'Ask-Brave-Chat-Exporter.js');
const source = fs.readFileSync(scriptPath, 'utf8');
const metadata = source.match(/^\/\/ ==UserScript==([\s\S]*?)^\/\/ ==\/UserScript==/m);
assert.ok(metadata, 'userscript metadata block exists');

function meta(name) {
  const match = metadata[1].match(new RegExp(`^// @${name}\\s+(.+)$`, 'm'));
  return match ? match[1].trim() : null;
}

const version = meta('version');
assert.ok(version && /^\d+\.\d+\.\d+$/.test(version), 'valid @version exists');
assert.equal(meta('run-at'), 'document-start', '@run-at remains document-start');
assert.equal(meta('name'), 'Ask Brave Chat Exporter', 'production userscript name is restored');
assert.equal(meta('inject-into'), 'page', 'Violentmonkey injects the bridge into page context');
assert.equal(meta('sandbox'), 'JavaScript', 'Tampermonkey uses its JavaScript sandbox for unsafeWindow access');
assert.ok(source.includes(`SCRIPT_VERSION: '${version}'`), 'diagnostics version matches metadata');
assert.ok(source.includes('function abxExportToPage(fn)'), 'page bridge supports Firefox exportFunction and same-realm injection');
assert.ok(source.includes('function abxGetAutomaticDownloadCapability()'), 'automatic sequencing requires a verified manager/browser capability');
assert.ok(source.includes("'violentmonkey-firefox-tab-download'"), 'Violentmonkey Firefox retains the manual sequencing fallback');
assert.ok(source.includes('[ABX] Download sequencing capability:'), 'download fallback reasons are diagnosable');
assert.ok(source.includes('function printHTMLInPageFrame(html, suggestedFilename)'), 'in-page PDF preview receives the suggested PDF filename');
assert.ok(source.includes('await printHTMLInPageFrame(pdfHTML, sanitizeFilename(title));'), 'PDF print receives the sanitized export title');
assert.ok(source.includes('document.title = originalDocumentTitle'), 'the original Brave tab title is restored after print invocation');
assert.ok(!source.includes('function printHTMLInPopup('), 'obsolete popup-based PDF preview is absent');

const matches = Array.from(metadata[1].matchAll(/^\/\/ @match\s+(.+)$/gm), match => match[1].trim());
assert.deepEqual(matches, [
  'https://search.brave.com/*',
  'https://safe.search.brave.com/*',
], 'only the two approved Brave hosts are matched');

const requires = Array.from(metadata[1].matchAll(/^\/\/ @require\s+(.+)$/gm), match => match[1].trim());
const grants = Array.from(metadata[1].matchAll(/^\/\/ @grant\s+(.+)$/gm), match => match[1].trim());
assert.deepEqual(grants, ['GM_download', 'GM_info', 'unsafeWindow'], 'runtime grants match downloads and the page-realm bridge');
assert.ok(requires.includes('https://cdn.jsdelivr.net/npm/marked@15.0.12/marked.min.js'), 'GitHub Marked dependency is pinned');
assert.ok(requires.includes('https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.11.1/highlight.min.js'), 'Highlight.js dependency is pinned');
assert.ok(!/EXPERIMENTAL/i.test(meta('name') || ''), 'stable artifact is not labelled experimental');

const state = fs.readFileSync(path.join(root, 'docs', 'STATE.md'), 'utf8');
const hash = crypto.createHash('sha256').update(fs.readFileSync(scriptPath)).digest('hex');
console.log(`Calculated release script SHA-256: ${hash}`);
assert.ok(state.includes(hash), 'STATE.md records the current script hash');
assert.ok(fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8').includes(`v${version}`), 'CHANGELOG.md includes the current version');

console.log(`PASS release metadata, hosts, dependencies, version consistency, and SHA-256 ${hash}`);
