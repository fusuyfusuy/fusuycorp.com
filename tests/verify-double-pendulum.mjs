import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

console.log('--- RUNNING DOUBLE PENDULUM CHAOS DYNAMICS VERIFICATION ---');

// 1. Component & Markup Verification
console.log('1. Verifying DoublePendulumCanvas.astro markup & lifecycle integrity...');
const componentPath = path.resolve('src/components/sandboxes/DoublePendulumCanvas.astro');
const componentCode = fs.readFileSync(componentPath, 'utf-8');

assert.ok(componentCode.includes('id="double-pendulum-sandbox-container"'), 'Container ID exists');
assert.ok(componentCode.includes('id="pendulum-canvas"'), 'Main canvas exists');
assert.ok(componentCode.includes('id="phase-portrait-canvas"'), 'Phase space Poincaré canvas exists');
assert.ok(componentCode.includes('id="basin-canvas"'), 'Fractal basin explorer canvas exists');
assert.ok(componentCode.includes('id="pendulum-hud"'), 'Brutalist HUD exists');
assert.ok(componentCode.includes('id="pendulum-fps"'), 'FPS counter element exists');

// Header sound button & Bottom helper bar
assert.ok(componentCode.includes('id="sound-toggle-btn"'), 'Sound toggle button exists');
assert.ok(componentCode.includes('labels.tip'), 'Bottom tip helper text rendered');

// 4 Focused Plus Regimes
assert.ok(componentCode.includes('id="btn-regime-lyapunov"'), 'Lyapunov 100-swarm regime button exists');
assert.ok(componentCode.includes('id="btn-regime-phase"'), 'Phase portrait regime button exists');
assert.ok(componentCode.includes('id="btn-regime-basin"'), 'Fractal basin regime button exists');
assert.ok(componentCode.includes('id="btn-regime-audio"'), 'Harmonic audio sonification regime button exists');
assert.ok(!componentCode.includes('id="btn-regime-demolition"'), 'Wrecking ball demolition regime button cleanly removed');

// Controls & Sliders
assert.ok(componentCode.includes('id="btn-toggle-pause"'), 'Play/Pause toggle button exists');
assert.ok(componentCode.includes('let isPaused = false;'), 'isPaused state variable declared');
assert.ok(componentCode.includes('id="grav-slider"'), 'Gravity slider exists');
assert.ok(componentCode.includes('id="speed-slider"'), 'Speed slider exists');
assert.ok(componentCode.includes('let simSpeed = 1.0;'), 'simSpeed variable declared');
assert.ok(componentCode.includes('id="damping-slider"'), 'Damping slider exists');
assert.ok(componentCode.includes('id="trail-slider"'), 'Trail persistence slider exists');
assert.ok(componentCode.includes('min="1"') && componentCode.includes('max="100"'), 'Trail slider mapped 1 (short) to 100 (long)');
assert.ok(componentCode.includes('data-palette="cyber"'), 'Cyber color palette exists');

// Pointer Dragging, Keyboard Shortcuts & Lifecycle
assert.ok(componentCode.includes("canvas.addEventListener('pointerdown', onPointerDown)"), 'Pointerdown dragging listener attached');
assert.ok(componentCode.includes("canvas.addEventListener('pointermove', onPointerMove)"), 'Pointermove dragging listener attached');
assert.ok(componentCode.includes("canvas.addEventListener('pointerup', onPointerUp)"), 'Pointerup dragging listener attached');
assert.ok(componentCode.includes("e.key === 'Tab'"), 'Tab keyboard shortcut listener attached');
assert.ok(componentCode.includes("e.code === 'Space' || e.key === ' '"), 'Spacebar shortcut for play/pause toggle attached');
assert.ok(componentCode.includes("window.removeEventListener('keydown', onKeyDown)"), 'Keydown listener teardown verified');
assert.ok(componentCode.includes("document.addEventListener('astro:before-swap'"), 'astro:before-swap teardown listener registered');
assert.ok(componentCode.includes('cancelAnimationFrame(rafId)'), 'Animation frame cleanup verified');

console.log('✓ Component template, HUD, 4 pure chaos regimes, and lifecycle verified.');

// 2. Plus Mode Registry Verification
console.log('2. Verifying sandboxPlusModes.ts registry configuration...');
const plusModesPath = path.resolve('src/data/sandboxPlusModes.ts');
const plusModesCode = fs.readFileSync(plusModesPath, 'utf-8');

assert.ok(plusModesCode.includes("'double-pendulum':"), 'double-pendulum key registered in SANDBOX_PLUS_MODES');
assert.ok(plusModesCode.includes('hasPlus: true'), 'hasPlus flag enabled');
assert.ok(plusModesCode.includes('100-Sarkaç Lyapunov Şeridi'), 'TR feature 100-swarm registered');
assert.ok(plusModesCode.includes('100-Pendulum Lyapunov Ribbon'), 'EN feature 100-swarm registered');
assert.ok(plusModesCode.includes('Harmonic Chaos Sonification'), 'Harmonic audio feature registered in Plus Mode');
assert.ok(!plusModesCode.includes('Wrecking Ball'), 'Wrecking ball removed from Plus Mode registry');

