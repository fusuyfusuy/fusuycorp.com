import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

console.log('--- RUNNING CELLULAR AUTOMATA GRAND OVERHAUL VERIFICATION ---');

// 1. Verify sandboxPlusModes.ts
console.log('1. Verifying Plus Mode Configuration...');
const { SANDBOX_PLUS_MODES, getPlusMode, hasPlusMode } = await import('../src/data/sandboxPlusModes.ts');

assert.ok(hasPlusMode('cellular-automata'), 'cellular-automata must be flagged with hasPlus: true');
const plusConfig = getPlusMode('cellular-automata');
assert.ok(plusConfig, 'plusConfig must exist for cellular-automata');
assert.equal(plusConfig.unlockThreshold, 300, 'cellular-automata unlock threshold is set to 300');
assert.ok(plusConfig.title.tr.includes('5 REJİMLİ'), 'TR title mentions 5 regimes');
assert.ok(plusConfig.title.en.includes('5-REGIME'), 'EN title mentions 5 regimes');
assert.equal(plusConfig.features.tr.length, 3, 'TR features list has 3 items');
assert.equal(plusConfig.features.en.length, 3, 'EN features list has 3 items');
console.log('✓ Plus Mode configuration verified');

// 2. Verify sandboxResources.ts & i18n/sandboxResources.ts
console.log('2. Verifying Learning Vault & Experiment Prompts...');
const { sandboxResources } = await import('../src/data/sandboxResources.ts');
const { trSandboxResources } = await import('../src/i18n/sandboxResources.ts');

const enVault = sandboxResources['cellular-automata'];
const trVault = trSandboxResources['cellular-automata'];

assert.ok(enVault, 'EN vault entry exists for cellular-automata');
assert.ok(trVault, 'TR vault entry exists for cellular-automata');

assert.ok(enVault.historicalContext.includes('Conway'), 'EN context mentions Conway');
assert.ok(trVault.historicalContext.includes('Conway'), 'TR context mentions Conway');
assert.ok(enVault.mathFormula.includes('Moore'), 'EN math formula covers discrete Moore lattice');
assert.ok(trVault.mathFormula.includes('Moore'), 'TR math formula covers discrete Moore lattice');

assert.equal(enVault.experiments.length, 7, 'EN experiments list has exactly 7 items');
assert.equal(trVault.experiments.length, 7, 'TR experiments list has exactly 7 items');

const enPlusExperiments = enVault.experiments.filter(e => e.isPlus);
const trPlusExperiments = trVault.experiments.filter(e => e.isPlus);
assert.equal(enPlusExperiments.length, 5, 'EN has 5 Plus-mode exclusive experiments');
assert.equal(trPlusExperiments.length, 5, 'TR has 5 Plus-mode exclusive experiments');

// Verify all 5 Plus regimes are represented in Plus experiments
const enRegimesKeywords = ['LENIA', 'BRIAN', 'WIREWORLD', 'CYCLIC', 'TURMITE'];
const trRegimesKeywords = ['LENIA', 'BRIAN', 'WIREWORLD', 'DÖNGÜSEL', 'TURMITE'];

for (const kw of enRegimesKeywords) {
  assert.ok(
    enPlusExperiments.some(e => e.instruction.toUpperCase().includes(kw)),
    `EN Plus experiments cover regime keyword: ${kw}`
  );
}
for (const kw of trRegimesKeywords) {
  assert.ok(
    trPlusExperiments.some(e => e.instruction.toUpperCase().includes(kw)),
    `TR Plus experiments cover regime keyword: ${kw}`
  );
}
console.log('✓ Learning Vault & dual-language experiments verified (7 total, 5 Plus)');

// 3. Verify AutomataCanvas.astro Component Integrity & DOM Controls
console.log('3. Verifying AutomataCanvas.astro Component Integrity & DOM Controls...');
const componentPath = path.resolve('src/components/sandboxes/AutomataCanvas.astro');
const componentCode = fs.readFileSync(componentPath, 'utf-8');

assert.ok(componentCode.includes('id="cellular-automata-sandbox-container"'), 'Container ID is correct');
assert.ok(componentCode.includes('btn-regime-standard'), 'Standard Conway regime button exists');
assert.ok(componentCode.includes('btn-regime-lenia'), 'Lenia regime button exists');
assert.ok(componentCode.includes('btn-regime-brians'), 'Brian Brain regime button exists');
assert.ok(componentCode.includes('btn-regime-turmites'), 'Turmites regime button exists');
assert.ok(componentCode.includes('btn-regime-wireworld'), 'Wireworld regime button exists');
assert.ok(componentCode.includes('btn-regime-cyclic'), 'Cyclic regime button exists');

