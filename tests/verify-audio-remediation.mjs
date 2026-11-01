import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { synthesizeGranularBank, computeGaborGrainGain } from '../src/utils/sandboxes/granularCore.ts';

console.log('--- VERIFYING AUDIO & DSP REMEDIATION + 32-SANDBOX UNIVERSAL INVARIANTS ---');

const dir = 'src/components/sandboxes';
const read = (f) => fs.readFileSync(path.join(dir, f), 'utf-8');

const audioSandboxes = [
  'BytebeatSynth.astro',
  'ChiptuneSynth.astro',
  'EuclideanRhythmWheel.astro',
  'ThereminCanvas.astro',
  'GranularShredderCanvas.astro',
  'ModemTelecomCanvas.astro',
  'AudioVisualizer3DCanvas.astro',
];

const allSandboxes = fs
  .readdirSync(dir)
  .filter((f) => f.endsWith('.astro') && !f.startsWith('Sandbox'))
  .sort();
assert.equal(allSandboxes.length, 32, 'Expected 32 sandbox components');

// 1. Audio & DSP: boot guard in every file
console.log('1. Audio & DSP boot guards...');
for (const f of audioSandboxes) {
  assert.ok(read(f).includes('__sandboxBooted'), `${f} has __sandboxBooted guard`);
}
console.log('✓ All 7 Audio & DSP sandboxes boot-guarded.');

// 2. Audio & DSP: DPR-aware resize (clamped to 2 + setTransform)
console.log('2. Audio & DSP DPR resize...');
for (const f of audioSandboxes) {
  const code = read(f);
  assert.ok(
    code.includes('Math.min(window.devicePixelRatio || 1, 2)'),
    `${f} clamps DPR to 2`
  );
  assert.ok(
    code.includes('setTransform') || code.includes('track.radius * dpr'),
    `${f} applies DPR setTransform or explicit DPR coordinate scaling`
  );
}
console.log('✓ All 7 Audio & DSP sandboxes apply clamped DPR setTransform.');

// 3. Audio & DSP: finite slider guards
console.log('3. Audio & DSP slider finite guards...');
for (const f of audioSandboxes) {
  const code = read(f);
  const parses = (code.match(/parseInt|parseFloat/g) || []).length;
  if (parses > 0) {
    assert.ok(code.includes('Number.isFinite'), `${f} finite-guards its slider parse(s)`);
  }
}
console.log('✓ All Audio & DSP sliders guarded.');

// 4. Audio & DSP: WebAudio node disconnect & AudioContext close()
console.log('4. Audio & DSP WebAudio node hygiene...');
for (const f of audioSandboxes) {
  const code = read(f);
  assert.ok(code.includes('.close('), `${f} closes AudioContext on teardown`);
  assert.ok(code.includes('.disconnect('), `${f} disconnects WebAudio nodes`);
}
{
  const chip = read('ChiptuneSynth.astro');
  assert.ok(chip.includes('fmMod.connect(fmModGain)'), 'ChiptuneSynth connects FM modulator through fmModGain');
  assert.ok(chip.includes('fmModGain.connect(osc.frequency)'), 'ChiptuneSynth connects fmModGain to carrier frequency');
  assert.ok(chip.includes('clearPendingTimers()'), 'ChiptuneSynth clears scheduled UI timers on stop/teardown');

  const gran = read('GranularShredderCanvas.astro');
  assert.ok(gran.includes('src.onended'), 'GranularShredder disconnects finished grain nodes onended');
  for (const bank of ['bells', 'bass', 'drone', 'glitch']) {
    const pcm = synthesizeGranularBank(bank, 22050);
    assert.equal(pcm.length, Math.floor(22050 * 2.5), `Granular bank ${bank} must be 2.5s long`);
    // Verify both first half and second half of buffer contain active signal (scrubbing invariant)
    let energyFirstHalf = 0;
    let energySecondHalf = 0;
    const mid = Math.floor(pcm.length / 2);
    for (let i = 0; i < mid; i++) energyFirstHalf += pcm[i] * pcm[i];
    for (let i = mid; i < pcm.length; i++) energySecondHalf += pcm[i] * pcm[i];
    assert.ok(energyFirstHalf > 10 && energySecondHalf > 10, `Granular bank ${bank} must stay active across full 0..1 scrub range`);
  }
  assert.ok(computeGaborGrainGain(60, 0.5) < computeGaborGrainGain(10, 0.05), 'Gabor grain gain scales inversely with sqrt(overlap)');

  const modem = read('ModemTelecomCanvas.astro');
  assert.ok(modem.includes('osc1.onended'), 'ModemTelecom disconnects tone oscillators onended');
  assert.ok(modem.includes('src.onended'), 'ModemTelecom disconnects noise buffer source onended');

  const theremin = read('ThereminCanvas.astro');
  assert.ok(theremin.includes('teardownAudioNodes()'), 'Theremin tears down full node chain including compressor');

  const viz = read('AudioVisualizer3DCanvas.astro');
  assert.ok(viz.includes('osc.onended'), 'AudioVisualizer3D disconnects synth note nodes onended');
  assert.ok(
    viz.includes('const w = canvas.clientWidth || canvas.width;'),
    'AudioVisualizer3D render() uses CSS clientWidth under DPR transform'
  );
}
console.log('✓ All 7 Audio & DSP sandboxes pass WebAudio node & DSP hygiene.');

