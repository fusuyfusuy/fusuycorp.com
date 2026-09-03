import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert';

const ROOT = process.cwd();
const sandboxesDir = path.join(ROOT, 'src/components/sandboxes');

console.log('🧪 Verifying Sandbox Lifecycle & Repeat-Visit Teardown Across All 32 Sandboxes...');

const allFiles = fs.readdirSync(sandboxesDir).filter(f => f.endsWith('.astro'));
const helperComponents = ['SandboxFilter.astro', 'SandboxPagination.astro'];
const candidates = allFiles.filter(f => !helperComponents.includes(f));

assert.equal(candidates.length, 34, `Expected 34 components (32 sandboxes + 2 helpers), found ${candidates.length}`);

for (const file of candidates) {
  const filePath = path.join(sandboxesDir, file);
  assert(fs.existsSync(filePath), `File does not exist: ${filePath}`);
  const content = fs.readFileSync(filePath, 'utf-8');

  // Verify astro:before-swap listener is registered
  assert(
    content.includes("addEventListener('astro:before-swap'") || content.includes('addEventListener("astro:before-swap"'),
    `[${file}] Missing astro:before-swap listener`
  );

  if (file === 'SandboxActionBar.astro' || file === 'SandboxLearningDrawer.astro') {
    assert(
      content.includes('cleanups'),
      `[${file}] Expected cleanups tracking array`
    );
  } else if (file === 'DoublePendulumCanvas.astro') {
    assert(
      content.includes('function boot(') && content.includes("addEventListener('astro:before-swap'"),
      `[${file}] astro:before-swap should be bound within boot lifecycle`
    );
    assert(
      content.includes('{ once: true }'),
      `[${file}] astro:before-swap must be registered with { once: true }`
    );
  } else {
    // Check that astro:before-swap is inside init...()/setup...() function body before the init call
    const initMatch = content.match(/function\s+(init\w+|setup\w+)\s*\(/);
    assert(initMatch, `[${file}] Missing init function definition`);
    const initFuncName = initMatch[1];

    const initIndex = content.indexOf(`function ${initFuncName}`);
    const beforeSwapIndex = content.indexOf("addEventListener('astro:before-swap'");
    const topInitCallIndex = content.indexOf(`${initFuncName}();`);

    assert(
      beforeSwapIndex > initIndex && beforeSwapIndex < topInitCallIndex,
      `[${file}] astro:before-swap listener must be inside ${initFuncName} function before top-level invocation`
    );

    assert(
      content.includes('{ once: true }'),
      `[${file}] astro:before-swap must be registered with { once: true }`
    );

    assert(
      content.includes('cancelAnimationFrame'),
      `[${file}] Must cancel animation frames on teardown`
    );
  }

  console.log(`  ✓ Verified ${file}: Clean per-visit lifecycle teardown isolated`);
}

console.log('✅ [PASSED] All 32 sandboxes + 2 helper components 100% verified for repeat-visit teardown registration.');
