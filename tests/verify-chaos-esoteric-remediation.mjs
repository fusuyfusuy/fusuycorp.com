import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

console.log('--- VERIFYING CHAOS & ESOTERIC P1 REMEDIATION REGRESSION GATE ---');

const dir = 'src/components/sandboxes';
const read = (f) => fs.readFileSync(path.join(dir, f), 'utf-8');

const chaos = [
  'BifurcationChaosCanvas.astro',
  'StrangeAttractorsCanvas.astro',
  'BarnsleyFernCanvas.astro',
  'LSystemFloraCanvas.astro',
  'ReactionDiffusionCanvas.astro',
  'DelaunayVoronoiCanvas.astro',
];
const esoteric = [
  'BefungeVmCanvas.astro',
  'PoincareHyperbolicCanvas.astro',
  'QuantumWalkCanvas.astro',
  'AsciiCamRaycaster.astro',
  'SdfRaymarcherCanvas.astro',
  'VictoryProoferCanvas.astro',
  'ChladniPlatesCanvas.astro',
];

// 1. Universal: boot guard in every file
console.log('1. Boot guards...');
for (const f of [...chaos, ...esoteric]) {
  assert.ok(read(f).includes('__sandboxBooted'), `${f} has __sandboxBooted guard`);
}
console.log('✓ All 13 sandboxes boot-guarded.');

// 2. Universal: DPR-aware resize (SDF uses viewport path, capped 1.5)
console.log('2. DPR resize...');
for (const f of [...chaos, ...esoteric]) {
  const code = read(f);
  if (f === 'SdfRaymarcherCanvas.astro') {
    assert.ok(code.includes('Math.min(window.devicePixelRatio || 1, 1.5)'), 'SDF DPR capped at 1.5');
    assert.ok(code.includes('gl!.viewport') || code.includes('gl.viewport'), 'SDF syncs GL viewport');
  } else if (f === 'AsciiCamRaycaster.astro') {
    assert.ok(code.includes('hiddenCanvas.width !== cols'), 'AsciiCam resizes hidden canvas only on change (DPR N/A: low-res downscale path)');
  } else {
    assert.ok(code.includes('setTransform'), `${f} applies DPR setTransform`);
  }
}
console.log('✓ DPR-aware resize everywhere (SDF viewport path capped 1.5).');

// 3. Universal: finite+clamp slider guards where sliders exist
console.log('3. Slider finite guards...');
for (const f of [...chaos, ...esoteric]) {
  const code = read(f);
  const parses = (code.match(/parseInt|parseFloat/g) || []).length;
  if (parses === 0) {
    assert.ok(f === 'VictoryProoferCanvas.astro', `${f} slider-free`);
    continue;
  }
  assert.ok(code.includes('Number.isFinite'), `${f} finite-guards its ${parses} slider parse(s)`);
}
console.log('✓ Every slider parse finite-guarded (Victory slider-free).');

