#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const script = path.join(root, 'Ask-Brave-Chat-Exporter.js');
const tests = [
  'test_copy_labels.mjs',
  'test_question_text.mjs',
  'test_visible_answers.mjs',
  'test_shopping_diagnostics.mjs',
  'test_auto_sequential.mjs',
  'test_filename_templates.mjs',
  'test_html_metadata.mjs',
  'test_pdf_preview_timeout.mjs',
];

for (const test of tests) {
  console.log(`\n=== ${test} ===`);
  const result = spawnSync(process.execPath, [path.join(root, 'tests', test), script], {
    cwd: root,
    stdio: 'inherit',
    env: {
      ...process.env,
      ABX_MARKED_ASSET: path.join(root, 'tests', 'vendor', 'marked.min.js'),
    },
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

console.log('\nAll offline Node regressions passed.');
