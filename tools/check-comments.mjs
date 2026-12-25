#!/usr/bin/env node
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = fs.readFileSync(path.join(root, 'Ask-Brave-Chat-Exporter.js'), 'utf8');
const banned = [
  /\bexperimental\b/i,
  /\bused to\b/i,
  /\bpreviously\b/i,
  /\btesting script\b/i,
  /\bdebugging (?:version|iteration|session)\b/i,
  /\bdo not publish\b/i,
  /\bbravearena\b/i,
  /\bhistorical\b/i
];

const comments = [];
let inBlock = false;
let block = [];
const lines = source.split(/\r?\n/);
for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  if (!inBlock && /^\s*\/\//.test(line)) {
    comments.push({ line: i + 1, text: line.trim() });
    continue;
  }
  if (!inBlock && line.includes('/*')) {
    inBlock = true;
    block = [];
  }
  if (inBlock) {
    block.push(line);
    if (line.includes('*/')) {
      comments.push({ line: i + 1 - block.length + 1, text: block.join('\n') });
      inBlock = false;
      block = [];
    }
  }
}

const violations = [];
for (const comment of comments) {
  for (const pattern of banned) {
    if (pattern.test(comment.text)) {
      violations.push({ line: comment.line, pattern: String(pattern), text: comment.text });
      break;
    }
  }
}

if (violations.length) {
  for (const violation of violations) {
    console.error(`Comment policy violation at line ${violation.line}: ${violation.pattern}`);
    console.error(violation.text);
  }
  process.exit(1);
}

console.log('PASS script comments describe current behavior without development-history notes');