console.log('✓ Plus Mode configuration and dual-language metadata verified.');

// 3. Mathematical RK4 Numerical Integration & Energy Conservation Proof
console.log('3. Verifying 4th-Order Runge-Kutta (RK4) integration precision and energy conservation...');

function derivatives(state, r1, r2, m1, m2, grav) {
  const [t1, w1, t2, w2] = state;
  const delta = t1 - t2;
  const mu = 1 + m1 / m2;
  const cosD = Math.cos(delta);
  const sinD = Math.sin(delta);
  const denom1 = r1 * (mu - cosD * cosD);
  const denom2 = r2 * (mu - cosD * cosD);

  const num1 = grav * (Math.sin(t2) * cosD - mu * Math.sin(t1)) - (r2 * w2 * w2 + r1 * w1 * w1 * cosD) * sinD;
  const num2 = grav * mu * (Math.sin(t1) * cosD - Math.sin(t2)) + (mu * r1 * w1 * w1 + r2 * w2 * w2 * cosD) * sinD;

  const a1_acc = denom1 !== 0 ? num1 / denom1 : 0;
  const a2_acc = denom2 !== 0 ? num2 / denom2 : 0;

  return [w1, a1_acc, w2, a2_acc];
}

function rk4Step(state, dt, r1, r2, m1, m2, grav) {
  const k1 = derivatives(state, r1, r2, m1, m2, grav);
  const y1 = [
    state[0] + 0.5 * dt * k1[0],
    state[1] + 0.5 * dt * k1[1],
    state[2] + 0.5 * dt * k1[2],
    state[3] + 0.5 * dt * k1[3]
  ];
  const k2 = derivatives(y1, r1, r2, m1, m2, grav);
  const y2 = [
    state[0] + 0.5 * dt * k2[0],
    state[1] + 0.5 * dt * k2[1],
    state[2] + 0.5 * dt * k2[2],
    state[3] + 0.5 * dt * k2[3]
  ];
  const k3 = derivatives(y2, r1, r2, m1, m2, grav);
  const y3 = [
    state[0] + dt * k3[0],
    state[1] + dt * k3[1],
    state[2] + dt * k3[2],
    state[3] + dt * k3[3]
  ];
  const k4 = derivatives(y3, r1, r2, m1, m2, grav);

  return [
    state[0] + (dt / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]),
    state[1] + (dt / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]),
    state[2] + (dt / 6) * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]),
    state[3] + (dt / 6) * (k1[3] + 2 * k2[3] + 2 * k3[3] + k4[3])
  ];
}

function computeEnergy(state, r1, r2, m1, m2, grav) {
  const [t1, w1, t2, w2] = state;
  const delta = t1 - t2;
  const T = 0.5 * (m1 + m2) * r1 * r1 * w1 * w1 +
            0.5 * m2 * r2 * r2 * w2 * w2 +
            m2 * r1 * r2 * w1 * w2 * Math.cos(delta);
  const V = -(m1 + m2) * grav * r1 * Math.cos(t1) -
            m2 * grav * r2 * Math.cos(t2);
  return T + V;
}

// Test conservative energy preservation over 500 steps
const r1 = 1.0, r2 = 1.0, m1 = 1.0, m2 = 1.0, grav = 9.8;
let state = [Math.PI * 0.75, 0, Math.PI * 0.5, 0];
const initialE = computeEnergy(state, r1, r2, m1, m2, grav);
const dt = 0.005;

for (let step = 0; step < 500; step++) {
  state = rk4Step(state, dt, r1, r2, m1, m2, grav);
}
const finalE = computeEnergy(state, r1, r2, m1, m2, grav);
const drift = Math.abs((finalE - initialE) / initialE);

console.log(`Initial Energy: ${initialE.toFixed(4)} J, Final Energy: ${finalE.toFixed(4)} J, Drift: ${(drift * 100).toFixed(4)}%`);
assert.ok(drift < 0.0005, 'RK4 energy drift over 500 steps is less than 0.05% in conservative regime');
console.log('✓ High-precision RK4 energy conservation verified.');

// 3b. Shipped-Code Contract: extract computeDeriv from the component and integrate IT
console.log('3b. Verifying SHIPPED computeDeriv (extracted from DoublePendulumCanvas.astro)...');
const r1m = componentCode.match(/^\s*r1 = ([\d.]+);/m);
const r2m = componentCode.match(/^\s*r2 = ([\d.]+);/m);
const m1m = componentCode.match(/^\s*m1 = ([\d.]+);/m);
const m2m = componentCode.match(/^\s*m2 = ([\d.]+);/m);
assert.ok(r1m && r2m && m1m && m2m, 'Shipped pendulum constants r1/r2/m1/m2 parse from component');
const P = { r1: +r1m[1], r2: +r2m[1], m1: +m1m[1], m2: +m2m[1] };
assert.ok(P.r1 === 145 && P.r2 === 135 && P.m1 === 18 && P.m2 === 18, `Shipped constants are r1=145/r2=135/m1=m2=18 (got ${JSON.stringify(P)})`);

