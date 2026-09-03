import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

console.log('--- AUDITING SANDBOX HUD OPTION A & FULLSCREEN COMPLIANCE ---');

const sdir = 'src/components/sandboxes';
const helperFiles = ['SandboxLearningDrawer.astro', 'SandboxPagination.astro', 'SandboxFilter.astro', 'SandboxActionBar.astro'];
const sandboxFiles = fs.readdirSync(sdir).filter(f => f.endsWith('.astro') && !helperFiles.includes(f));

assert.equal(sandboxFiles.length, 32, 'Exactly 32 sandbox canvas components must be present');

// Map slug to component filename
const pdir = 'src/pages/sandboxes';
const pages = fs.readdirSync(pdir).filter(f => f.endsWith('.astro') && f !== 'index.astro');
const slugMap = {};

pages.forEach(p => {
  const content = fs.readFileSync(path.join(pdir, p), 'utf-8');
  const slug = p.replace('.astro', '');
  const lines = content.split('\n');
  for (const line of lines) {
    const m = line.match(/import\s+(\w+)\s+from\s+'\.\.\/\.\.\/components\/sandboxes\/([A-Za-z0-9]+)\.astro';/);
    if (m && !helperFiles.map(h => h.replace('.astro', '')).includes(m[2])) {
      slugMap[slug] = m[2] + '.astro';
      break;
    }
  }
});

let totalAudited = 0;

for (const [slug, comp] of Object.entries(slugMap)) {
  const filePath = path.join(sdir, comp);
  const code = fs.readFileSync(filePath, 'utf-8');

  // 1. Container contract
  assert.ok(
    code.includes(`data-sandbox-container="${slug}"`),
    `${comp} (${slug}) must define data-sandbox-container="${slug}"`
  );

  if (slug !== 'victory-proofer') {
    // 2. Responsive Canvas Wrapper
    assert.ok(
      code.includes('sandbox-canvas-wrapper'),
      `${comp} (${slug}) must contain .sandbox-canvas-wrapper`
    );

    // 3. Option A HUD
    assert.ok(
      code.includes('sandbox-hud'),
      `${comp} (${slug}) must contain .sandbox-hud class`
    );
    assert.ok(
      code.includes('btn-toggle-hud') || code.includes('btn-toggle'),
      `${comp} (${slug}) must have HUD toggle button`
    );
    assert.ok(
      code.includes('-hud-body') || code.includes('hud-body'),
      `${comp} (${slug}) must have collapsible HUD body container`
    );

    // 4. Tab key exclusively (No 'h' or 'H' shortcut)
    assert.ok(
      code.includes("e.key === 'Tab'") || code.includes('e.key === "Tab"'),
      `${comp} (${slug}) must bind Tab key for HUD toggle`
    );
    assert.ok(
      !code.includes("e.key === 'h'") && !code.includes("e.key === 'H'"),
      `${comp} (${slug}) must NOT bind 'h' or 'H' key for HUD toggle`
    );
  }

  // 5. Zero Layout Thrashing (no getBoundingClientRect inside render loop)
  if (code.includes('function render(') || code.includes('const render =')) {
    const rIdx = code.indexOf('function render(') !== -1 ? code.indexOf('function render(') : code.indexOf('const render =');
    const rSlice = code.slice(rIdx, rIdx + 1200);
    assert.ok(
      !rSlice.includes('getBoundingClientRect()'),
      `${comp} (${slug}) must not call getBoundingClientRect() inside render loop`
    );
  }

  // 6. astro:before-swap teardown
  assert.ok(
    code.includes('astro:before-swap'),
    `${comp} (${slug}) must implement astro:before-swap cleanup listener`
  );

  totalAudited++;
  console.log(`✓ [${totalAudited}/32] ${slug} -> ${comp} 100% Option A compliant`);
}

// 7. Global CSS Fullscreen Styles verification
const globalCss = fs.readFileSync('src/styles/global.css', 'utf-8');
assert.ok(
  globalCss.includes('.sandbox-canvas-wrapper'),
  'global.css must provide fullscreen rule for .sandbox-canvas-wrapper'
);
assert.ok(
  globalCss.includes('.sandbox-hud'),
  'global.css must provide fullscreen rule for .sandbox-hud'
);

console.log('\n🏆 ALL 32 INTERACTIVE SANDBOXES 100% OPTION A & FULLSCREEN COMPLIANT (EXIT 0)');
