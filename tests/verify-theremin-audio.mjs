import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

console.log('--- VERIFYING OPTICAL WEBAUDIO THEREMIN ENGINE & GESTURE CONTROLS ---');

const filePath = path.resolve('src/components/sandboxes/ThereminCanvas.astro');
assert.ok(fs.existsSync(filePath), 'ThereminCanvas.astro must exist');

const code = fs.readFileSync(filePath, 'utf-8');

// 1. Audio Button in HUD
assert.ok(code.includes('id="theremin-audio-btn"'), 'Must have audio toggle button #theremin-audio-btn');
assert.ok(code.includes('data-audio-on='), 'Must have data-audio-on attribute');
assert.ok(code.includes('data-audio-off='), 'Must have data-audio-off attribute');

// 2. Touch handling & Canvas styling
assert.ok(code.includes('touch-none'), 'Canvas must have touch-none class to prevent mobile scroll stealing');

// 3. Pointer events
const requiredEvents = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'pointerleave'];
for (const ev of requiredEvents) {
  assert.ok(code.includes(`addEventListener('${ev}'`) || code.includes(`addEventListener("${ev}"`), `Must listen for ${ev}`);
  assert.ok(code.includes(`removeEventListener('${ev}'`) || code.includes(`removeEventListener("${ev}"`), `Must remove listener for ${ev} in cleanup`);
}

// 4. WebAudio lifecycle & gestures
assert.ok(code.includes('audioCtx.resume()'), 'Must resume AudioContext on gesture');
assert.ok(code.includes('setAudioState'), 'Must have setAudioState function');
assert.ok(code.includes('audioCtx.close()'), 'Must close AudioContext in cleanup');
assert.ok(code.includes('astro:before-swap'), 'Must register astro:before-swap listener');

// 5. Portamento Glide & Continuous Sub-pixel Smoothing (Zero-stepping on slow movement)
assert.ok(code.includes('id="glide-slider"'), 'Must have portamento glide slider');
assert.ok(code.includes('smoothedX'), 'Must implement continuous smoothed coordinate tracking');
assert.ok(code.includes('smoothedY'), 'Must implement continuous smoothed coordinate tracking');
assert.ok(!code.slice(code.indexOf('function draw('), code.indexOf('function draw(') + 800).includes('getBoundingClientRect()'), 'Must not call getBoundingClientRect inside draw() render loop');

// 6. Option A HUD compliance
assert.ok(code.includes('data-sandbox-container="theremin"'), 'Must preserve container contract');
assert.ok(code.includes('btn-toggle-hud'), 'Must preserve HUD toggle button');
assert.ok(code.includes("e.key === 'Tab'"), 'Must preserve Tab key binding');

console.log('✓ All Optical WebAudio Theremin invariants (including continuous anti-stepping smoothing) verified successfully (Exit 0)');
