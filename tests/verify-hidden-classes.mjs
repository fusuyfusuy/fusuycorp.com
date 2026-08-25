import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

console.log('Testing Scoped Visibility and Tailwind Invariants...');

const globalCss = fs.readFileSync(path.resolve('src/styles/global.css'), 'utf-8');

// 1. Ensure global.css does NOT contain unrestricted .hidden with !important
assert.ok(
  !globalCss.match(/(?:^|\n)\.hidden\s*,?\s*\{[^}]*!important/),
  'global.css must NOT define unrestricted .hidden { ... !important }'
);

// 2. Ensure global.css does NOT contain unrestricted [hidden] with !important
assert.ok(
  !globalCss.match(/(?:^|\n)\[hidden\]\s*,?\s*\{[^}]*!important/),
  'global.css must NOT define unrestricted [hidden] { ... !important }'
);

// 3. Ensure brutal-btn.hidden is properly scoped
assert.match(
  globalCss,
  /\.brutal-btn\.hidden[\s\S]*display:\s*none\s*!important/,
  'global.css must properly scope display: none !important to .brutal-btn.hidden'
);

console.log('✅ All Scoped Visibility and Responsive Invariants Passed!');
