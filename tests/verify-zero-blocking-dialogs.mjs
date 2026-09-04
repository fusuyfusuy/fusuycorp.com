import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

console.log('--- VERIFYING ZERO BLOCKING JS DIALOGS (ALERT, PROMPT, CONFIRM) ACROSS ALL 32 SANDBOXES ---');

const sandboxesDir = path.resolve('src/components/sandboxes');
const files = fs.readdirSync(sandboxesDir).filter(f => f.endsWith('.astro'));

const blockingRegex = /\b(alert|prompt|confirm)\s*\(/g;
const violations = [];

for (const file of files) {
  const fullPath = path.join(sandboxesDir, file);
  const content = fs.readFileSync(fullPath, 'utf-8');
  const matches = [...content.matchAll(blockingRegex)];
  if (matches.length > 0) {
    violations.push({ file, matches: matches.map(m => m[1]) });
  }
}

if (violations.length > 0) {
  console.error('Violations found:');
  console.error(JSON.stringify(violations, null, 2));
  assert.fail(`Found blocking dialogs in ${violations.length} files`);
}

console.log(`✓ Verified all ${files.length} sandbox component files: ZERO blocking alert(), prompt(), or confirm() calls found (Exit 0)`);