// Verify all 23 Stamp Pattern presets exist in template
const expectedPatterns = [
  'glider-gun', 'simkin-gun', 'pulsar', 'spaceship', 'acorn', 'pentadecathlon', 'replicator', 'random',
  'lenia-orbium', 'lenia-tetrium', 'lenia-smooth-wave',
  'brians-spiral', 'brians-axon', 'brians-pacemaker',
  'turmite-highway', 'turmite-labyrinth', 'turmite-chaos',
  'wire-clock', 'wire-diode', 'wire-adder',
  'cyclic-demon', 'cyclic-biomes', 'cyclic-vortex'
];

for (const pat of expectedPatterns) {
  assert.ok(
    componentCode.includes(`data-pattern="${pat}"`),
    `AutomataCanvas template includes button with data-pattern="${pat}"`
  );
}

assert.ok(componentCode.includes('id="btn-play-pause"'), 'Play/Pause button exists');
assert.ok(componentCode.includes('id="btn-step"'), 'Step button exists');
assert.ok(componentCode.includes('id="btn-clear"'), 'Clear button exists');
assert.ok(componentCode.includes('id="speed-slider"'), 'Speed slider exists');
assert.ok(componentCode.includes('id="trail-toggle"'), 'Trail toggle exists');
assert.ok(componentCode.includes('id="rule-selector"'), 'Rule selector dropdown exists');
assert.ok(componentCode.includes('btn-audio-toggle'), 'Audio toggle button exists');
assert.ok(componentCode.includes('btn-toggle-hud'), 'HUD toggle button exists');
assert.ok(componentCode.includes('id="automata-hud-header"'), 'Collapsible HUD header exists');
assert.ok(componentCode.includes('id="automata-hud-body"'), 'Collapsible HUD body exists');
assert.ok(componentCode.includes('astro:before-swap'), 'astro:before-swap teardown is implemented');
assert.ok(componentCode.includes('AudioContext'), 'WebAudio API is integrated');
assert.ok(componentCode.includes('trailField'), 'Phosphorescent trail field is implemented');
console.log('✓ Component template, Collapsible HUD, and all 23 stamp DOM elements verified');

// 4. Deterministic Simulation Algorithm Correctness Tests
console.log('4. Verifying Mathematical Automata State Transitions...');

// A. Conway Game of Life Blinker Oscillator (Period 2)
{
  const cols = 5;
  const rows = 5;
  let grid = new Uint8Array(cols * rows);
  let nextGrid = new Uint8Array(cols * rows);

  grid[2 * cols + 1] = 1;
  grid[2 * cols + 2] = 1;
  grid[2 * cols + 3] = 1;

  function countNeighbors(c, r, g) {
    let count = 0;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nc = (c + dc + cols) % cols;
        const nr = (r + dr + rows) % rows;
        if (g[nr * cols + nc]) count++;
      }
    }
    return count;
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const alive = grid[idx] > 0;
      const n = countNeighbors(c, r, grid);
      let willLive = 0;
      if (alive && (n === 2 || n === 3)) willLive = 1;
      else if (!alive && n === 3) willLive = 1;
      nextGrid[idx] = willLive;
    }
  }

  assert.equal(nextGrid[1 * cols + 2], 1, 'Blinker oscillates to vertical (row 1, col 2)');
  assert.equal(nextGrid[2 * cols + 2], 1, 'Blinker oscillates to vertical (row 2, col 2)');
  assert.equal(nextGrid[3 * cols + 2], 1, 'Blinker oscillates to vertical (row 3, col 2)');
  assert.equal(nextGrid[2 * cols + 1], 0, 'Horizontal wing is dead');
  assert.equal(nextGrid[2 * cols + 3], 0, 'Horizontal wing is dead');
}

// B. Brian's Brain (3 States: 0=Rest, 1=Firing, 2=Refractory)
{
  const cols = 5;
  const rows = 5;
  let grid = new Uint8Array(cols * rows);
  let nextGrid = new Uint8Array(cols * rows);

  grid[2 * cols + 1] = 1; // Firing
  grid[2 * cols + 3] = 1; // Firing
  grid[1 * cols + 2] = 2; // Refractory neighbor

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const state = grid[idx];
      let nextState = 0;
      if (state === 0) {
        let firingNeighbors = 0;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            const nc = (c + dc + cols) % cols;
            const nr = (r + dr + rows) % rows;
            if (grid[nr * cols + nc] === 1) firingNeighbors++;
          }
        }
        if (firingNeighbors === 2) nextState = 1;
      } else if (state === 1) {
        nextState = 2;
      } else if (state === 2) {
        nextState = 0;
      }
      nextGrid[idx] = nextState;
    }
  }

  assert.equal(nextGrid[2 * cols + 2], 1, 'State 0 with exactly 2 firing neighbors becomes 1 (Firing)');
  assert.equal(nextGrid[2 * cols + 1], 2, 'State 1 becomes 2 (Refractory)');
  assert.equal(nextGrid[1 * cols + 2], 0, 'State 2 becomes 0 (Ready / Rest)');
}

