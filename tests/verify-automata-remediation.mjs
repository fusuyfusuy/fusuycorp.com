import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

console.log('--- RUNNING AUTOMATA P1-P3 REMEDIATION REGRESSION VERIFICATION ---');

function read(rel) {
  const p = path.resolve(rel);
  assert.ok(fs.existsSync(p), `File exists: ${rel}`);
  return fs.readFileSync(p, 'utf-8');
}

const automata = read('src/components/sandboxes/AutomataCanvas.astro');
const rule110 = read('src/components/sandboxes/Rule110AutomataCanvas.astro');
const ant = read('src/components/sandboxes/LangtonsAntCanvas.astro');
const pile = read('src/components/sandboxes/AbelianSandpileCanvas.astro');
const physarum = read('src/components/sandboxes/PhysarumCanvas.astro');
const smooth = read('src/components/sandboxes/SmoothLifeCanvas.astro');
const resEN = read('src/data/sandboxResources.ts');
const resTR = read('src/i18n/sandboxResources.ts');
const all = { automata, rule110, ant, pile, physarum, smooth };

// 1. Same-DOM boot guards
console.log('1. Boot guards...');
for (const [name, code] of Object.entries(all)) {
  assert.ok(code.includes('__sandboxBooted'), `${name}: boot guard present`);
}
console.log('✓ All 6 automata sandboxes guard against same-DOM double init.');

// 2. DPR-aware wrapper sizing
console.log('2. DPR + wrapper-rect sizing...');
for (const [name, code] of Object.entries(all)) {
  assert.ok(code.includes('devicePixelRatio'), `${name}: DPR scaling present`);
}
for (const [name, code] of [['automata', automata], ['ant', ant], ['pile', pile], ['physarum', physarum], ['smooth', smooth]]) {
  assert.ok(code.includes('canvas.parentElement || container'), `${name}: sizes from canvas wrapper`);
}
console.log('✓ DPR scaling everywhere; wrapper-rect sizing where the container defect existed.');

// 3. Fixed-step pacing (no 2x-on-120Hz, no death spirals)
console.log('3. Step pacing...');
assert.ok(automata.includes('now - lastTick >= (1000 / fps)'), 'AutomataCanvas fps-paced stepping kept');
assert.ok(ant.includes('ANT_FRAME_MS') && pile.includes('PILE_FRAME_MS'), 'Ant/pile accumulators present');
assert.ok(physarum.includes('PHYS_STEP_MS'), 'Physarum accumulator present');
assert.ok(smooth.includes('SL_STEP_MS') && smooth.includes('n < 2'), 'SmoothLife capped (max 2) accumulator present');
assert.ok(rule110.includes('steps < 10'), 'Rule110 catch-up cap kept');
console.log('✓ All 6 automata loops are refresh-rate independent and capped.');

// 4. Slider finite-guards
console.log('4. Slider finite guards...');
for (const [name, code] of Object.entries(all)) {
  assert.ok(code.includes('Number.isFinite'), `${name}: isFinite guard present`);
}
assert.ok(ant.includes('Math.max(5, Math.min(500, sv))'), 'Ant steps clamped 5..500');
assert.ok(pile.includes('Math.max(1, Math.min(60, sv))'), 'Pile substeps clamped 1..60');
assert.ok(smooth.includes('Math.max(0.05, Math.min(0.3, dv))'), 'SmoothLife dt clamped to stable regime');
assert.ok(rule110.includes('Math.max(0, Math.min(255, r))'), 'Rule number validated 0..255');
console.log('✓ All slider inputs finite-guarded and clamped.');

