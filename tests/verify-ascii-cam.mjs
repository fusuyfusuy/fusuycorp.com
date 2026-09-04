import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

console.log('--- VERIFYING ASCII WEBCAM HARDENING & LIFECYCLE GUARDS ---');

const filePath = path.resolve('src/components/sandboxes/AsciiCamRaycaster.astro');
assert.ok(fs.existsSync(filePath), 'AsciiCamRaycaster.astro must exist');

const code = fs.readFileSync(filePath, 'utf-8');

// 1. Hardware Stream Race Condition Guards
assert.ok(code.includes('activeSessionId'), 'Must track active session ID to prevent race conditions during getUserMedia prompts');
assert.ok(code.includes('isDestroyed'), 'Must track isDestroyed flag');
assert.ok(code.includes('stream.getTracks().forEach'), 'Must stop all camera tracks immediately on abort or teardown');
assert.ok(code.includes('video.pause()'), 'Must explicitly pause video element on teardown');
assert.ok(code.includes('video.srcObject = null'), 'Must detach srcObject on teardown');

// 2. Zero-thrash Canvas Resizing
assert.ok(code.includes('updateDimensions'), 'Must use dedicated dimension updater function');
// Ensure processFrame does not assign hiddenCanvas.width = cols on every frame
const processFrameBody = code.slice(code.indexOf('function processFrame()'), code.indexOf('rafId = requestAnimationFrame(processFrame)'));
assert.ok(!processFrameBody.includes('hiddenCanvas.width = cols'), 'hiddenCanvas must not be re-allocated in processFrame() loop');

// 3. Braille & Charset Diversity
assert.ok(code.includes('braille:'), 'Must include 64-level Unicode Braille matrix');
assert.ok(code.includes('data-set="braille"'), 'Must expose Braille palette button in HUD');

// 4. Contrast & Mathematical Processing
assert.ok(code.includes('id="contrast-slider"'), 'Must expose contrast slider in HUD');
assert.ok(code.includes('(lum - 0.5) * contrast + 0.5'), 'Must apply midpoint contrast expansion formula');

// 5. In-HUD Brutalist Error Banner (No blocking alert)
assert.ok(code.includes('id="ascii-error-banner"'), 'Must include brutalist in-HUD error banner');
assert.ok(!code.includes('alert('), 'Must never use blocking window.alert()');
assert.ok(code.includes('navigator.clipboard.writeText'), 'Must handle clipboard text export');

// 6. Option A HUD & Lifecycle Compliance
assert.ok(code.includes('data-sandbox-container="ascii-cam"'), 'Must preserve Option A container contract');
assert.ok(code.includes('btn-toggle-hud'), 'Must preserve HUD toggle button');
assert.ok(code.includes("e.key === 'Tab'"), 'Must preserve Tab key binding');
assert.ok(code.includes('astro:before-swap'), 'Must register astro:before-swap listener');

console.log('✓ All ASCII Webcam invariants verified successfully (Exit 0)');
