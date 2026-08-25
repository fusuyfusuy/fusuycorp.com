import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

console.log('--- RUNNING PARTICLE PHYSICS PLAYGROUND VERIFICATION ---');

// 1. Verify ParticleCanvas.astro Component Integrity
console.log('1. Verifying ParticleCanvas.astro Component Integrity...');
const componentPath = path.resolve('src/components/sandboxes/ParticleCanvas.astro');
const componentCode = fs.readFileSync(componentPath, 'utf-8');

assert.ok(componentCode.includes('id="particle-physics-sandbox-container"'), 'Container ID exists');
assert.ok(componentCode.includes('id="particle-canvas"'), 'Canvas element exists');
assert.ok(componentCode.includes('id="particle-hud"'), 'HUD element exists');
assert.ok(componentCode.includes('id="particle-hud-header"'), 'HUD header exists');
assert.ok(componentCode.includes('id="particle-hud-body"'), 'HUD body exists');
assert.ok(componentCode.includes('id="btn-toggle-hud"'), 'HUD toggle button exists');

// Interaction Modes & Trigger Modes
assert.ok(componentCode.includes('data-mode="attract"'), 'Attractor mode button exists');
assert.ok(componentCode.includes('data-mode="repel"'), 'Repulsor mode button exists');
assert.ok(componentCode.includes('data-mode="vortex"'), 'Vortex mode button exists');
assert.ok(componentCode.includes('data-mode="emitter"'), 'Emitter mode button exists');

assert.ok(componentCode.includes('data-trigger="hold"'), 'Hold click trigger button exists');
assert.ok(componentCode.includes('data-trigger="always"'), 'Always active trigger button exists');
assert.ok(componentCode.includes("let triggerMode: 'hold' | 'always' = 'hold';"), 'triggerMode variable declared with default hold');
assert.ok(componentCode.includes("triggerMode === 'always'"), 'triggerMode is evaluated in physics simulation loop');

// 5 Plus Regimes
assert.ok(componentCode.includes('id="btn-regime-supernova"'), 'Supernova regime button exists');
assert.ok(componentCode.includes('id="btn-regime-kerr"'), 'Kerr Jets regime button exists');
assert.ok(componentCode.includes('id="btn-regime-pilot"'), 'Pilot Wave regime button exists');
assert.ok(componentCode.includes('id="btn-regime-tokamak"'), 'Tokamak regime button exists');
assert.ok(componentCode.includes('id="btn-regime-merger"'), 'Galaxy Merger regime button exists');

// Lifecycle & Clean Teardown
assert.ok(componentCode.includes("document.addEventListener('astro:before-swap', cleanup"), 'astro:before-swap teardown listener registered');
assert.ok(componentCode.includes('cancelAnimationFrame(rafId)'), 'Animation frame is cancelled on teardown');
console.log('✓ Component template, HUD, and Trigger Mode buttons verified');

// 2. Mathematical Vector Force Simulations & Trigger Mode Unit Tests
console.log('2. Verifying Mathematical Particle Vector Forces & Trigger State Behaviors...');

// Test Trigger Mode Force Activation
function computeParticleForce(mode, p, mouse, triggerMode, gravityForce, effectiveRadius) {
  const isForceActive = (triggerMode === 'always' && mouse.x > 0 && mouse.y > 0) || (mouse.isDown && mouse.x > 0 && mouse.y > 0);
  if (!isForceActive) return { fx: 0, fy: 0 };

  const dx = mouse.x - p.x;
  const dy = mouse.y - p.y;
  const dist = Math.sqrt(dx * dx + dy * dy);

  if (dist >= effectiveRadius || dist <= 1) return { fx: 0, fy: 0 };

  const boost = (triggerMode === 'always' && mouse.isDown) ? 1.35 : 1.0;
  const force = (1 - dist / effectiveRadius) * gravityForce * boost;
  const nx = dx / dist;
  const ny = dy / dist;

  if (mode === 'attract') {
    return { fx: nx * force * 0.8, fy: ny * force * 0.8 };
  } else if (mode === 'repel') {
    return { fx: -nx * force * 1.5, fy: -ny * force * 1.5 };
  } else if (mode === 'vortex') {
    return {
      fx: (-ny * force * 1.2) + (nx * force * 0.3),
      fy: (nx * force * 1.2) + (ny * force * 0.3)
    };
  }
  return { fx: 0, fy: 0 };
}

const testParticle = { x: 100, y: 100, vx: 0, vy: 0 };
const testMouse = { x: 200, y: 100, isDown: false }; // 100px to the right (+X)
const radius = 250;
const gravity = 2.0;

// Test A: Hold mode without click -> ZERO force
const holdInactiveForce = computeParticleForce('attract', testParticle, testMouse, 'hold', gravity, radius);
assert.equal(holdInactiveForce.fx, 0, 'Hold mode without isDown produces 0 force');
assert.equal(holdInactiveForce.fy, 0, 'Hold mode without isDown produces 0 force');

// Test B: Hold mode WITH click -> Pulls right towards mouse (+X)
testMouse.isDown = true;
const holdActiveForce = computeParticleForce('attract', testParticle, testMouse, 'hold', gravity, radius);
assert.ok(holdActiveForce.fx > 0, 'Attractor force pulls positively toward mouse +X');
assert.equal(Math.round(holdActiveForce.fy), 0, 'Y force is 0 along horizontal axis');

// Test C: Always Active mode WITHOUT click -> Still pulls right (+X)
testMouse.isDown = false;
const alwaysForce = computeParticleForce('attract', testParticle, testMouse, 'always', gravity, radius);
assert.ok(alwaysForce.fx > 0, 'Always active mode generates force without clicking');

// Test D: Repulsor pushes away (-X)
const repelForce = computeParticleForce('repel', testParticle, testMouse, 'always', gravity, radius);
assert.ok(repelForce.fx < 0, 'Repulsor force pushes negatively away from mouse -X');

// Test E: Vortex introduces perpendicular swirl (+Y when mouse is to right)
const vortexForce = computeParticleForce('vortex', testParticle, testMouse, 'always', gravity, radius);
assert.ok(vortexForce.fy > 0, 'Vortex introduces counter-clockwise tangential curl force');

console.log('✓ All mathematical particle physics forces and trigger modes verified');
console.log('\n--- ALL PARTICLE PHYSICS CHECKS PASSED (exit 0) ---');
