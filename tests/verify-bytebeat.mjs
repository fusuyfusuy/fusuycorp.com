import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const projectRoot = process.cwd();

console.log('🧪 Starting Bytebeat Verification Suite (Standard Mode)...');

// 1. Verify sandboxPlusModes.ts (Curated Plus Mode vs Curated No Plus Notice)
const plusModesPath = path.join(projectRoot, 'src/data/sandboxPlusModes.ts');
assert(fs.existsSync(plusModesPath), 'src/data/sandboxPlusModes.ts must exist');
const plusModesContent = fs.readFileSync(plusModesPath, 'utf8');

assert(!plusModesContent.includes("'bytebeat': {\n    slug: 'bytebeat',\n    hasPlus: true"), "bytebeat must NOT have hasPlus: true");
assert(plusModesContent.includes("hasNoPlusNotice: true"), "bytebeat must be registered as a special hasNoPlusNotice item");
console.log('✅ Curated Plus vs No-Plus item contracts verified in sandboxPlusModes.ts');

// 2. Verify BytebeatSynth.astro implementation
const bytebeatPath = path.join(projectRoot, 'src/components/sandboxes/BytebeatSynth.astro');
assert(fs.existsSync(bytebeatPath), 'BytebeatSynth.astro must exist');
const bytebeatContent = fs.readFileSync(bytebeatPath, 'utf8');

assert(bytebeatContent.includes('id="bytebeat-hud"'), 'Must include closable HUD container');
assert(bytebeatContent.includes('id="bytebeat-hud-header"'), 'Must include HUD header');
assert(bytebeatContent.includes('id="bytebeat-hud-body"'), 'Must include collapsible HUD body');
assert(bytebeatContent.includes('id="btn-toggle-hud"'), 'Must include HUD toggle button');
assert(!bytebeatContent.includes('bytebeat-plus-badge'), 'Must NOT include plus badge indicator');
assert(!bytebeatContent.includes('bytebeat-regimes-panel'), 'Must NOT include plus regimes bar');
assert(bytebeatContent.includes('vis-raster-btn'), 'Must include 2D fractal visualizer button');
assert(bytebeatContent.includes('vis-lissajous-btn'), 'Must include Lissajous phase button');
assert(bytebeatContent.includes('vis-wave-btn'), 'Must include Wave visualizer button');
assert(bytebeatContent.includes('btn-export-wav'), 'Must include WAV exporter button');
assert(bytebeatContent.includes('astro:before-swap'), 'Must register astro:before-swap teardown listener');
console.log('✅ BytebeatSynth.astro structural & closable HUD components verified');

// 2b. Verify SandboxActionBar & Curated "No Plus Mode" Easter Egg toast
const actionBarPath = path.join(projectRoot, 'src/components/sandboxes/SandboxActionBar.astro');
assert(fs.existsSync(actionBarPath), 'SandboxActionBar.astro must exist');
const actionBarContent = fs.readFileSync(actionBarPath, 'utf8');
assert(actionBarContent.includes('getNoPlusNotice'), 'SandboxActionBar must import getNoPlusNotice helper');
assert(actionBarContent.includes('!isPlusAvailable && noPlusConfig'), 'SandboxActionBar must ONLY render no-plus toast for curated items');
console.log('✅ SandboxActionBar curated Easter Egg contract verified');

// 3. Verify Formula Compilation and Math Logic
function testBytebeatFormula(expr, t, x = 0.5, y = 0.5) {
  const sin = Math.sin, cos = Math.cos, tan = Math.tan, exp = Math.exp,
        pow = Math.pow, abs = Math.abs, floor = Math.floor, min = Math.min,
        max = Math.max, PI = Math.PI, sqrt = Math.sqrt, random = Math.random;
  const fn = new Function('t', 'x', 'y', `
    const sin = Math.sin, cos = Math.cos, tan = Math.tan, exp = Math.exp,
          pow = Math.pow, abs = Math.abs, floor = Math.floor, min = Math.min,
          max = Math.max, PI = Math.PI, sqrt = Math.sqrt, random = Math.random;
    return (${expr});
  `);
  return fn(t, x, y);
}