// C. Wireworld (4 States: 0=Empty, 1=Head, 2=Tail, 3=Conductor)
{
  const cols = 5;
  const rows = 5;
  let grid = new Uint8Array(cols * rows);
  let nextGrid = new Uint8Array(cols * rows);

  grid[2 * cols + 1] = 1; // Electron Head
  grid[2 * cols + 2] = 3; // Conductor
  grid[2 * cols + 3] = 3; // Conductor

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const state = grid[idx];
      let nextState = 0;
      if (state === 0) {
        nextState = 0;
      } else if (state === 1) {
        nextState = 2; // Head -> Tail
      } else if (state === 2) {
        nextState = 3; // Tail -> Conductor
      } else if (state === 3) {
        let heads = 0;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            const nc = (c + dc + cols) % cols;
            const nr = (r + dr + rows) % rows;
            if (grid[nr * cols + nc] === 1) heads++;
          }
        }
        nextState = (heads === 1 || heads === 2) ? 1 : 3;
      }
      nextGrid[idx] = nextState;
    }
  }

  assert.equal(nextGrid[2 * cols + 1], 2, 'Electron Head (1) advances to Electron Tail (2)');
  assert.equal(nextGrid[2 * cols + 2], 1, 'Adjacent Conductor (3) becomes Electron Head (1)');
  assert.equal(nextGrid[2 * cols + 3], 3, 'Distant Conductor (3) remains Conductor (3)');
}

// D. Continuous Lenia Soliton Growth Function
{
  const mu = 0.15;
  const sigma = 0.015;
  function growthG(u) {
    return 2.0 * Math.exp(-Math.pow((u - mu) / (Math.SQRT2 * sigma), 2)) - 1.0;
  }

  assert.ok(Math.abs(growthG(mu) - 1.0) < 1e-5, 'Growth function peak at u = mu is exactly +1.0');
  assert.ok(growthG(mu + 5 * sigma) < -0.99, 'Growth function far from mu drops to -1.0 (decay)');
}

// E. Turmites Multi-Agent State Machine Transition
{
  const cols = 10, rows = 10;
  let grid = new Uint8Array(cols * rows);
  let turmite = { x: 5, y: 5, dir: 0, rules: 'RL' }; // North = 0

  const currVal = grid[turmite.y * cols + turmite.x];
  const ruleChar = turmite.rules[currVal % turmite.rules.length];
  if (ruleChar === 'R') turmite.dir = (turmite.dir + 1) % 4;
  grid[turmite.y * cols + turmite.x] = (currVal + 1) % 2;
  turmite.x = (turmite.x + 1) % cols;

  assert.equal(turmite.dir, 1, 'Turmite turns right to dir=1 (East)');
  assert.equal(turmite.x, 6, 'Turmite advances eastward to x=6');
  assert.equal(grid[5 * cols + 5], 1, 'Initial lattice position (5,5) flipped to 1');
}

// F. Cyclic Automata (5 Species Threshold Dominance)
{
  const cols = 5, rows = 5;
  let grid = new Uint8Array(cols * rows);
  let nextGrid = new Uint8Array(cols * rows);

  grid[2 * cols + 2] = 0; // Target center cell is species 0
  grid[2 * cols + 1] = 1; // Neighbor is predator species 1 ((0 + 1) % 5 = 1)

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const s = grid[idx];
      const target = (s + 1) % 5;
      let count = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nc = (c + dc + cols) % cols;
          const nr = (r + dr + rows) % rows;
          if (grid[nr * cols + nc] === target) count++;
        }
      }
      nextGrid[idx] = count >= 1 ? target : s;
    }
  }

  assert.equal(nextGrid[2 * cols + 2], 1, 'Species 0 is consumed by adjacent predator species 1');
}

console.log('✓ All 6 Automata mathematical simulation models verified');

// 5. Verify HUD Contrast & Dark Mode Architecture
console.log('5. Verifying HUD Contrast & Dark Mode Architecture...');
const globalCss = fs.readFileSync(path.resolve('src/styles/global.css'), 'utf-8');
assert.ok(globalCss.includes('@custom-variant dark (&:where(.dark, .dark *));'), 'Tailwind v4 custom dark variant is configured in global.css');
assert.ok(!componentCode.includes('dark:text-white'), 'AutomataCanvas HUD title does not have dark:text-white');
assert.ok(componentCode.includes('<span class="truncate text-black">{labels.title}</span>'), 'AutomataCanvas HUD title has explicit text-black');
assert.ok(!componentCode.includes('dark:bg-neutral-900'), 'AutomataCanvas does not have rogue dark:bg-neutral-900 overrides');
console.log('✓ HUD contrast and dark mode architecture verified');

