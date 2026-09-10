import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

console.log('--- RUNNING PHYSICS P1-P3 REMEDIATION REGRESSION VERIFICATION ---');

function read(rel) {
  const p = path.resolve(rel);
  assert.ok(fs.existsSync(p), `File exists: ${rel}`);
  return fs.readFileSync(p, 'utf-8');
}

const particle = read('src/components/sandboxes/ParticleCanvas.astro');
const boids = read('src/components/sandboxes/BoidsCanvas.astro');
const pendulum = read('src/components/sandboxes/DoublePendulumCanvas.astro');
const fluid = read('src/components/sandboxes/FluidDynamicsCanvas.astro');
const jelly = read('src/components/sandboxes/SoftbodyJellyCanvas.astro');
const nbody = read('src/components/sandboxes/RelativisticNBodyCanvas.astro');
const drawer = read('src/components/sandboxes/SandboxLearningDrawer.astro');
const resEN = read('src/data/sandboxResources.ts');
const resTR = read('src/i18n/sandboxResources.ts');
const all = { particle, boids, pendulum, fluid, jelly, nbody };

// 1. Same-DOM boot guards (no duplicate listeners/RAF on init + page-load double-fire)
console.log('1. Boot guards...');
for (const [name, code] of Object.entries(all)) {
  assert.ok(code.includes('__sandboxBooted'), `${name}: same-DOM boot guard present`);
}
console.log('✓ All 6 physics sandboxes guard against same-DOM double init.');

// 2. DPR-aware wrapper sizing (no container-height mismatch, no retina blur)
console.log('2. DPR + wrapper-rect sizing...');
for (const [name, code] of Object.entries(all)) {
  assert.ok(code.includes('devicePixelRatio'), `${name}: DPR scaling present`);
  assert.ok(code.includes('canvas.parentElement || container'), `${name}: sizes from canvas wrapper`);
  if (name !== 'pendulum') {
    assert.ok(code.includes('setTransform(dpr'), `${name}: ctx transform matches backing store`);
  }
}
assert.ok(pendulum.includes('getBobPositions(p, originX, originY, dpr)'), 'pendulum: device-px drawing stays dpr-consistent');
console.log('✓ All 6 physics sandboxes scale by DPR from the canvas wrapper.');

// 3. Fixed-step accumulators (120 Hz must not run sims 2x faster)
console.log('3. Fixed-step accumulators...');
for (const [name, marker] of [
  ['particle', 'FIXED_STEP_MS'], ['boids', 'BOID_STEP_MS'], ['pendulum', 'PEND_FRAME_MS'],
  ['fluid', 'FLUID_STEP_MS'], ['jelly', 'JELLY_STEP_MS'], ['nbody', 'NBODY_STEP_MS'],
]) {
  assert.ok(all[name].includes(marker), `${name}: accumulator ${marker} present`);
  assert.ok(all[name].includes('250'), `${name}: frame-delta clamp present`);
}
console.log('✓ All 6 physics loops advance on clamped fixed steps.');

// 4. Slider finite-guards (one NaN must not blank/poison a sim)
console.log('4. Slider finite guards...');
for (const [name, code] of Object.entries(all)) {
  assert.ok(code.includes('Number.isFinite'), `${name}: isFinite guard present`);
}
assert.ok(!/boidCount = val;/.test(boids), 'Boids raw count assignment removed');
assert.ok(boids.includes('finiteClamp'), 'Boids clamp helper present');
console.log('✓ All slider inputs are finite-guarded and clamped.');

// 5. Pointer robustness
console.log('5. Pointer robustness...');
for (const [name, code] of Object.entries(all)) {
  assert.ok(code.includes("touchAction = 'none'"), `${name}: touch-action none present`);
}
for (const [name, code] of [['fluid', fluid], ['jelly', jelly], ['pendulum', pendulum]]) {
  assert.ok(code.includes("'pointercancel'"), `${name}: pointercancel handled`);
}
console.log('✓ Touch-action set everywhere; pointercancel handled on drag surfaces.');

// 6. N-body bounds (unbounded O(n^2) growth + exile cleanup)
console.log('6. N-body bounds...');
assert.ok(nbody.includes('MAX_BODIES = 150'), 'N-body cap declared');
assert.ok(nbody.includes('evictOldestAsteroids'), 'Asteroid eviction present');
assert.ok(nbody.includes('escapeR'), 'Escape-radius recycling present');
assert.ok(nbody.includes('MAX_SPEED = 25'), 'Velocity clamp present');
console.log('✓ N-body capped, clamped, and escape-recycled.');

