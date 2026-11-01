import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

console.log('--- VERIFYING EUCLIDEAN POLYRHYTHM WHEEL AUDIO ENGINE & TIMING ---');

const filePath = path.resolve('src/components/sandboxes/EuclideanRhythmWheel.astro');
assert.ok(fs.existsSync(filePath), 'EuclideanRhythmWheel.astro must exist');

const code = fs.readFileSync(filePath, 'utf-8');

// 1. Play button in HUD
assert.ok(code.includes('id="euclidean-play-btn"'), 'Must have play button #euclidean-play-btn');
assert.ok(code.includes('data-label-play='), 'Must have data-label-play attribute');
assert.ok(code.includes('data-label-stop='), 'Must have data-label-stop attribute');

// 2. Touch handling & Canvas styling
assert.ok(code.includes('touch-none'), 'Canvas must have touch-none class');

// 3. Audio Engine robustness
assert.ok(code.includes('ensureAudioContext'), 'Must define ensureAudioContext helper');
assert.ok(code.includes('noiseBuffer'), 'Must preallocate noiseBuffer for authentic drum snare/hi-hat synthesis');
assert.ok(code.includes('audioCtx.resume()'), 'Must resume AudioContext on gesture');
assert.ok(code.includes('audioCtx.close()'), 'Must close AudioContext in cleanup');
assert.ok(code.includes('astro:before-swap'), 'Must register astro:before-swap listener');

// 4. Safe timing, headroom gain staging & brickwall limiter
assert.ok(code.includes('createDynamicsCompressor'), 'Must route Euclidean masterGain through DynamicsCompressorNode');
assert.ok(code.includes('Math.max(now, time)'), 'Must enforce safe future lookahead scheduling');
assert.ok(!code.includes('+ 0.008'), 'Must not use + 0.008 band-aid offset that causes burst voice stacking');

const kickMatch = code.match(/type\s*===\s*'KICK'[\s\S]*?gain\.gain\.setValueAtTime\(\s*([0-9.]+)/);
assert.ok(kickMatch && parseFloat(kickMatch[1]) <= 0.40, 'Kick gain must be <= 0.40 to prevent DAC clipping');

const snareOscMatch = code.match(/type\s*===\s*'SNARE'[\s\S]*?oscGain\.gain\.setValueAtTime\(\s*([0-9.]+)/);
const snareNoiseMatch = code.match(/type\s*===\s*'SNARE'[\s\S]*?noiseGain\.gain\.setValueAtTime\(\s*([0-9.]+)/);
assert.ok(snareOscMatch && snareNoiseMatch, 'Snare osc and noise gains must be defined');
assert.ok(
  parseFloat(snareOscMatch[1]) + parseFloat(snareNoiseMatch[1]) <= 0.50,
  'Snare combined gain must be <= 0.50'
);

const bassQMatch = code.match(/type\s*===\s*'BASS'[\s\S]*?filter\.Q\.setValueAtTime\(\s*([0-9.]+)/);
const bassGainMatch = code.match(/type\s*===\s*'BASS'[\s\S]*?gain\.gain\.setValueAtTime\(\s*([0-9.]+)/);
assert.ok(bassQMatch && parseFloat(bassQMatch[1]) <= 3.0, 'Bass filter Q must be <= 3.0 to prevent resonant blowup');
assert.ok(bassGainMatch && parseFloat(bassGainMatch[1]) <= 0.25, 'Bass gain must be <= 0.25');

// 5. Direct canvas interaction & cleanup (Pointer Events cover mouse + touch)
assert.ok(code.includes("canvas.addEventListener('pointerdown'"), 'Must allow direct canvas tap to unlock audio');
assert.ok(code.includes("canvas.removeEventListener('pointerdown'"), 'Must detach canvas tap listener in cleanup');

// 6. Option A HUD compliance
assert.ok(code.includes('data-sandbox-container="euclidean-rhythms"'), 'Must preserve container contract');
assert.ok(code.includes('btn-toggle-hud'), 'Must preserve HUD toggle button');
assert.ok(code.includes("e.key === 'Tab'"), 'Must preserve Tab key binding');

console.log('✓ All Euclidean Polyrhythm Wheel audio invariants verified successfully (Exit 0)');