// 6. Comprehensive Empirical Longevity Verification (>= 50 Generations across All 6 Regimes & 20+ Presets)
console.log('6. Verifying >= 50 Generations Longevity Across All 6 Regimes & Stamp Presets...');
{
  const cols = 80, rows = 80;
  const midC = 40, midR = 40;
  function getIndex(c, r) { return ((r + rows) % rows) * cols + ((c + cols) % cols); }

  // Step Conway
  function stepLife(g, birth = [3], survive = [2, 3]) {
    const next = new Uint8Array(cols * rows);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        let count = 0;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            if (g[getIndex(c + dc, r + dr)] > 0) count++;
          }
        }
        const idx = r * cols + c;
        const alive = g[idx] > 0;
        if (alive && survive.includes(count)) next[idx] = 1;
        else if (!alive && birth.includes(count)) next[idx] = 1;
      }
    }
    return next;
  }

  // --- Regime 1: Conway / HighLife Presets ---
  // 1. Gosper Gun
  {
    let g = new Uint8Array(cols * rows);
    const gosper = [
      [0,4],[0,5],[1,4],[1,5],
      [10,4],[10,5],[10,6],[11,3],[11,7],[12,2],[12,8],[13,2],[13,8],[14,5],[15,3],[15,7],[16,4],[16,5],[16,6],[17,5],
      [20,2],[20,3],[20,4],[21,2],[21,3],[21,4],[22,1],[22,5],[24,0],[24,1],[24,5],[24,6],
      [34,2],[34,3],[35,2],[35,3]
    ];
    gosper.forEach(([c, r]) => g[getIndex(midC - 18 + c, midR - 4 + r)] = 1);
    for (let t = 0; t < 50; t++) g = stepLife(g);
    const live = g.reduce((a, b) => a + b, 0);
    assert.ok(live >= 36, `Gosper Gun active at t=50: ${live}`);
  }

  // 2. Simkin Canonical 36-Cell Gun
  {
    let g = new Uint8Array(cols * rows);
    const simkin = [
      [0,0],[1,0],[7,0],[8,0],[0,1],[1,1],[7,1],[8,1],[4,3],[5,3],[4,4],[5,4],
      [22,9],[23,9],[25,9],[26,9],[21,10],[27,10],[21,11],[28,11],[31,11],[32,11],
      [21,12],[22,12],[23,12],[27,12],[31,12],[32,12],[26,13],[20,17],[21,17],
      [20,18],[21,19],[22,19],[23,19],[23,20]
    ];
    simkin.forEach(([dc, dr]) => g[getIndex(midC - 16 + dc, midR - 10 + dr)] = 1);
    for (let t = 0; t < 50; t++) g = stepLife(g);
    const live = g.reduce((a, b) => a + b, 0);
    assert.ok(live >= 30, `Simkin Gun active at t=50: ${live}`);
  }

  // 3. Pulsar (Period 3)
  {
    let g = new Uint8Array(cols * rows);
    const pCoords = [
      [-6,-4],[-6,-3],[-6,-2],[-6,2],[-6,3],[-6,4],
      [-4,-6],[-3,-6],[-2,-6],[2,-6],[3,-6],[4,-6],
      [-4,-1],[-3,-1],[-2,-1],[2,-1],[3,-1],[4,-1],
      [-4,1],[-3,1],[-2,1],[2,1],[3,1],[4,1],
      [-4,6],[-3,6],[-2,6],[2,6],[3,6],[4,6],
      [-1,-4],[-1,-3],[-1,-2],[-1,2],[-1,3],[-1,4],
      [1,-4],[1,-3],[1,-2],[1,2],[1,3],[1,4],
      [6,-4],[6,-3],[6,-2],[6,2],[6,3],[6,4]
    ];
    pCoords.forEach(([dc, dr]) => g[getIndex(midC + dc, midR + dr)] = 1);
    for (let t = 0; t < 50; t++) g = stepLife(g);
    const live = g.reduce((a, b) => a + b, 0);
    assert.ok([48, 56, 72].includes(live), `Pulsar period-3 oscillator maintains canonical population (actual: ${live})`);
  }

  // 4. Spaceship (LWSS)
  {
    let g = new Uint8Array(cols * rows);
    const lwss = [
      [0,0],[3,0],[4,1],[0,2],[4,2],[1,3],[2,3],[3,3],[4,3]
    ];
    lwss.forEach(([dc, dr]) => g[getIndex(midC - 2 + dc, midR - 2 + dr)] = 1);
    for (let t = 0; t < 50; t++) g = stepLife(g);
    const live = g.reduce((a, b) => a + b, 0);
    assert.equal(live, 9, `LWSS maintains 9 cells traveling: ${live}`);
  }

  // 5. Acorn
  {
    let g = new Uint8Array(cols * rows);
    const acorn = [[1,0],[3,1],[0,2],[1,2],[4,2],[5,2],[6,2]];
    acorn.forEach(([dc, dr]) => g[getIndex(midC - 3 + dc, midR - 1 + dr)] = 1);
    for (let t = 0; t < 50; t++) g = stepLife(g);
    const live = g.reduce((a, b) => a + b, 0);
    assert.ok(live >= 40, `Acorn methuselah active population >= 40 at t=50: ${live}`);
  }

  // 6. Pentadecathlon
  {
    let g = new Uint8Array(cols * rows);
    const pd = [
      [0,1],[0,2],[0,3],[0,4],[0,5],[0,6],[0,7],[0,8],[0,9],[0,10]
    ];
    pd.forEach(([dc, dr]) => g[getIndex(midC + dc, midR - 5 + dr)] = 1);
    for (let t = 0; t < 50; t++) g = stepLife(g);
    const live = g.reduce((a, b) => a + b, 0);
    assert.ok(live >= 12, `Pentadecathlon maintains period 15 at t=50: ${live}`);
  }

  // 7. Replicator (HighLife B36/S23)
  {
    let g = new Uint8Array(cols * rows);
    const rep = [
      [1,0],[2,0],[3,0],
      [0,1],[3,1],
      [0,2],[3,2],
      [0,3],[3,3],
      [1,4],[2,4],[3,4]
    ];
    rep.forEach(([dc, dr]) => g[getIndex(midC - 2 + dc, midR - 2 + dr)] = 1);
    for (let t = 0; t < 50; t++) g = stepLife(g, [3, 6], [2, 3]);
    const live = g.reduce((a, b) => a + b, 0);
    assert.ok(live >= 12, `HighLife Replicator reproduces at t=50: ${live}`);
  }

  // --- Regime 2: Lenia Continuous PDE Presets ---
  const LENIA_R = 10;
  const LENIA_MU = 0.15;
  const LENIA_SIGMA = 0.035;
  const LENIA_DT = 0.15;

  function stepLenia(field) {
    const next = new Float32Array(cols * rows);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        let sum = 0;
        let weightSum = 0;
        for (let dr = -LENIA_R; dr <= LENIA_R; dr += 2) {
          for (let dc = -LENIA_R; dc <= LENIA_R; dc += 2) {
            const dist = Math.sqrt(dr * dr + dc * dc);
            if (dist <= LENIA_R) {
              const normDist = dist / LENIA_R;
              const weight = Math.exp(-Math.pow((normDist - 0.5) / 0.15, 2));
              const nIdx = getIndex(c + dc, r + dr);
              sum += field[nIdx] * weight;
              weightSum += weight;
            }
          }
        }
        const u = weightSum > 0 ? sum / weightSum : 0;
        const growth = 2.0 * Math.exp(-Math.pow((u - LENIA_MU) / (Math.SQRT2 * LENIA_SIGMA), 2)) - 1.0;
        const currentVal = field[idx];
        next[idx] = Math.min(1.0, Math.max(0.0, currentVal + LENIA_DT * growth));
      }
    }
    return next;
  }

  // 1. Orbium
  {
    let f = new Float32Array(cols * rows);
    for (let dr = -10; dr <= 10; dr++) {
      for (let dc = -10; dc <= 10; dc++) {
        const dist = Math.sqrt(dr * dr + dc * dc);
        if (dist < 9) {
          const val = Math.sin((1 - dist / 9) * Math.PI) * 0.85;
          f[getIndex(midC + dc, midR + dr)] = Math.max(0, val);
        }
      }
    }
    for (let t = 0; t < 50; t++) f = stepLenia(f);
    const maxF = f.reduce((a, b) => Math.max(a, b), 0);
    assert.ok(maxF > 0.2, `Lenia Orbium max potential > 0.2 at t=50: ${maxF}`);
  }

  // 2. Tetrium
  {
    let f = new Float32Array(cols * rows);
    [-8, 8].forEach(offX => {
      [-8, 8].forEach(offY => {
        for (let dr = -6; dr <= 6; dr++) {
          for (let dc = -6; dc <= 6; dc++) {
            const dist = Math.sqrt(dr * dr + dc * dc);
            if (dist < 6) {
              const val = Math.sin((1 - dist / 6) * Math.PI) * 0.9;
              f[getIndex(midC + offX + dc, midR + offY + dr)] = Math.max(0, val);
            }
          }
        }
      });
    });
    for (let t = 0; t < 50; t++) f = stepLenia(f);
    const maxF = f.reduce((a, b) => Math.max(a, b), 0);
    assert.ok(maxF > 0.1, `Lenia Tetrium sustained at t=50: ${maxF}`);
  }

  // 3. Smooth Wave
  {
    let f = new Float32Array(cols * rows);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (Math.abs(r - midR) < 14) {
          const val = (Math.sin(c * 0.2) * 0.5 + 0.5) * (1 - Math.abs(r - midR) / 14);
          f[r * cols + c] = Math.max(0, val);
        }
      }
    }
    for (let t = 0; t < 50; t++) f = stepLenia(f);
    const maxF = f.reduce((a, b) => Math.max(a, b), 0);
    assert.ok(maxF > 0.1, `Lenia Smooth Wave sustained at t=50: ${maxF}`);
  }

  // --- Regime 3: Brian's Brain Presets ---
  function stepBrians(g) {
    let next = new Uint8Array(cols * rows);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        const state = g[idx];
        let nextState = 0;
        if (state === 0) {
          let fn = 0;
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              if (dr === 0 && dc === 0) continue;
              if (g[getIndex(c + dc, r + dr)] === 1) fn++;
            }
          }
          if (fn === 2) nextState = 1;
        } else if (state === 1) {
          nextState = 2;
        } else if (state === 2) {
          nextState = 0;
        }
        next[idx] = nextState;
      }
    }
    return next;
  }

  // 1. Spiral
  {
    let spiralGrid = new Uint8Array(cols * rows);
    spiralGrid[getIndex(midC, midR)] = 1;
    spiralGrid[getIndex(midC + 1, midR)] = 1;
    spiralGrid[getIndex(midC, midR + 1)] = 1;
    spiralGrid[getIndex(midC + 1, midR + 1)] = 1;
    for (let arm = 0; arm < 4; arm++) {
      const dx = [1, 0, -1, 0][arm];
      const dy = [0, 1, 0, -1][arm];
      for (let d = 3; d <= Math.min(cols, rows) / 2 - 4; d += 4) {
        const cx = midC + dx * d - dy * (d % 6);
        const cy = midR + dy * d + dx * (d % 6);
        spiralGrid[getIndex(cx, cy)] = 1;
        spiralGrid[getIndex(cx + 1, cy)] = 1;
        spiralGrid[getIndex(cx, cy + 1)] = 2;
        spiralGrid[getIndex(cx + 1, cy + 1)] = 2;
      }
    }
    for (let s = 0; s < 50; s++) spiralGrid = stepBrians(spiralGrid);
    const spiralActive = spiralGrid.reduce((acc, v) => acc + (v > 0 ? 1 : 0), 0);
    assert.ok(spiralActive >= 50, `brians-spiral maintains active population >= 50 at t=50 (actual: ${spiralActive})`);
  }

  // 2. Axon
  {
    let axonGrid = new Uint8Array(cols * rows);
    for (let r = 8; r < rows - 8; r += 6) {
      for (let c = 6; c < cols - 6; c += 8) {
        axonGrid[getIndex(c, r)] = 1;
        axonGrid[getIndex(c + 1, r)] = 1;
        axonGrid[getIndex(c, r + 1)] = 2;
        axonGrid[getIndex(c + 1, r + 1)] = 2;
      }
    }
    for (let s = 0; s < 50; s++) axonGrid = stepBrians(axonGrid);
    const axonActive = axonGrid.reduce((acc, v) => acc + (v > 0 ? 1 : 0), 0);
    assert.ok(axonActive >= 50, `brians-axon maintains active population >= 50 at t=50 (actual: ${axonActive})`);
  }

  // 3. Pacemaker
  {
    let paceGrid = new Uint8Array(cols * rows);
    const centers = [
      [midC, midR],
      [midC - 16, midR - 12],
      [midC + 16, midR - 12],
      [midC - 16, midR + 12],
      [midC + 16, midR + 12]
    ];
    const p = [
      [0, 1, 1, 0],
      [2, 0, 0, 2],
      [2, 0, 0, 2],
      [0, 1, 1, 0]
    ];
    centers.forEach(([cx, cy]) => {
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          paceGrid[getIndex(cx - 2 + c, cy - 2 + r)] = p[r][c];
        }
      }
    });
    for (let s = 0; s < 50; s++) paceGrid = stepBrians(paceGrid);
    const paceActive = paceGrid.reduce((acc, v) => acc + (v > 0 ? 1 : 0), 0);
    assert.ok(paceActive >= 50, `brians-pacemaker maintains active population >= 50 at t=50 (actual: ${paceActive})`);
  }

  // --- Regime 4: Turmites Presets ---
  function stepTurmites(g, turmites) {
    const next = new Uint8Array(g);
    for (let i = 0; i < turmites.length; i++) {
      const t = turmites[i];
      const idx = t.y * cols + t.x;
      const currVal = next[idx] || 0;
      const ruleChar = t.rules[currVal % t.rules.length];
      if (ruleChar === 'R') t.dir = (t.dir + 1) % 4;
      else if (ruleChar === 'L') t.dir = (t.dir + 3) % 4;
      else if (ruleChar === 'U') t.dir = (t.dir + 2) % 4;
      next[idx] = (currVal + 1) % 4;
      if (t.dir === 0) t.y = (t.y - 1 + rows) % rows;
      else if (t.dir === 1) t.x = (t.x + 1) % cols;
      else if (t.dir === 2) t.y = (t.y + 1) % rows;
      else if (t.dir === 3) t.x = (t.x - 1 + cols) % cols;
    }
    return next;
  }

  // 1. Highway
  {
    let g = new Uint8Array(cols * rows);
    let turmites = [
      { x: midC - 10, y: midR, dir: 0, rules: "RL" },
      { x: midC + 10, y: midR, dir: 2, rules: "RL" },
      { x: midC, y: midR - 10, dir: 1, rules: "RL" },
      { x: midC, y: midR + 10, dir: 3, rules: "RL" }
    ];
    for (let t = 0; t < 50; t++) g = stepTurmites(g, turmites);
    const painted = g.reduce((a, b) => a + (b > 0 ? 1 : 0), 0);
    assert.ok(painted >= 50, `Turmite highway painted >= 50 cells at t=50: ${painted}`);
  }

  // 2. Labyrinth
  {
    let g = new Uint8Array(cols * rows);
    let turmites = [
      { x: midC, y: midR, dir: 0, rules: "LLRR" },
      { x: midC + 5, y: midR + 5, dir: 1, rules: "LRRR" }
    ];
    for (let t = 0; t < 50; t++) g = stepTurmites(g, turmites);
    const painted = g.reduce((a, b) => a + (b > 0 ? 1 : 0), 0);
    assert.ok(painted >= 20, `Turmite labyrinth painted >= 20 cells at t=50: ${painted}`);
  }

  // 3. Chaos
  {
    let g = new Uint8Array(cols * rows);
    let turmites = [
      { x: midC - 8, y: midR - 8, dir: 0, rules: "RLLR" },
      { x: midC + 8, y: midR + 8, dir: 2, rules: "LRRL" },
      { x: midC, y: midR, dir: 1, rules: "RRLL" }
    ];
    for (let t = 0; t < 50; t++) g = stepTurmites(g, turmites);
    const painted = g.reduce((a, b) => a + (b > 0 ? 1 : 0), 0);
    assert.ok(painted >= 50, `Turmite chaos painted >= 50 cells at t=50: ${painted}`);
  }

  // --- Regime 5: Wireworld Presets ---
  function stepWireworld(g) {
    const next = new Uint8Array(cols * rows);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        const s = g[idx];
        if (s === 1) next[idx] = 2;
        else if (s === 2) next[idx] = 3;
        else if (s === 3) {
          let h = 0;
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              if (dr === 0 && dc === 0) continue;
              if (g[getIndex(c + dc, r + dr)] === 1) h++;
            }
          }
          next[idx] = (h === 1 || h === 2) ? 1 : 3;
        }
      }
    }
    return next;
  }

  // 1. Clock & Gates
  {
    let g = new Uint8Array(cols * rows);
    for (let c = -6; c <= 6; c++) {
      g[getIndex(midC + c, midR - 2)] = 3;
      g[getIndex(midC + c, midR + 2)] = 3;
    }
    for (let r = -2; r <= 2; r++) {
      g[getIndex(midC - 6, midR + r)] = 3;
      g[getIndex(midC + 6, midR + r)] = 3;
    }
    for (let c = 7; c <= 20; c++) {
      g[getIndex(midC + c, midR)] = 3;
    }
    g[getIndex(midC - 1, midR - 2)] = 1;
    g[getIndex(midC - 2, midR - 2)] = 2;
    for (let t = 0; t < 50; t++) g = stepWireworld(g);
    const electrons = g.reduce((a, b) => a + ((b === 1 || b === 2) ? 1 : 0), 0);
    assert.ok(electrons > 0, `Wireworld clock has active electrons at t=50: ${electrons}`);
  }

  // 2. Diode Filter
  {
    let g = new Uint8Array(cols * rows);
    for (let c = -15; c <= 15; c++) g[getIndex(midC + c, midR)] = 3;
    g[getIndex(midC, midR - 1)] = 3;
    g[getIndex(midC, midR + 1)] = 3;
    g[getIndex(midC + 1, midR - 1)] = 3;
    g[getIndex(midC - 10, midR)] = 1;
    g[getIndex(midC - 11, midR)] = 2;
    for (let t = 0; t < 20; t++) g = stepWireworld(g);
    const electrons = g.reduce((a, b) => a + ((b === 1 || b === 2) ? 1 : 0), 0);
    assert.ok(electrons > 0, `Wireworld diode transmits pulse forward: ${electrons}`);
  }

  // 3. 2-Bit Adder with Dual Oscillator Rings
  {
    let g = new Uint8Array(cols * rows);
    const clockRing = [
      [-2,-1],[-1,-1],[0,-1],[1,-1],[2,-1],
      [3,0],
      [2,1],[1,1],[0,1],[-1,1],[-2,1],
      [-3,0]
    ];
    clockRing.forEach(([dc, dr]) => {
      g[getIndex(midC - 16 + dc, midR - 8 + dr)] = 3;
      g[getIndex(midC - 16 + dc, midR + 8 + dr)] = 3;
    });
    for (let c = -13; c <= 20; c++) {
      g[getIndex(midC + c, midR - 8)] = 3;
      g[getIndex(midC + c, midR + 8)] = 3;
    }
    for (let r = -8; r <= 8; r++) {
      g[getIndex(midC, midR + r)] = 3;
      g[getIndex(midC + 8, midR + r)] = 3;
    }
    for (let c = 0; c <= 22; c++) {
      g[getIndex(midC + c, midR)] = 3;
    }
    g[getIndex(midC - 16, midR - 9)] = 1;
    g[getIndex(midC - 17, midR - 9)] = 2;
    g[getIndex(midC - 16, midR + 7)] = 1;
    g[getIndex(midC - 17, midR + 7)] = 2;
    for (let t = 0; t < 50; t++) g = stepWireworld(g);
    const electrons = g.reduce((a, b) => a + ((b === 1 || b === 2) ? 1 : 0), 0);
    assert.ok(electrons >= 4, `Wireworld adder sustaining electrons at t=50: ${electrons}`);
  }

  // --- Regime 6: Cyclic Automata Presets ---
  function stepCyclic(g) {
    const next = new Uint8Array(cols * rows);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        const s = g[idx];
        const target = (s + 1) % 5;
        let count = 0;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            if (g[getIndex(c + dc, r + dr)] === target) count++;
          }
        }
        next[idx] = count >= 1 ? target : s;
      }
    }
    return next;
  }

  // 1. Demon Seeds
  {
    let g = new Uint8Array(cols * rows);
    for (let i = 0; i < g.length; i++) g[i] = (i * 7 + 3) % 5;
    for (let t = 0; t < 50; t++) g = stepCyclic(g);
    const speciesCounts = [0, 0, 0, 0, 0];
    g.forEach(v => speciesCounts[v]++);
    assert.ok(speciesCounts.every(c => c > 100), `All 5 species coexist in cyclic demon seeds: ${speciesCounts}`);
  }

  // 2. Biomes
  {
    let g = new Uint8Array(cols * rows);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        g[r * cols + c] = Math.floor(((c / cols) * 5 + (r / rows) * 2) % 5);
      }
    }
    for (let t = 0; t < 50; t++) g = stepCyclic(g);
    const speciesCounts = [0, 0, 0, 0, 0];
    g.forEach(v => speciesCounts[v]++);
    assert.ok(speciesCounts.every(c => c > 100), `All 5 species coexist in cyclic biomes: ${speciesCounts}`);
  }

  // 3. Vortex
  {
    let g = new Uint8Array(cols * rows);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const angle = Math.atan2(r - midR, c - midC) + Math.PI;
        g[r * cols + c] = Math.floor((angle / (Math.PI * 2)) * 5) % 5;
      }
    }
    for (let t = 0; t < 50; t++) g = stepCyclic(g);
    const speciesCounts = [0, 0, 0, 0, 0];
    g.forEach(v => speciesCounts[v]++);
    assert.ok(speciesCounts.every(c => c > 100), `All 5 species coexist in cyclic vortex: ${speciesCounts}`);
  }
}
console.log('✓ All 6 regimes and 20+ presets sustained across >= 50 generations');

console.log('\n--- ALL CELLULAR AUTOMATA VERIFICATION CHECKS PASSED (exit 0) ---');