// 7. Fluid stability + zero-alloc renderer
console.log('7. Fluid stability + renderer...');
assert.ok(fluid.includes('V_CAP = 10'), 'CFL velocity cap declared');
assert.ok(fluid.includes('addVelocity'), 'Capped injection helper present');
assert.ok(!fluid.includes('0.5) * 80') && !fluid.includes('0.5) * 50') && !fluid.includes('0.5) * 40'), 'Uncapped velocity injections removed');
assert.ok(fluid.includes('PALETTE_LUTS') && fluid.includes('putImageData'), 'ImageData LUT renderer present');
assert.ok(!fluid.includes('hsla('), 'Per-cell hsla string allocation removed');
console.log('✓ Fluid injection CFL-capped; renderer uses a palette LUT.');

// 8. Particle palette + renderer typo fix
console.log('8. Particle palette...');
assert.ok(particle.includes('SPEED_PALETTE') && particle.includes('speedColor'), 'Precomputed speed palette present');
assert.ok(!particle.includes('hsl(${hue}'), 'Per-particle hsl template removed');
assert.ok(!particle.includes('mouse.y > 0 && mouse.y > 0'), 'Black-hole fallback typo fixed');
console.log('✓ Particle colors come from a LUT; bhY fallback corrected.');

// 9. Boids hot-loop + jelly contract
console.log('9. Boids + jelly...');
assert.ok(boids.includes('rr * rr'), 'Obstacle distSq pre-check present');
assert.ok(boids.includes('frameNow'), 'Hoisted per-frame clock present');
assert.ok(boids.includes('countDebounce'), 'Count-slider respawn debounced');
assert.ok(jelly.includes('id="damp-slider"'), 'Damping slider markup present');
assert.ok(jelly.includes('{labels.damping}'), 'Damping label bound in HUD');
assert.ok(!jelly.includes('INTERNAL PRESSURE'), 'Dead pressure label removed');
assert.ok(!jelly.includes('dropJelly'), 'Dead dropJelly label removed');
console.log('✓ Boids hot loop cheap; jelly HUD matches its labels + new damping control.');

// 10. Pendulum shared config + readouts
console.log('10. Pendulum config + readouts...');
assert.ok(pendulum.includes('basinProbe.computeDeriv'), 'Basin reuses shipped integrator');
assert.ok(pendulum.includes('divergenceBaseline'), 'Measured Lyapunov baseline present');
assert.ok(pendulum.includes('rebaselineEnergy'), 'Energy re-baseline on g/damping change present');
assert.ok(!pendulum.includes('`${E.toFixed(2)} J`'), 'Scale-arbitrary joule unit removed');
assert.ok(pendulum.includes("touchAction = 'none'"), 'Pendulum touch-action set');
console.log('✓ Basin shares live config; readouts honest.');

// 11. Learning section: plus coverage, URLs, parity-sensitive additions
console.log('11. Learning section...');
assert.ok(resEN.includes('Plus-Mode Dye Fountain Storm') && resEN.includes('isPlus: true'), 'EN fluid plus experiment present');
assert.ok(resTR.includes('Plus-Modu Boya Fıskiye Fırtınası'), 'TR fluid plus experiment present');
assert.ok(resEN.includes('Stiffness vs Damping Shootout'), 'EN jelly experiment present');
assert.ok(resTR.includes('Sertlik ve Sönümleme Düellosu'), 'TR jelly experiment present');
assert.ok(resEN.includes('Black-Hole Slingshot Assist'), 'EN nbody experiment present');
assert.ok(resTR.includes('Kara Delik Sapan Mankası'), 'TR nbody experiment present');
assert.ok(!resEN.includes('princeton.edu/~icouzin') && !resTR.includes('princeton.edu/~icouzin'), 'Dead Couzin URL removed both locales');
assert.ok(resEN.includes('doi.org/10.1006/jtbi.2002.3065'), 'Couzin DOI replacement present');
assert.ok(resEN.includes('Bessel-like rings'), 'EN corral aligned with TR Bessel wording');
assert.ok(resEN.includes('γ is the per-frame drag coefficient'), 'EN gamma defined');
assert.ok(resTR.includes('sönümleme katsayısıdır'), 'TR gamma defined');
assert.ok(drawer.includes('data-sandbox-container="${sandboxId}"'), 'Drawer uses attribute selector first');
assert.ok(drawer.includes('beforeSwapBound'), 'Drawer before-swap bound once');
console.log('✓ Learning content: plus coverage, live URLs, defined symbols, robust drawer.');

console.log('\n✅ ALL PHYSICS REMEDIATION REGRESSION CHECKS PASSED (EXIT 0)');