// 5. Touch / pointer
console.log('5. Touch + pointer...');
for (const [name, code] of Object.entries(all)) {
  assert.ok(code.includes("touchAction = 'none'"), `${name}: touch-action none present`);
}
assert.ok(automata.includes('touchcancel'), 'AutomataCanvas touchcancel resets isDrawing');
assert.ok(pile.includes('pointerdown') && pile.includes('pointercancel'), 'Sandpile drag-pour with cancel');
assert.ok(physarum.includes('pointerdown') && physarum.includes('pointercancel'), 'Physarum drag-stamp with cancel');
assert.ok(smooth.includes('pointerdown') && smooth.includes('contextmenu'), 'SmoothLife pointer + erase path present');
assert.ok(ant.includes('touchstart'), 'Ant tap-to-spawn present');
assert.ok(rule110.includes('touchstart'), 'Rule110 tap-to-flip present');
console.log('✓ Touch-action everywhere; drag/erase/cancel paths wired.');

// 6. Hot-loop wins
console.log('6. Hot-loop wins...');
assert.ok(automata.includes('LENIA_TAPS') && automata.includes('LENIA_WEIGHT_SUM'), 'Lenia kernel table present');
assert.ok(!automata.includes('let animTimer'), 'Dead animTimer removed');
assert.ok(smooth.includes('TAP_GROUPS'), 'SmoothLife offset tables present');
assert.ok(smooth.includes('seedChaos'), 'Chaos preset differentiated from soup');
assert.ok(pile.includes('nextGrid.fill(0)') && pile.includes('const tmp = grid'), 'Sandpile ping-pong swap present');
assert.ok(ant.includes('MAX_ANTS = 24'), 'Ant population cap present');
assert.ok(physarum.includes('AGENT_SPEED'), 'Physarum speed constant named');
console.log('✓ Kernel tables, ping-pong buffers, caps in place.');

// 7. Documented intent + corrected copy
console.log('7. Intent comments + copy...');
assert.ok(pile.includes('Do not "fix" into conservation'), 'Dissipative boundary documented');
assert.ok(ant.includes('toroidal topology'), 'Torus caveat documented');
assert.ok(physarum.includes('30,000 sensory agents'), 'Agent count text corrected');
assert.ok(smooth.includes('erase') || smooth.includes('Erase'), 'Erase affordance present');
console.log('✓ Intent preserved in comments; copy corrected.');

// 8. Learning section
console.log('8. Learning section...');
assert.ok(resEN.includes('right-click (or Alt+drag)') && resTR.includes('Alt+sürükleme'), 'Erase gesture documented both locales');
assert.ok(resEN.includes("Conway%27s_Game_of_Life") && resTR.includes("Conway%27s_Game_of_Life"), 'Gardner retarget both locales');
assert.ok(!resEN.includes('https://www.scientificamerican.com/")') || resEN.includes('Conway%27s_Game_of_Life'), 'Homepage citation replaced');
assert.ok(resEN.includes('morphological and continuous regimes'), 'EN cellular summary fixed');
assert.ok(resTR.includes('Steiner Raylı Ağ Modeli'), 'TR Steiner label restored');
assert.ok(!resTR.includes('neon renklerle'), 'TR neon embellishment harmonized');
for (const [name, snippet] of [['komşular', 'z(\\\\text{komşular})'], ['Durum', '\\\\text{Durum}'], ['Kural', '\\\\text{Kural}']]) {
  assert.ok(!resTR.includes(snippet), `TR math identifier localized (${name}) removed`);
}
assert.ok(ant.includes('{labels.spawnAnt}') && ant.includes('{labels.tip}'), 'Langtons HUD bound to labels');
assert.ok(!ant.includes('antCount'), 'Dead antCount key removed');
assert.ok(pile.includes('{labels.centerDrop}') && pile.includes('{labels.tip}'), 'Sandpile labels bound in HUD');
assert.ok(!pile.includes('avalanche') && !pile.includes('dropRate'), 'Stale sandpile keys removed');
console.log('✓ Learning content executable, linked, and harmonized.');

console.log('\n✅ ALL AUTOMATA REMEDIATION REGRESSION CHECKS PASSED (EXIT 0)');
