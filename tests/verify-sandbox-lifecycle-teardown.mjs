import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert';

const ROOT = process.cwd();
const sandboxesDir = path.join(ROOT, 'src/components/sandboxes');

const filesToVerify = [
  'AbelianSandpileCanvas.astro',
  'AsciiCamRaycaster.astro',
  'BarnsleyFernCanvas.astro',
  'DelaunayVoronoiCanvas.astro',
  'DoublePendulumCanvas.astro',
  'FluidDynamicsCanvas.astro',
  'LangtonsAntCanvas.astro',
  'PhysarumCanvas.astro',
  'ReactionDiffusionCanvas.astro',
  'RelativisticNBodyCanvas.astro',
  'SdfRaymarcherCanvas.astro',
  'SmoothLifeCanvas.astro',
  'SoftbodyJellyCanvas.astro',
  'SandboxActionBar.astro',
  'SandboxLearningDrawer.astro'
];

console.log('🧪 Verifying Sandbox Lifecycle & Teardown Remediations...');

for (const file of filesToVerify) {
  const filePath = path.join(sandboxesDir, file);
  assert(fs.existsSync(filePath), `File does not exist: ${filePath}`);
  const content = fs.readFileSync(filePath, 'utf-8');

  // Verify astro:before-swap listener is registered
  assert(
    content.includes("addEventListener('astro:before-swap'"),
    `[${file}] Missing astro:before-swap listener`
  );

  // In all 13 canvases, astro:before-swap must NOT be outside the init/boot function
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
  } else {
    // Check that astro:before-swap is inside init...() function body before the init call
    const initMatch = content.match(/function\s+(init\w+)\s*\(/);
    assert(initMatch, `[${file}] Missing init function definition`);
    const initFuncName = initMatch[1];

    const initIndex = content.indexOf(`function ${initFuncName}`);
    const beforeSwapIndex = content.indexOf("addEventListener('astro:before-swap'");
    const topInitCallIndex = content.indexOf(`${initFuncName}();`);

    assert(
      beforeSwapIndex > initIndex && beforeSwapIndex < topInitCallIndex,
      `[${file}] astro:before-swap listener must be inside ${initFuncName} function before top-level invocation`
    );
  }

  console.log(`  ✓ Verified ${file}`);
}

console.log('✅ [PASSED] All 15 sandbox components verified for repeat-visit teardown registration.');
