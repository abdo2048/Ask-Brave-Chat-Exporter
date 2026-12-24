#!/usr/bin/env node
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const file = process.argv[2];
if (!file) {
  console.error('Usage: node tests/test_copy_labels.mjs candidate.js');
  process.exit(1);
}
const src = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
new vm.Script(src, { filename: file });

const expected = [
  'Copy', 'Kopiyala', 'Salin', 'Copier', 'Copia', 'Kopírovat', 'Copïo', 'Kopier',
  'Kopieren', 'Kopeeri', 'Copiar', 'Kopirajte', 'Kopēt', 'Kopijuoti', 'Másolás',
  'Kopiëren', 'Kopiuj', 'Kopjoje', 'Skopírovať', 'Kopioi', 'Kopiera', 'Sao chép',
  'Kopyala', 'Αντιγραφή', 'Копиране', 'Скопировать', 'Копираj', 'Копіювати',
  'დაკოპირება', 'คัดลอก', '복사', '复制', '複製', 'コピー'
];
const arrayMatch = src.match(/const COPY_LABEL_CANDIDATES = \[([\s\S]*?)\];/);
assert.ok(arrayMatch, 'localized copy-label candidate list exists');
const arraySource = 'const COPY_LABEL_CANDIDATES = [' + arrayMatch[1] + '];';
const labels = Array.from(arrayMatch[1].matchAll(/(['"])(.*?)\1/g), match => match[2]);
assert.equal(new Set(labels).size, labels.length, 'copy-label candidates are unique');
for (const label of expected) assert.ok(labels.includes(label), `missing Brave copy label: ${label}`);
assert.ok(labels.includes('Копирај'), 'include the common Cyrillic Serbian spelling as an extra fallback');
const versionMatch = src.match(/^\/\/ @version[ \t]+(\d+\.\d+\.\d+)$/m);
assert.ok(versionMatch, 'userscript version metadata exists');
const version = versionMatch[1];
assert.ok(/^\d+\.\d+\.\d+$/.test(version), `invalid release version: ${version}`);
assert.ok(src.includes(`SCRIPT_VERSION: '${version}'`), 'diagnostics version constant matches userscript metadata');
assert.ok(src.includes('// @match        https://search.brave.com/*'), 'Brave Search host is matched across SPA entry routes');
assert.ok(src.includes('// @match        https://safe.search.brave.com/*'), 'Safe Search host is matched across SPA entry routes');
const matchLines = Array.from(src.matchAll(/^\/\/ @match[ \t]+.*$/gm), match => match[0]);
assert.deepEqual(matchLines, [
  '// @match        https://search.brave.com/*',
  '// @match        https://safe.search.brave.com/*'
], 'only the two exact supported Brave Search hosts are matched');
assert.ok(!src.includes('// @match        https://search.brave.com/ask*'), 'standard-host Ask-only match is removed');
assert.ok(!src.includes('// @match        https://safe.search.brave.com/ask*'), 'Safe Search Ask-only match is removed');
assert.ok(src.includes('// @require      https://cdn.jsdelivr.net/npm/marked@15.0.12/marked.min.js'), 'Marked is pinned to 15.0.12');
assert.ok(!src.includes('// @require      https://cdn.jsdelivr.net/npm/marked/marked.min.js'), 'floating Marked URL is gone');

const start = src.indexOf('function findCopyButton(root, role) {');
const end = src.indexOf('\n}\n\nasync function copyUserMessages', start);
assert.ok(start >= 0 && end > start, 'findCopyButton function region exists');
const functionSource = src.slice(start, end + 2);
const context = vm.createContext({});
vm.runInContext(arraySource + '\n' + functionSource, context);

for (const label of expected) {
  const expectedButton = { label };
  const footer = {
    querySelector(selector) {
      const match = selector.match(/^button\[aria-label="([\s\S]*)"\]$/);
      return match && match[1] === label ? expectedButton : null;
    },
    querySelectorAll() { return []; }
  };
  const root = {
    querySelector(selector) {
      if (selector === '.user-message-actions' || selector === '.tap-round-footer-actions') return footer;
      return null;
    }
  };
  assert.equal(context.findCopyButton(root, 'assistant'), expectedButton, `failed to find localized button: ${label}`);
}

console.log(`PASS v${version} metadata, ${expected.length} supplied Brave copy labels, ${labels.length} unique fallbacks, both host-wide Search matches, and pinned Marked 15.0.12`);
