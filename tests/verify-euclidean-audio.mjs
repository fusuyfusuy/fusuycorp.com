import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

console.log('--- VERIFYING EUCLIDEAN POLYRHYTHM WHEEL AUDIO ENGINE & TIMING ---');

const filePath = path.resolve('src/components/sandboxes/EuclideanRhythmWheel.astro');
assert.ok(fs.existsSync(filePath), 'EuclideanRhythmWheel.astro must exist');

const code = fs.readFileSync(filePath, 'utf-8');

// 1. Play button & status in HUD
assert.ok(code.includes('id="euclidean-play-btn"'), 'Must have play button #euclidean-play-btn');
assert.ok(code.includes('data-label-play='), 'Must have data-label-play attribute');
assert.ok(code.includes('data-label-stop='), 'Must have data-label-stop attribute');
assert.ok(code.includes('id="euclidean-status"'), 'Must have status badge #euclidean-status');

// 2. Touch handling & Canvas styling
assert.ok(code.includes('touch-none'), 'Canvas must have touch-none class');

// 3. Audio Engine robustness
assert.ok(code.includes('ensureAudioContext'), 'Must define ensureAudioContext helper');
assert.ok(code.includes('noiseBuffer'), 'Must preallocate noiseBuffer for authentic drum snare/hi-hat synthesis');
assert.ok(code.includes('audioCtx.resume()'), 'Must resume AudioContext on gesture');
assert.ok(code.includes('audioCtx.close()'), 'Must close AudioContext in cleanup');
assert.ok(code.includes('astro:before-swap'), 'Must register astro:before-swap listener');

// 4. Safe timing & future scheduling
assert.ok(code.includes('+ 0.008') || code.includes('Math.max(now, time)'), 'Must enforce safe future lookahead scheduling to prevent audio thread clipping');

// 5. Direct canvas interaction & cleanup
assert.ok(code.includes("canvas.addEventListener('click'"), 'Must allow direct canvas click/tap to unlock audio');
assert.ok(code.includes("canvas.removeEventListener('click'"), 'Must detach canvas click listener in cleanup');

// 6. Option A HUD compliance
assert.ok(code.includes('data-sandbox-container="euclidean-rhythms"'), 'Must preserve container contract');
assert.ok(code.includes('btn-toggle-hud'), 'Must preserve HUD toggle button');
assert.ok(code.includes("e.key === 'Tab'"), 'Must preserve Tab key binding');

console.log('✓ All Euclidean Polyrhythm Wheel audio invariants verified successfully (Exit 0)');
