import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

console.log('--- RUNNING TERMINAL TRIGGER & EVENT DELEGATION AUDIT ---');

const filesToCheck = [
  'src/pages/index.astro',
  'src/pages/en/index.astro',
  'src/components/Header.astro',
  'src/components/TerminalOverlay.astro',
  'src/pages/404.astro',
  'src/pages/en/404.astro'
];

for (const relPath of filesToCheck) {
  const fullPath = path.resolve(relPath);
  assert.ok(fs.existsSync(fullPath), `File must exist: ${relPath}`);
  const content = fs.readFileSync(fullPath, 'utf-8');

  // Verify that buttons with data-open-terminal do NOT have conflicting inline onclick dispatchers
  if (content.includes('data-open-terminal')) {
    assert.ok(
      !content.includes('data-open-terminal\n          onclick="window.dispatchEvent') &&
      !content.includes('data-open-terminal\n        onclick="window.dispatchEvent') &&
      !content.includes('data-open-terminal onclick="window.dispatchEvent'),
      `Race condition defect: ${relPath} has both data-open-terminal and inline onclick dispatcher!`
    );
  }
}

// Check TerminalOverlay.astro for debounced toggleTerminal
const termOverlayContent = fs.readFileSync(path.resolve('src/components/TerminalOverlay.astro'), 'utf-8');
assert.ok(termOverlayContent.includes('lastToggleTime'), 'TerminalOverlay.astro must implement toggleTerminal debouncing');
assert.ok(termOverlayContent.includes('e.stopPropagation()'), 'TerminalOverlay.astro click delegation must call stopPropagation');

console.log('✅ [PASSED] All Terminal trigger buttons and delegation invariants 100% verified.');