const derivBody = componentCode.match(/computeDeriv\(t1: number, w1: number, t2: number, w2: number, grav: number, out: Float64Array\) \{([\s\S]*?)\n      \}/);
assert.ok(derivBody, 'Shipped computeDeriv method body extracts from component');
const shippedSrc = derivBody[1].replace(/this\./g, 'P.');
const shippedDeriv = new Function('t1', 'w1', 't2', 'w2', 'grav', 'out', 'P', shippedSrc);

// Agreement: shipped derivative matches reference equations at shipped constants
{
  const out = [0, 0, 0, 0];
  shippedDeriv(Math.PI * 0.7, 0.5, Math.PI * 0.4, -0.3, 9.8, out, P);
  const ref = derivatives([Math.PI * 0.7, 0.5, Math.PI * 0.4, -0.3], P.r1, P.r2, P.m1, P.m2, 9.8);
  for (let k = 0; k < 4; k++) {
    assert.ok(Math.abs(out[k] - ref[k]) < 1e-9, `Shipped computeDeriv[${k}] agrees with reference (${out[k]} vs ${ref[k]})`);
  }
}
// Energy conservation using ONLY the shipped derivative
function shippedRk4(s, dt, grav) {
  const k = [[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]];
  const o = [0,0,0,0];
  shippedDeriv(s[0], s[1], s[2], s[3], grav, o, P); k[0] = [...o];
  shippedDeriv(s[0]+0.5*dt*k[0][0], s[1]+0.5*dt*k[0][1], s[2]+0.5*dt*k[0][2], s[3]+0.5*dt*k[0][3], grav, o, P); k[1] = [...o];
  shippedDeriv(s[0]+0.5*dt*k[1][0], s[1]+0.5*dt*k[1][1], s[2]+0.5*dt*k[1][2], s[3]+0.5*dt*k[1][3], grav, o, P); k[2] = [...o];
  shippedDeriv(s[0]+dt*k[2][0], s[1]+dt*k[2][1], s[2]+dt*k[2][2], s[3]+dt*k[2][3], grav, o, P); k[3] = [...o];
  return [0,1,2,3].map(i => s[i] + (dt/6)*(k[0][i] + 2*k[1][i] + 2*k[2][i] + k[3][i]));
}
{
  let ss = [Math.PI * 0.75, 0, Math.PI * 0.5, 0];
  const e0 = computeEnergy(ss, P.r1, P.r2, P.m1, P.m2, 9.8);
  for (let i = 0; i < 500; i++) ss = shippedRk4(ss, 0.005, 9.8);
  const e1 = computeEnergy(ss, P.r1, P.r2, P.m1, P.m2, 9.8);
  const d = Math.abs((e1 - e0) / e0);
  console.log(`Shipped-integrator drift over 500 steps: ${(d * 100).toFixed(4)}%`);
  assert.ok(d < 0.0005, 'Shipped computeDeriv conserves energy (<0.05% drift)');
}
// Basin-map regression guard: flip-time map must reuse the live-system integrator
assert.ok(componentCode.includes('basinProbe.computeDeriv'), 'Basin map reuses shipped computeDeriv (shared live-system config)');
assert.ok(!componentCode.includes('140 * (mu - cosD'), 'Stale basin constants r=140/130 removed');
console.log('✓ Shipped computeDeriv contract + basin shared-config verified.');

// 4. Butterfly Effect / Positive Lyapunov Separation Test
console.log('4. Verifying positive Lyapunov divergence between coupled micro-perturbed states...');
let s1 = [Math.PI * 0.85, 0, Math.PI * 0.85, 0];
const epsilon0 = 0.00001; // 10^-5 rad initial difference
let s2 = [Math.PI * 0.85 + epsilon0, 0, Math.PI * 0.85 + epsilon0, 0];
const dtSim = 0.01;

for (let step = 0; step < 1500; step++) {
  s1 = rk4Step(s1, dtSim, r1, r2, m1, m2, grav);
  s2 = rk4Step(s2, dtSim, r1, r2, m1, m2, grav);
}

const deltaFinal = Math.hypot(s1[0] - s2[0], s1[2] - s2[2]);
console.log(`Initial delta: ${epsilon0} rad -> Final phase delta: ${deltaFinal.toFixed(4)} rad`);
assert.ok(deltaFinal > 0.05, 'Micro-perturbed pendulums diverged exponentially confirming deterministic chaos');
console.log('✓ Deterministic chaos & butterfly divergence verified.');

console.log('\n✅ ALL DOUBLE PENDULUM CHAOS VERIFICATIONS PASSED SUCCESSFULLY (EXIT 0)');
