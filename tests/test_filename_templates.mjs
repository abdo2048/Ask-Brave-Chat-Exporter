#!/usr/bin/env node
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const file = process.argv[2];
if (!file) {
  console.error('Usage: node test_filename_templates.mjs local-build.js');
  process.exit(1);
}
const source = fs.readFileSync(file, 'utf8');
const helperStart = source.indexOf('function sanitizeFilename(');
const helperEnd = source.indexOf('\nfunction formatDate(', helperStart);
const truncateStart = source.indexOf('function truncateTitle(');
const truncateEnd = source.indexOf('\n/* --- Local-only Copy diagnostics.', truncateStart);
assert.ok(helperStart >= 0 && helperEnd > helperStart, 'filename helpers exist');
assert.ok(truncateStart >= 0 && truncateEnd > truncateStart, 'title truncation helper exists');

const sandbox = {
  CONFIG: {
    DEFAULT_FILENAME_TEMPLATE: '{title}',
    MAX_TITLE_LENGTH: 40,
    MIN_TITLE_LENGTH: 10,
    MAX_TITLE_LENGTH_LIMIT: 200,
    TITLE_LENGTH_KEY: 'title-length',
    FILENAME_TEMPLATE_KEY: 'filename-template'
  },
  Date, String, Number, Math, isNaN
};
const storage = new Map();
sandbox.localStorage = {
  getItem(key) { return storage.has(key) ? storage.get(key) : null; },
  setItem(key, value) { storage.set(key, String(value)); }
};
vm.createContext(sandbox);
vm.runInContext(source.slice(truncateStart, truncateEnd) + '\n' + source.slice(helperStart, helperEnd), sandbox);
const prefStart = source.indexOf('function loadTitleLength(');
const prefEnd = source.indexOf('\nfunction loadSourcesInPrint(', prefStart);
assert.ok(prefStart >= 0 && prefEnd > prefStart, 'naming preference helpers exist');
vm.runInContext(source.slice(prefStart, prefEnd), sandbox);

assert.equal(sandbox.loadTitleLength(), 40, 'default title length is 40');
assert.equal(sandbox.saveTitleLength(75), 75);
assert.equal(sandbox.loadTitleLength(), 75, 'title length persists');
assert.equal(sandbox.saveTitleLength(2), 10, 'title length clamps to minimum');
assert.equal(sandbox.saveTitleLength(999), 200, 'title length clamps to maximum');
assert.equal(sandbox.loadFilenameTemplate(), '{title}', 'default filename template');
assert.equal(sandbox.saveFilenameTemplate('{date}_{title}'), '{date}_{title}');
assert.equal(sandbox.loadFilenameTemplate(), '{date}_{title}', 'filename template persists');
assert.equal(sandbox.saveFilenameTemplate(''), '{title}', 'empty template falls back to default');

const when = new Date(2026, 11, 25, 13, 4, 5);
assert.equal(sandbox.formatFilenameDate(when), '2026-12-25');
assert.equal(sandbox.formatFilenameTime(when), '13-04-05');
assert.equal(sandbox.formatFilenameTimestamp(when), '2026-12-25_13-04-05');
assert.equal(sandbox.buildExportFilename('My Chat', '{title}', '.md', when, null), 'My Chat.md');
assert.equal(sandbox.buildExportFilename('My Chat', '{date}_{time}_{title}', '.html', when, null), '2026-12-25_13-04-05_My Chat.html');
assert.equal(sandbox.buildExportFilename('My Chat', '{timestamp}_{chat_id}', '.md', when, 'abc123'), '2026-12-25_13-04-05_abc123.md');
assert.equal(sandbox.buildExportFilename('My Chat', '{title}_{chat_id}', '.md', when, null), 'My Chat.md');
assert.equal(sandbox.buildExportFilename('My Chat', '{chat_id}', '.md', when, null), 'My Chat.md');
assert.equal(sandbox.buildExportFilename('A/B:C*D?E"F<G>H|I\\J', '{title}', '.md', when, null), 'ABCDEFGHIJ.md');
assert.equal(sandbox.buildExportFilename('', '{title}', '.md', when, null), 'Brave Ask Conversation.md');
assert.equal(sandbox.truncateTitle('abcdefghij', 6), 'abc...');
assert.equal(sandbox.truncateTitle('abcdefghij', 10), 'abcdefghij');
console.log('PASS naming preferences, filename variables, local date/time formatting, optional chat ID, sanitization, fallback, and title truncation');