// 4. Universal: zero-size loop never dies (raf scheduled at loop top OR in guard branch)
console.log('4. Zero-size reschedule...');
const loopFn = { 'AsciiCamRaycaster.astro': 'processFrame', 'VictoryProoferCanvas.astro': 'render' };
for (const f of [...chaos, ...esoteric]) {
  const code = read(f);
  const fn = loopFn[f] || 'render';
  const body = code.slice(code.indexOf(`function ${fn}`));
  const schedIdx = body.indexOf('requestAnimationFrame');
  assert.ok(schedIdx >= 0, `${f} schedules raf in ${fn}`);
  const guardIdx = body.search(/if \(!w \|\| !h\)|if \(!cols \|\| !rows\)|if \(!canvas\.width/);
  if (guardIdx >= 0) {
    const guardBranch = body.slice(guardIdx, guardIdx + 120);
    assert.ok(schedIdx < guardIdx || guardBranch.includes('requestAnimationFrame'), `${f} loop survives zero-size`);
  }
}
console.log('✓ Zero-size frames never kill the loop in all 13.');

// 5. Chaos P1 markers
console.log('5. Chaos P1 defects...');
const bifur = read('BifurcationChaosCanvas.astro');
assert.ok(bifur.includes('diagramDirty'), 'Bifurcation render-on-demand dirty flag');
assert.ok(bifur.includes('Math.min(4.0, newRMax)'), 'Bifurcation r-zoom clamped');
const attr = read('StrangeAttractorsCanvas.astro');
assert.ok(attr.includes('new Float32Array(MAX_PARTICLES * 4)') || attr.includes('Float32Array(MAX_PARTICLES'), 'Attractors SoA store');
assert.ok(attr.includes('-550') || attr.includes('NEAR') || attr.includes('z2 <') || attr.includes('z2 <='), 'Attractors near-plane clip');
const barns = read('BarnsleyFernCanvas.astro');
assert.ok(barns.includes('putImageData'), 'Barnsley ImageData blit');
assert.ok(barns.includes('250000') || barns.includes('SATURATION'), 'Barnsley saturation cap');
const lsys = read('LSystemFloraCanvas.astro');
assert.ok(lsys.includes('stackX') && lsys.includes('STACK_CAP'), 'LSystem preallocated turtle stack');
assert.ok(lsys.includes('500000') || lsys.includes('MAX_SENTENCE'), 'LSystem sentence cap');
const rd = read('ReactionDiffusionCanvas.astro');
assert.ok(!rd.includes('u.set(nextU)') && rd.includes('swapU'), 'ReactionDiffusion pointer-swap (no bulk copy)');
const del = read('DelaunayVoronoiCanvas.astro');
assert.ok(del.includes('new Set'), 'Delaunay batched edge set');
console.log('✓ Chaos P1 defects remediated.');

// 6. Esoteric P1 markers
console.log('6. Esoteric P1 defects...');
const bef = read('BefungeVmCanvas.astro');
assert.ok(bef.includes("case '&'") && bef.includes("case '~'"), 'Befunge &/~ opcodes');
assert.ok(bef.includes('stdout.length > 2000') || bef.includes('slice(-2000)'), 'Befunge stdout cap');
assert.ok(bef.includes('lastTick'), 'Befunge audio throttle');
const poin = read('PoincareHyperbolicCanvas.astro');
assert.ok(poin.includes('Math.sin(Math.PI / pVal)') || poin.includes('Math.sin(Math.PI / p)'), 'Poincare sinPiP uses p');
assert.ok(poin.includes('poincare-hyperbolic-notice'), 'Poincare non-hyperbolic notice');
const qw = read('QuantumWalkCanvas.astro');
assert.ok(qw.includes('normEl.textContent = total.toFixed(4)') || qw.includes("toFixed(4)"), 'Quantum norm wired to HUD');
assert.ok(qw.includes('Float32Array(SITES * 4)'), 'Quantum ping-pong F32 buffers');
const sdf = read('SdfRaymarcherCanvas.astro');
assert.ok(sdf.includes('COMPILE_STATUS') && sdf.includes('LINK_STATUS'), 'SDF shader compile/link checks');
assert.ok(sdf.includes('deleteShader') && sdf.includes('deleteProgram'), 'SDF GPU disposal');
const ascii = read('AsciiCamRaycaster.astro');
assert.ok(ascii.includes('.catch('), 'AsciiCam clipboard rejection handled');
assert.ok(!ascii.includes('alert('), 'AsciiCam no blocking alert');
const vic = read('VictoryProoferCanvas.astro');
assert.ok(!vic.includes('alert(') && !vic.includes('prompt('), 'Victory no blocking dialogs');
console.log('✓ Esoteric P1 defects remediated.');

console.log('\n✅ ALL CHAOS & ESOTERIC REMEDIATION REGRESSION CHECKS PASSED (EXIT 0)');