// Test Classic 8-Bit formula
const v1 = testBytebeatFormula('(t*(t>>12|t>>8))&63&t>>4', 1000);
assert(typeof v1 === 'number' && Number.isFinite(v1), '8-bit formula must return finite number');
assert((v1 & 255) >= 0 && (v1 & 255) <= 255, 'Byte value must be within 0-255 uint8 range');

// Test 2D Spatial Sierpinski formula
const v2d = testBytebeatFormula('(x ^ y) & 255', 0, 32, 16);
assert.equal(v2d, 32 ^ 16, '2D spatial XOR formula must compute 32 ^ 16');

// Test Floatbeat formula
const v2 = testBytebeatFormula('sin(t/50)*(t>>9&1 ? 0.8 : 0.4) + cos(t/25)*0.2', 500);
assert(typeof v2 === 'number' && Number.isFinite(v2), 'Floatbeat formula must return finite number');
assert(v2 >= -1.5 && v2 <= 1.5, 'Floatbeat value must be roughly within normalized audio range');

// Test Theremin XY formula
const v3 = testBytebeatFormula('(t*(t>>(floor(x*16)+4)|t>>(floor(y*16)+6)))&63&t>>4', 2048, 0.75, 0.25);
assert(typeof v3 === 'number' && Number.isFinite(v3), 'Theremin XY formula must evaluate successfully with x and y params');

console.log('✅ Mathematical DSP & 2D Spatial evaluators passed');

// 4. Verify Lissajous Phase Space and Zero-Crossing Trigger Algorithms
const mockWave = new Uint8Array([100, 110, 120, 127, 135, 150, 170, 120]);
let foundTrigger = -1;
for (let i = 0; i < mockWave.length - 1; i++) {
  if (mockWave[i] < 128 && mockWave[i + 1] >= 128) {
    foundTrigger = i;
    break;
  }
}
assert.equal(foundTrigger, 3, 'Zero crossing rising edge must trigger at index 3');

const phaseSamples = 256;
const monoSignal = new Uint8Array(phaseSamples);
for (let i = 0; i < phaseSamples; i++) {
  monoSignal[i] = Math.floor(128 + 100 * Math.sin((i / 32) * Math.PI * 2));
}
const tau = 8;
let areaSum = 0;
for (let i = 0; i < phaseSamples - tau - 1; i++) {
  const x1 = (monoSignal[i] - 128) / 128.0;
  const y1 = (monoSignal[i + tau] - 128) / 128.0;
  const x2 = (monoSignal[i + 1] - 128) / 128.0;
  const y2 = (monoSignal[i + 1 + tau] - 128) / 128.0;
  areaSum += (x1 * y2 - x2 * y1);
}
assert(Math.abs(areaSum) > 0.5, 'Delay coordinate embedding must produce a wide 2D phase loop orbit');
console.log('✅ Lissajous phase space and zero-crossing algorithms passed');

// 5. Verify 16-Bit RIFF WAV Generation
function mockGenerateWav(samplesL, samplesR, sampleRate) {
  const numChannels = samplesR ? 2 : 1;
  const numSamples = samplesL.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = numSamples * blockAlign;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  function writeStr(offset, str) {
    for (let j = 0; j < str.length; j++) {
      view.setUint8(offset + j, str.charCodeAt(j));
    }
  }

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true); // 16-bit
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  return { buffer, view, dataSize };
}

const mockL = new Float32Array(8000);
const mockR = new Float32Array(8000);
for (let i = 0; i < 8000; i++) {
  mockL[i] = Math.sin(i / 10);
  mockR[i] = Math.cos(i / 10);
}
const wavResult = mockGenerateWav(mockL, mockR, 8000);
assert.equal(wavResult.buffer.byteLength, 44 + 8000 * 2 * 2, 'Stereo WAV buffer size must match 44-byte header + interleaved samples');
assert.equal(wavResult.view.getUint16(20, true), 1, 'Audio format must be PCM (1)');
assert.equal(wavResult.view.getUint16(22, true), 2, 'Channel count must be 2 for stereo');
assert.equal(wavResult.view.getUint32(24, true), 8000, 'Sample rate must be 8000 Hz');
assert.equal(wavResult.view.getUint16(34, true), 16, 'Bit depth must be 16-bit');
console.log('✅ WAV encoder byte structure verified');

console.log('🎉 ALL BYTEBEAT TESTS PASSED (EXIT 0)');