// 5. Universal 32/32: TypedArray state buffers in every sandbox
console.log('5. Universal 32/32 TypedArray compliance...');
for (const f of allSandboxes) {
  const code = read(f);
  assert.ok(
    /Float32Array|Float64Array|Uint8Array|Uint8ClampedArray|Int32Array|Uint32Array/.test(code),
    `${f} uses TypedArray buffers`
  );
}
console.log('✓ 32/32 sandboxes use TypedArray buffers.');

// 6. Universal 32/32: Symmetric window event listeners & cancelAnimationFrame in cleanup
console.log('6. Universal 32/32 window listener symmetry & cleanup rAF cancellation...');
for (const f of allSandboxes) {
  const code = read(f);
  const scriptMatch = code.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(scriptMatch, `${f} has <script> block`);
  const script = scriptMatch[1];

  const added = [...script.matchAll(/window\.addEventListener\(\s*['"]([^'"]+)['"]/g)].map((m) => m[1]);
  const removed = [...script.matchAll(/window\.removeEventListener\(\s*['"]([^'"]+)['"]/g)].map((m) => m[1]);
  for (const ev of new Set(added)) {
    assert.ok(removed.includes(ev), `${f} removes window '${ev}' listener on teardown`);
  }

  // Ensure cleanup/teardown handler cancels animation frame
  const namedSwap = script.match(/addEventListener\(\s*['"]astro:before-swap['"]\s*,\s*([a-zA-Z0-9_$]+)/);
  if (namedSwap) {
    const handlerName = namedSwap[1];
    const fnRegex = new RegExp(`(?:const|let|function)\\s+${handlerName}\\b[\\s\\S]{0,1400}?cancelAnimationFrame`);
    assert.ok(
      fnRegex.test(script),
      `${f} calls cancelAnimationFrame inside its '${handlerName}' astro:before-swap handler`
    );
  } else {
    const inlineIdx = script.lastIndexOf('astro:before-swap');
    assert.ok(inlineIdx > 0, `${f} registers astro:before-swap handler`);
    const inlineSlice = script.slice(Math.max(0, inlineIdx - 900), inlineIdx + 1400);
    assert.ok(
      inlineSlice.includes('cancelAnimationFrame'),
      `${f} calls cancelAnimationFrame inside its astro:before-swap teardown path`
    );
  }
}
console.log('✓ 32/32 sandboxes have symmetric window listeners and cancelAnimationFrame in cleanup.');

// 7. Universal 32/32: TypeScript compiler semantic check across all sandbox <script> blocks
console.log('7. Universal 32/32 TypeScript semantic check...');
const tmpDir = '/tmp/astro-sandbox-ts-verify';
fs.mkdirSync(tmpDir, { recursive: true });
const tsFiles = [];
for (const f of allSandboxes) {
  const code = read(f);
  const m = code.match(/<script>([\s\S]*?)<\/script>/);
  const out = path.join(tmpDir, f.replace('.astro', '.ts'));
  fs.writeFileSync(out, (m ? m[1] : '') + '\nexport {};\n');
  tsFiles.push(out);
}
const program = ts.createProgram(tsFiles, {
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  lib: ['lib.es2022.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'],
  strict: false,
  noEmit: true,
  skipLibCheck: true,
});
const diagnostics = [];
for (const sf of program.getSourceFiles()) {
  if (!sf.fileName.startsWith(tmpDir)) continue;
  const diags = [
    ...program.getSyntacticDiagnostics(sf),
    ...program.getSemanticDiagnostics(sf),
  ].filter((d) => d.code !== 2307); // ignore relative import path resolution from /tmp
  for (const d of diags) {
    const pos = d.file ? d.file.getLineAndCharacterOfPosition(d.start || 0) : { line: 0 };
    diagnostics.push(
      `${path.basename(sf.fileName)}:${pos.line + 1} TS${d.code}: ${ts.flattenDiagnosticMessageText(d.messageText, '\n')}`
    );
  }
}
fs.rmSync(tmpDir, { recursive: true, force: true });
assert.deepEqual(diagnostics, [], `Expected 0 TypeScript errors across 32 sandboxes, got:\n${diagnostics.join('\n')}`);
console.log('✓ 32/32 sandboxes pass TypeScript compiler semantic verification with 0 errors.');

console.log('\nALL AUDIO & DSP + 32-SANDBOX UNIVERSAL CHECKS PASSED.');
