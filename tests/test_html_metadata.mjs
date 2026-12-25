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
assert.ok(source.includes('targetDoc.title = nextTitle;'), 'title edits update the document title');
assert.ok(source.includes('id="metadata-save-btn"'), 'metadata editor includes an explicit save action');
assert.ok(source.includes("new DOMParser().parseFromString(metadataSource, 'text/html')"), 'saving serializes the original document with edited metadata');
assert.ok(source.includes("new Blob([serialized], { type: 'text/html;charset=utf-8' })"), 'saving downloads a standalone HTML file');
assert.ok(source.includes("parsed.protocol !== 'http:' && parsed.protocol !== 'https:'"), 'Chat URL edits allow only HTTP(S)');
assert.ok(source.includes('.metadata-editor, .metadata-edit-btn { display: none !important; }'), 'metadata controls are hidden from print');
assert.ok(source.includes('Reload the conversation after installing or updating the script'), 'empty capture status explains how to restore API capture');
assert.ok(source.includes("usedMode === 'api' ? ' · API capture' : ' · visible text fallback'"), 'HTML metadata identifies visible-text fallback honestly');
assert.ok(source.includes('Visible-text fallback: formatting and Sources may be limited.'), 'fallback exports explain their limitations inside the HTML');
console.log('PASS editable HTML metadata wiring, explicit saving, PDF exclusion, URL validation, print hiding, and fallback guidance');
