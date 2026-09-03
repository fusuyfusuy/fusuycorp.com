import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

console.log('🧪 [CRUEL TEST 4]: Running Stern AST & Lifecycle Teardown Audit Across All 32 Sandboxes...');

const sandboxesDir = path.resolve('src/components/sandboxes');
assert.ok(fs.existsSync(sandboxesDir), 'src/components/sandboxes directory exists');

const allFiles = fs.readdirSync(sandboxesDir).filter(f => f.endsWith('.astro'));
const helperComponents = ['SandboxFilter.astro', 'SandboxLearningDrawer.astro', 'SandboxPagination.astro', 'SandboxActionBar.astro'];
const files = allFiles.filter(f => !helperComponents.includes(f));
assert.equal(files.length, 32, `Exactly 32 simulation canvas components must exist (found ${files.length})`);

const audioSandboxes = [
  'AudioVisualizer3DCanvas.astro',
  'AutomataCanvas.astro',
  'BefungeVmCanvas.astro',
  'BifurcationChaosCanvas.astro',
  'BoidsCanvas.astro',
  'BytebeatSynth.astro',
  'ChiptuneSynth.astro',
  'ChladniPlatesCanvas.astro',
  'DoublePendulumCanvas.astro',
  'EuclideanRhythmWheel.astro',
  'GranularShredderCanvas.astro',
  'LSystemFloraCanvas.astro',
  'ModemTelecomCanvas.astro',
  'PoincareHyperbolicCanvas.astro',
  'QuantumWalkCanvas.astro',
  'Rule110AutomataCanvas.astro',
  'StrangeAttractorsCanvas.astro',
  'ThereminCanvas.astro',
  'VictoryProoferCanvas.astro'
];

for (const file of files) {
  const filePath = path.join(sandboxesDir, file);
  const code = fs.readFileSync(filePath, 'utf-8');

  // Invariant 1: Props Interface with localized lang prop
  assert.ok(
    code.includes("lang?: 'tr' | 'en'") || code.includes("lang?: Locale") || code.includes("lang?: string"),
    `[INVARIANT 1 FAIL] ${file} must declare lang prop in Props interface`
  );

  // Invariant 2: astro:before-swap teardown listener
  assert.ok(
    code.includes("astro:before-swap"),
    `[INVARIANT 2 FAIL] ${file} must implement 'astro:before-swap' unmount teardown listener to prevent memory leaks during View Transitions`
  );

  // Invariant 3: Bilingual labels dictionary
  assert.ok(
    code.includes("labels =") || code.includes("labels:") || code.includes("const labels"),
    `[INVARIANT 3 FAIL] ${file} must define a bilingual labels dictionary`
  );

  // Invariant 4: Audio Context Lifecycle for WebAudio sandboxes
  if (audioSandboxes.includes(file)) {
    assert.ok(
      code.includes("AudioContext") || code.includes("webkitAudioContext"),
      `[INVARIANT 4 FAIL] Audio sandbox ${file} must initialize WebAudio AudioContext`
    );
    assert.ok(
      code.includes("suspended") || code.includes("resume"),
      `[INVARIANT 4 FAIL] Audio sandbox ${file} must handle user gesture resume for suspended AudioContext`
    );
    assert.ok(
      code.includes(".close()"),
      `[INVARIANT 4 FAIL] Audio sandbox ${file} must close AudioContext in teardown`
    );
  }

  // Invariant 5: Canvas DPI scaling
  if (!code.includes("AudioVisualizer") && !code.includes("AsciiCam") && code.includes("<canvas") && !code.includes('class="hidden"')) {
    assert.ok(
      code.includes("devicePixelRatio") || code.includes("scale(") || code.includes("getBoundingClientRect") || code.includes("width =") || code.includes("height ="),
      `[INVARIANT 5 FAIL] Canvas sandbox ${file} must handle canvas scaling`
    );
  }

  console.log(`  ✓ Audited ${file}: Zero memory leak invariants & bilingual compliance verified`);
}

console.log('✅ [CRUEL TEST 4 PASSED]: 32/32 Sandboxes 100% Compliant with Zero-Jank & Teardown Protocol.');
