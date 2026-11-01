import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  computeEuclideanPattern,
  synthesizeEuclideanVoice,
  computeTonalToHissRatio,
} from '../src/utils/sandboxes/euclideanCore.ts';

console.log('--- VERIFYING EUCLIDEAN POLYRHYTHM WHEEL CLEAN-ROOM DSP & BJORKLUND CORE ---');

// 1. Pure Bjorklund E(k, n, rot) Mathematical Invariants
{
  const tresillo = computeEuclideanPattern(3, 8, 0);
  assert.equal(tresillo.length, 8, 'E(3,8) length must be 8');
  assert.equal(tresillo.reduce((a, b) => a + b, 0), 3, 'E(3,8) must contain exactly 3 pulses');

  const rotated = computeEuclideanPattern(3, 8, 2);
  for (let i = 0; i < 8; i++) {
    assert.equal(rotated[(i + 2) % 8], tresillo[i], 'Rotation phi=2 must shift necklace cyclically by 2');
  }
  console.log('  ✓ Pure Bjorklund E(k, n, φ) necklace generator & cyclic phase rotation verified');
}

// 2. Pure Multi-Kit PCM Synthesis & Anti-Hiss Spectral Proof
{
  const kits = ['808', 'fm', 'marimba', 'synth'];
  const voices = ['KICK', 'SNARE', 'HIHAT', 'BASS'];

  for (const kit of kits) {
    for (const voice of voices) {
      const pcm = synthesizeEuclideanVoice(voice, kit, 44100, 2);
      assert.ok(pcm instanceof Float32Array && pcm.length > 500, `${kit}:${voice} must return non-empty Float32Array`);

      let maxAbs = 0;
      let sum = 0;
      for (let i = 0; i < pcm.length; i++) {
        assert.ok(Number.isFinite(pcm[i]), `${kit}:${voice} sample ${i} must be finite`);
        sum += pcm[i];
        const a = Math.abs(pcm[i]);
        if (a > maxAbs) maxAbs = a;
      }
      const dcOffset = Math.abs(sum / pcm.length);
      assert.ok(dcOffset < 0.005, `${kit}:${voice} DC offset ${dcOffset} must be < 0.005`);
      assert.ok(maxAbs >= 0.20 && maxAbs <= 0.60, `${kit}:${voice} peak ${maxAbs} must be staged in [0.20, 0.60]`);

      if (voice !== 'HIHAT') {
        const tonalRatio = computeTonalToHissRatio(pcm);
        assert.ok(
          tonalRatio > 2.5,
          `${kit}:${voice} tonal-to-hiss ratio (${tonalRatio.toFixed(2)}) must exceed 2.5 (no white-noise snake hiss)`
        );
      }
    }
  }
  console.log('  ✓ All 4 DSP Kits (808, FM, Marimba, Synth) x 4 Voices verified (zero DC, staged peaks, tonal-to-hiss > 2.5)');
}

// 3. Component Shell Invariants
const filePath = path.resolve('src/components/sandboxes/EuclideanRhythmWheel.astro');
assert.ok(fs.existsSync(filePath), 'EuclideanRhythmWheel.astro must exist');

const code = fs.readFileSync(filePath, 'utf-8');

assert.ok(code.includes('id="euclidean-play-btn"'), 'Must have play button #euclidean-play-btn');
assert.ok(code.includes('data-label-play='), 'Must have data-label-play attribute');
assert.ok(code.includes('data-label-stop='), 'Must have data-label-stop attribute');
assert.ok(code.includes('touch-none'), 'Canvas must have touch-none class');

assert.ok(code.includes('ensureAudioContext'), 'Must define ensureAudioContext helper');
assert.ok(code.includes('noiseBuffer'), 'Must maintain prewarmed audio buffer reference');
assert.ok(code.includes('audioCtx.resume()'), 'Must resume AudioContext on gesture');
assert.ok(code.includes('audioCtx.close()'), 'Must close AudioContext in cleanup');
assert.ok(code.includes('astro:before-swap'), 'Must register astro:before-swap listener');

assert.ok(code.includes('createDynamicsCompressor'), 'Must route Euclidean masterGain through DynamicsCompressorNode');
assert.ok(code.includes('Math.max(now, time)'), 'Must enforce safe future lookahead scheduling');
assert.ok(!code.includes('+ 0.008'), 'Must not use + 0.008 band-aid offset that causes burst voice stacking');

const kickMatch = code.match(/type\s*===\s*'KICK'[\s\S]*?gain\.gain\.setValueAtTime\(\s*([0-9.]+)/);
assert.ok(kickMatch && parseFloat(kickMatch[1]) <= 0.40, 'Kick gain must be <= 0.40 to prevent DAC clipping');

const snareOscMatch = code.match(/type\s*===\s*'SNARE'[\s\S]*?oscGain\.gain\.setValueAtTime\(\s*([0-9.]+)/);
const snareNoiseMatch = code.match(/type\s*===\s*'SNARE'[\s\S]*?noiseGain\.gain\.setValueAtTime\(\s*([0-9.]+)/);
assert.ok(snareOscMatch && snareNoiseMatch, 'Snare gains must be defined');
assert.ok(
  parseFloat(snareOscMatch[1]) + parseFloat(snareNoiseMatch[1]) <= 0.50,
  'Snare combined gain must be <= 0.50'
);

const bassQMatch = code.match(/else\s+if\s*\(\s*type\s*===\s*'BASS'\s*\)[\s\S]*?filter\.Q\.setValueAtTime\(\s*([0-9.]+)/);
const bassGainMatch = code.match(/else\s+if\s*\(\s*type\s*===\s*'BASS'\s*\)[\s\S]*?gain\.gain\.setValueAtTime\(\s*([0-9.]+)/);
assert.ok(bassQMatch && parseFloat(bassQMatch[1]) <= 3.0, 'Bass filter Q must be <= 3.0 to prevent resonant blowup');
assert.ok(bassGainMatch && parseFloat(bassGainMatch[1]) <= 0.25, 'Bass gain must be <= 0.25');

assert.ok(code.includes("canvas.addEventListener('pointerdown'"), 'Must allow direct canvas tap to unlock audio');
assert.ok(code.includes("canvas.removeEventListener('pointerdown'"), 'Must detach canvas tap listener in cleanup');
assert.ok(code.includes('data-sandbox-container="euclidean-rhythms"'), 'Must preserve container contract');
assert.ok(code.includes('btn-toggle-hud'), 'Must preserve HUD toggle button');
assert.ok(code.includes("e.key === 'Tab'"), 'Must preserve Tab key binding');

console.log('✓ All Euclidean Polyrhythm Wheel audio & mathematical invariants verified successfully (Exit 0)');
