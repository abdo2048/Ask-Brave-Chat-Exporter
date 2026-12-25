#!/usr/bin/env node
import fs from 'node:fs';
import assert from 'node:assert/strict';

const file = process.argv[2];
if (!file) {
  console.error('Usage: node test_html_metadata.mjs local-build.js');
  process.exit(1);
}
const source = fs.readFileSync(file, 'utf8');
assert.ok(source.includes('const editableMetadata = !pdfMode;'), 'metadata editor is excluded from PDF output');
assert.ok(source.includes('id="edit-metadata-btn"'), 'downloaded HTML includes an edit control');
assert.ok(source.includes('id="metadata-title-input"'), 'metadata editor includes a title field');
assert.ok(source.includes('id="metadata-url-input"'), 'metadata editor includes a Chat URL field');
assert.ok(source.includes('document.title = nextTitle;'), 'title edits update the document title');
assert.ok(source.includes("parsed.protocol !== 'http:' && parsed.protocol !== 'https:'"), 'Chat URL edits allow only HTTP(S)');
assert.ok(source.includes('.metadata-editor, .metadata-edit-btn { display: none !important; }'), 'metadata controls are hidden from print');
console.log('PASS editable HTML metadata wiring, PDF exclusion, URL validation, and print hiding');
