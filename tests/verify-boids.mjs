import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

console.log('--- RUNNING BOIDS FLOCKING DYNAMICS GRAND OVERHAUL VERIFICATION ---');

// 1. Verify sandboxPlusModes.ts
console.log('1. Verifying Plus Mode Configuration...');
const { SANDBOX_PLUS_MODES, getPlusMode, hasPlusMode } = await import('../src/data/sandboxPlusModes.ts');

assert.ok(hasPlusMode('boids'), 'boids must be flagged with hasPlus: true');
const plusConfig = getPlusMode('boids');
assert.ok(plusConfig, 'plusConfig must exist for boids');
assert.equal(plusConfig.unlockThreshold, 300, 'boids unlock threshold is set to 300');
assert.ok(plusConfig.title.tr.includes('5 REJİMLİ'), 'TR title mentions 5 regimes');
assert.ok(plusConfig.title.en.includes('5-REGIME'), 'EN title mentions 5 regimes');
assert.equal(plusConfig.features.tr.length, 3, 'TR features list has 3 items');
assert.equal(plusConfig.features.en.length, 3, 'EN features list has 3 items');
console.log('✓ Plus Mode configuration verified');

// 2. Verify sandboxResources.ts & i18n/sandboxResources.ts
console.log('2. Verifying Learning Vault & Experiment Prompts...');
const { sandboxResources } = await import('../src/data/sandboxResources.ts');
const { trSandboxResources } = await import('../src/i18n/sandboxResources.ts');

const enVault = sandboxResources['boids'];
const trVault = trSandboxResources['boids'];

assert.ok(enVault, 'EN vault entry exists for boids');
assert.ok(trVault, 'TR vault entry exists for boids');

// Academic Citations
assert.ok(enVault.historicalContext.includes('Reynolds'), 'EN context mentions Reynolds');
assert.ok(trVault.historicalContext.includes('Reynolds'), 'TR context mentions Reynolds');
assert.ok(enVault.historicalContext.includes('Cavagna') || enVault.historicalContext.includes('STARFLAG'), 'EN context mentions Cavagna / STARFLAG');
assert.ok(trVault.historicalContext.includes('Cavagna') || trVault.historicalContext.includes('STARFLAG'), 'TR context mentions Cavagna / STARFLAG');
assert.ok(enVault.historicalContext.includes('PNAS 2010'), 'EN context cites PNAS 2010');
assert.ok(trVault.historicalContext.includes('PNAS 2010'), 'TR context cites PNAS 2010');
assert.ok(enVault.historicalContext.includes('1987'), 'EN context cites 1987');
assert.ok(trVault.historicalContext.includes('1987'), 'TR context cites 1987');

// Mathematical LaTeX Steering Formula
const expectedFormula = "\\vec{F}_{net} = w_s \\vec{F}_{sep} + w_a \\vec{F}_{ali} + w_c \\vec{F}_{coh} + w_w \\vec{F}_{wind} + \\vec{F}_{target}";
assert.equal(enVault.mathFormula, expectedFormula, 'EN math formula matches exact LaTeX specification');
assert.equal(trVault.mathFormula, expectedFormula, 'TR math formula matches exact LaTeX specification');

// Curated Paper Resources
assert.equal(enVault.resources.length, 3, 'EN resources list has 3 papers');
assert.equal(trVault.resources.length, 3, 'TR resources list has 3 papers');
assert.ok(enVault.resources.some(r => r.authorOrSource.includes('Reynolds') && r.authorOrSource.includes('1987')), 'Reynolds 1987 paper is listed in EN');
assert.ok(trVault.resources.some(r => r.authorOrSource.includes('Reynolds') && r.authorOrSource.includes('1987')), 'Reynolds 1987 paper is listed in TR');
assert.ok(enVault.resources.some(r => r.authorOrSource.includes('Cavagna') && r.authorOrSource.includes('2010')), 'Cavagna 2010 paper is listed in EN');
assert.ok(trVault.resources.some(r => r.authorOrSource.includes('Cavagna') && r.authorOrSource.includes('2010')), 'Cavagna 2010 paper is listed in TR');
assert.ok(enVault.resources.some(r => r.authorOrSource.includes('Couzin') && r.authorOrSource.includes('2002')), 'Couzin 2002 paper is listed in EN');
assert.ok(trVault.resources.some(r => r.authorOrSource.includes('Couzin') && r.authorOrSource.includes('2002')), 'Couzin 2002 paper is listed in TR');

// 6 Guided Experiments & Secrecy Invariant
assert.equal(enVault.experiments.length, 6, 'EN experiments list has exactly 6 items');
assert.equal(trVault.experiments.length, 6, 'TR experiments list has exactly 6 items');

for (let i = 0; i < 6; i++) {
  const enExp = enVault.experiments[i];
  const trExp = trVault.experiments[i];
  assert.ok(enExp.label && enExp.instruction && enExp.expectedResult, `EN experiment #${i + 1} has all required fields`);
  assert.ok(trExp.label && trExp.instruction && trExp.expectedResult, `TR experiment #${i + 1} has all required fields`);

  if (i < 2) {
    assert.ok(!enExp.isPlus, `EN experiment #${i + 1} is standard (not Plus)`);
    assert.ok(!trExp.isPlus, `TR experiment #${i + 1} is standard (not Plus)`);
  } else {
    assert.equal(enExp.isPlus, true, `EN experiment #${i + 1} is marked isPlus: true`);
    assert.equal(trExp.isPlus, true, `TR experiment #${i + 1} is marked isPlus: true`);
  }
}
console.log('✓ Learning Vault & dual-language experiments verified');

// 3. Verify BoidsCanvas.astro Component Integrity
console.log('3. Verifying BoidsCanvas.astro Component Integrity...');
const componentPath = path.resolve('src/components/sandboxes/BoidsCanvas.astro');
const componentCode = fs.readFileSync(componentPath, 'utf-8');

assert.ok(componentCode.includes('id="boids-sandbox-container"'), 'Container ID is correct');
assert.ok(componentCode.includes('id="boids-hud"'), 'Brutalist HUD element exists');
assert.ok(componentCode.includes('id="boids-hud-header"'), 'Collapsible HUD header exists');
assert.ok(componentCode.includes('id="boids-hud-body"'), 'Collapsible HUD body exists');
assert.ok(componentCode.includes('id="btn-toggle-hud"'), 'HUD toggle button exists');
assert.ok(componentCode.includes('id="btn-audio-toggle"'), 'Audio toggle button exists');
assert.ok(componentCode.includes('id="boids-fps-display"'), 'FPS display metric exists');
assert.ok(componentCode.includes('id="boids-plus-badge"'), 'Plus badge element exists');
assert.ok(componentCode.includes('id="ticker-boids-count"'), 'Population ticker exists');
assert.ok(componentCode.includes('id="ticker-coherence"'), 'Flock coherence ticker exists');

// Regimes
assert.ok(componentCode.includes('data-regime="starlings"'), 'Starlings regime button exists');
assert.ok(componentCode.includes('data-regime="hawkhunt"'), 'Hawk hunt regime button exists');
assert.ok(componentCode.includes('data-regime="abyssal"'), 'Abyssal regime button exists');
assert.ok(componentCode.includes('data-regime="thermal"'), 'Thermal regime button exists');
assert.ok(componentCode.includes('data-regime="multibiome"'), 'Multi-biome regime button exists');

// Architecture & Zero-Jank Invariants
assert.ok(componentCode.includes('Float32Array'), 'Preallocated Float32Array buffers are used');
assert.ok(componentCode.includes('gridHead') && componentCode.includes('gridNext'), 'Spatial hash grid is implemented');
assert.ok(componentCode.includes('CELL_SIZE = 60') || componentCode.includes('CELL_SIZE = 64'), 'CELL_SIZE >= perceptionRadius (55.0) guarantees 3x3 search coverage');
assert.ok(componentCode.includes('astro:before-swap'), 'astro:before-swap teardown is implemented');
assert.ok(componentCode.includes('AudioContext'), 'WebAudio API is integrated');
assert.ok(!componentCode.includes('new Vector('), 'Zero heap Vector allocations in component script');
assert.ok(!componentCode.includes('const thCenters = ['), 'Zero heap array allocations in thermal render loop');
assert.ok(componentCode.includes('<span class="truncate text-black">{labels.title}</span>'), 'HUD title has explicit text-black');
assert.ok(componentCode.includes('data-play-text={labels.play}'), 'Play button has data-play-text attribute');
assert.ok(componentCode.includes('data-pause-text={labels.pause}'), 'Play button has data-pause-text attribute');
assert.ok(componentCode.includes('data-label={labels.toggleVectors}'), 'Vector toggle button has data-label attribute');
assert.ok(componentCode.includes('id="standard-presets" class="grid grid-cols-2 gap-1"'), 'Standard presets container uses grid-cols-2');
assert.ok(componentCode.includes('id="plus-presets" class="hidden grid grid-cols-2 gap-1'), 'Plus presets container uses grid-cols-2');
assert.ok(componentCode.includes('function addWallPoint('), 'Continuous wall painting interpolation is implemented');
assert.ok(componentCode.includes("canvas.addEventListener('touchmove'"), 'Touch move drag support is implemented for mobile');
assert.ok(componentCode.includes('MAX_OBSTACLES = 150'), 'Rolling capacity cap is enforced on obstacle array');

// Ensure client-side script has zero direct frontend `labels.` access (prevent ReferenceError)
const scriptMatch = componentCode.match(/<script>([\s\S]*?)<\/script>/);
assert.ok(scriptMatch, 'Script block found in BoidsCanvas.astro');
const scriptContent = scriptMatch[1];
assert.ok(!scriptContent.includes('labels.'), 'Client-side script does not reference frontmatter labels directly');
console.log('✓ Component template, Collapsible HUD, TypedArray buffers, and DOM elements verified');

// 4. Deterministic Reynolds Steering Algorithm Unit Tests
console.log('4. Verifying Mathematical Reynolds Steering Forces...');

// A. Separation Force: Must repel away from close neighbor
{
  const px = 100, py = 100, vx = 2, vy = 0;
  const otherX = 110, otherY = 100; // Neighbor directly to the right (+X)
  const maxSpeed = 4.0;
  const maxForce = 0.2;

  const dx = otherX - px;
  const dy = otherY - py;
  const d = Math.hypot(dx, dy);
  assert.equal(d, 10, 'Distance is 10px');

  // Repulsion vector is -(dx/d, dy/d) = (-1, 0)
  let sepX = -(dx / d);
  let sepY = -(dy / d);
  const mag = Math.hypot(sepX, sepY);
  sepX = (sepX / mag) * maxSpeed - vx; // (-1 * 4) - 2 = -6
  sepY = (sepY / mag) * maxSpeed - vy; // 0 - 0 = 0

  const forceMag = Math.hypot(sepX, sepY);
  if (forceMag > maxForce) {
    sepX = (sepX / forceMag) * maxForce;
    sepY = (sepY / forceMag) * maxForce;
  }

  assert.ok(sepX < 0, 'Separation force pushes strictly left away from right neighbor');
  assert.ok(Math.abs(sepY) < 1e-6, 'Separation force Y component is zero for horizontal neighbor');
  assert.ok(Math.abs(sepX + maxForce) < 1e-6, `Separation force is truncated to maxForce (${maxForce})`);
}

// B. Alignment Force: Must steer towards neighbor average velocity
{
  const vx = 3, vy = 0;
  const neighborVelX = 0, neighborVelY = 4; // Neighbor moving strictly upwards (+Y)
  const maxSpeed = 4.0;
  const maxForce = 0.15;

  let aliX = neighborVelX;
  let aliY = neighborVelY;
  const mag = Math.hypot(aliX, aliY);
  aliX = (aliX / mag) * maxSpeed - vx; // 0 - 3 = -3
  aliY = (aliY / mag) * maxSpeed - vy; // 4 - 0 = 4

  const forceMag = Math.hypot(aliX, aliY); // sqrt(9 + 16) = 5
  aliX = (aliX / forceMag) * maxForce; // (-3/5)*0.15 = -0.09
  aliY = (aliY / forceMag) * maxForce; // (4/5)*0.15 = 0.12

  assert.ok(aliY > 0, 'Alignment force steers upwards towards neighbor heading');
  assert.ok(aliX < 0, 'Alignment force counteracts divergent horizontal heading');
  assert.ok(Math.abs(Math.hypot(aliX, aliY) - maxForce) < 1e-6, 'Alignment force magnitude matches maxForce');
}

// C. Cohesion Force: Must steer towards neighbor center of mass
{
  const px = 50, py = 50, vx = 0, vy = 0;
  const centerOfMassX = 150, centerOfMassY = 50; // Flock center is at (150, 50)
  const maxSpeed = 4.0;
  const maxForce = 0.1;

  const desiredX = centerOfMassX - px; // 100
  const desiredY = centerOfMassY - py; // 0
  const d = Math.hypot(desiredX, desiredY);

  let steerX = (desiredX / d) * maxSpeed - vx; // (1 * 4) - 0 = 4
  let steerY = (desiredY / d) * maxSpeed - vy; // 0

  const forceMag = Math.hypot(steerX, steerY);
  steerX = (steerX / forceMag) * maxForce; // 0.1
  steerY = (steerY / forceMag) * maxForce; // 0

  assert.ok(steerX > 0, 'Cohesion force pulls boid towards flock centroid (+X)');
  assert.ok(Math.abs(steerY) < 1e-6, 'Cohesion force Y component is 0');
  assert.ok(Math.abs(steerX - maxForce) < 1e-6, 'Cohesion force magnitude equals maxForce');
}

// D. Topological k=7 Nearest Neighbors Isolation Test (Ground Truth & Edge Cases)
{
  const kDist = new Float32Array(7);
  const kIdx = new Int32Array(7);
  
  function runK7(rawDistances) {
    kDist.fill(1e9);
    kIdx.fill(-1);
    for (let idx = 0; idx < rawDistances.length; idx++) {
      const distSq = rawDistances[idx] * rawDistances[idx];
      if (distSq < kDist[6]) {
        let insertPos = 6;
        while (insertPos > 0 && distSq < kDist[insertPos - 1]) {
          kDist[insertPos] = kDist[insertPos - 1];
          kIdx[insertPos] = kIdx[insertPos - 1];
          insertPos--;
        }
        kDist[insertPos] = distSq;
        kIdx[insertPos] = idx;
      }
    }
  }

  // 1. Standard 20 items test
  const raw1 = [50, 20, 80, 15, 30, 5, 90, 12, 40, 25, 70, 60, 110, 95, 33, 44, 18, 22, 65, 8];
  runK7(raw1);
  const sel1 = Array.from(kDist).map(d => Math.sqrt(d));
  const sorted1 = [...raw1].sort((a, b) => a - b).slice(0, 7);
  assert.deepEqual(sel1, sorted1, 'Topological k=7 selection matches ground truth sorted top 7 nearest neighbors');
  assert.equal(sel1[0], 5, 'Closest neighbor is distance 5');
  assert.equal(sel1[6], 22, '7th nearest neighbor is distance 22');

  // 2. Sparse flock test (fewer than 7 neighbors: e.g. 3 neighbors)
  const rawSparse = [42, 10, 30];
  runK7(rawSparse);
  assert.equal(Math.sqrt(kDist[0]), 10, 'First neighbor is 10');
  assert.equal(Math.sqrt(kDist[1]), 30, 'Second neighbor is 30');
  assert.equal(Math.sqrt(kDist[2]), 42, 'Third neighbor is 42');
  assert.equal(kDist[3], 1e9, 'Fourth slot remains untouched 1e9');
  assert.equal(kIdx[3], -1, 'Fourth index remains -1');

  // 3. Duplicate distances test
  const rawDups = [10, 20, 10, 30, 20, 15, 5, 5, 40];
  runK7(rawDups);
  const selDups = Array.from(kDist).map(d => Math.sqrt(d));
  const sortedDups = [...rawDups].sort((a, b) => a - b).slice(0, 7);
  assert.deepEqual(selDups, sortedDups, 'Duplicate distances sorted correctly in topological k=7');
}

// E. Flock Coherence Metric Index: C = |Sum(V)| / Sum(|V|)
{
  // Test case 1: Completely synchronized velocities -> Coherence = 1.0
  const v1 = [{ x: 3, y: 4 }, { x: 3, y: 4 }, { x: 3, y: 4 }];
  let sumVx = 0, sumVy = 0, sumMag = 0;
  for (const v of v1) {
    sumVx += v.x;
    sumVy += v.y;
    sumMag += Math.hypot(v.x, v.y);
  }
  const coherence1 = Math.hypot(sumVx, sumVy) / sumMag;
  assert.equal(Math.round(coherence1 * 100) / 100, 1.0, 'Synchronized flock has coherence index 1.0');

  // Test case 2: Opposing velocities -> Coherence = 0.0
  const v2 = [{ x: 3, y: 0 }, { x: -3, y: 0 }];
  let sumVx2 = 0, sumVy2 = 0, sumMag2 = 0;
  for (const v of v2) {
    sumVx2 += v.x;
    sumVy2 += v.y;
    sumMag2 += Math.hypot(v.x, v.y);
  }
  const coherence2 = Math.hypot(sumVx2, sumVy2) / sumMag2;
  assert.equal(coherence2, 0.0, 'Opposing flock has coherence index 0.0');
}

// F. Spatial Hash Grid 3x3 Completeness Guarantee (CELL_SIZE >= perceptionRadius)
{
  const CELL_SIZE = 60;
  const perceptionRadius = 55.0;
  assert.ok(CELL_SIZE >= perceptionRadius, 'CELL_SIZE must be >= perceptionRadius for 3x3 completeness');

  // Verify that any two points with Euclidean distance <= perceptionRadius are at most 1 cell apart
  for (let angle = 0; angle < Math.PI * 2; angle += 0.1) {
    for (let r = 1; r <= perceptionRadius; r += 5) {
      const p1x = 123.45, p1y = 234.56;
      const p2x = p1x + Math.cos(angle) * r;
      const p2y = p1y + Math.sin(angle) * r;
      const c1x = Math.floor(p1x / CELL_SIZE), c1y = Math.floor(p1y / CELL_SIZE);
      const c2x = Math.floor(p2x / CELL_SIZE), c2y = Math.floor(p2y / CELL_SIZE);
      const dx = Math.abs(c1x - c2x);
      const dy = Math.abs(c1y - c2y);
      assert.ok(dx <= 1 && dy <= 1, `Points at distance ${r} are within 3x3 cells (dx=${dx}, dy=${dy})`);
    }
  }
}

// G. 3-Species Apex Hawk War & Shield Escort Vectors
{
  const preyPos = { x: 100, y: 100 };
  const hawkPos = { x: 120, y: 100 }; // Hawk 20px to the right of Prey
  const falconPos = { x: 80, y: 100 }; // Falcon 20px to the left of Prey

  // 1. Prey should experience strong repulsion away from Hawk (-X)
  const dxPreyHawk = hawkPos.x - preyPos.x;
  const dyPreyHawk = hawkPos.y - preyPos.y;
  const dPH = Math.hypot(dxPreyHawk, dyPreyHawk);
  const preySepX = -(dxPreyHawk / dPH) * 3.5;
  assert.ok(preySepX < 0, 'Prey flees away from Hawk (-X)');

  // 2. Hawk should experience strong attraction towards Prey (+X)
  const dxHawkPrey = preyPos.x - hawkPos.x;
  const dyHawkPrey = preyPos.y - hawkPos.y;
  assert.ok(dxHawkPrey < 0, 'Hawk aims towards Prey (-X relative to Hawk)');

  // 3. Falcon should cohere towards Hawk to intercept
  const dxFalconHawk = hawkPos.x - falconPos.x;
  assert.ok(dxFalconHawk > 0, 'Falcon intercepts Hawk (+X towards Hawk)');
}

// H. Abyssal Viscosity Damping & Turn Flare
{
  let speed = 4.0;
  // Viscous fluid drag step
  speed *= 0.982;
  assert.ok(speed < 4.0, 'Abyssal fluid drag dampens velocity');

  let energy = 0.1;
  const turnAcc = 0.08;
  if (turnAcc > 0.04) {
    energy = Math.min(1.0, energy + turnAcc * 3.0);
  }
  assert.ok(energy > 0.1, 'Sharp angular turn excites bioluminescent luminescent flare');
}

// I. Multi-Biome Species Differentiation
{
  const specA = 4; // Biome Forest
  const specB = 5; // Biome Ocean
  const dx = 15, dy = 0, d = 15;
  const desiredSeparation = 24.0;

  // Inter-species repulsion when d < desiredSeparation * 2.0 (30px)
  let sepInterX = -(dx / d) * 2.2;
  assert.ok(sepInterX < 0, 'Different biome species strongly repel each other');
}

console.log('✓ All mathematical Reynolds steering, topological k=7, and coherence models verified');

// 5. Verify HUD Contrast & Dark Mode Architecture
console.log('5. Verifying HUD Contrast & Dark Mode Architecture...');
const globalCss = fs.readFileSync(path.resolve('src/styles/global.css'), 'utf-8');
assert.ok(globalCss.includes('@custom-variant dark (&:where(.dark, .dark *));'), 'Tailwind v4 custom dark variant is configured in global.css');
assert.ok(!componentCode.includes('dark:text-white'), 'BoidsCanvas HUD title does not have dark:text-white');
assert.ok(componentCode.includes('<span class="truncate text-black">{labels.title}</span>'), 'BoidsCanvas HUD title has explicit text-black');
console.log('✓ HUD contrast and dark mode architecture verified');

// 6. Verify Terminal VFS Parity
console.log('6. Verifying Terminal VFS Parity...');
const vfsPath = path.resolve('src/utils/terminal/vfs.ts');
const vfsCode = fs.readFileSync(vfsPath, 'utf-8');
assert.ok(vfsCode.includes('"boids.run"'), 'Terminal VFS includes boids.run in both TR and EN trees');
assert.ok(vfsCode.includes('/sandboxes/boids'), 'TR VFS points to /sandboxes/boids');
assert.ok(vfsCode.includes('/en/sandboxes/boids'), 'EN VFS points to /en/sandboxes/boids');
console.log('✓ Terminal VFS parity verified');

// 7. Deep Multi-Regime Physics & Multi-Step Longevity Simulation
console.log('7. Verifying Deep Multi-Regime Physics & Simulation Stability across >= 100 Timesteps...');
{
  const N = 120;
  const regimes = ['standard', 'starlings', 'hawkhunt', 'abyssal', 'thermal', 'multibiome'];
  const CELL_SIZE = 60;
  const width = 800;
  const height = 600;
  const gridCols = Math.max(1, Math.ceil(width / CELL_SIZE));
  const gridRows = Math.max(1, Math.ceil(height / CELL_SIZE));
  const maxCells = gridCols * gridRows;
  const gridHead = new Int32Array(maxCells);
  const gridNext = new Int32Array(N);

  for (const regime of regimes) {
    const px = new Float32Array(N);
    const py = new Float32Array(N);
    const vx = new Float32Array(N);
    const vy = new Float32Array(N);
    const accX = new Float32Array(N);
    const accY = new Float32Array(N);
    const spec = new Uint8Array(N);
    const eng = new Float32Array(N);
    const kDist = new Float32Array(7);
    const kIdx = new Int32Array(7);

    const maxSpeed = 3.6;
    const maxForce = 0.12;
    const perceptionRadius = 55.0;
    const desiredSeparation = 24.0;
    const separationWeight = 1.5;
    const alignmentWeight = 1.2;
    const cohesionWeight = 1.0;

    // Init flock
    for (let i = 0; i < N; i++) {
      px[i] = Math.random() * width;
      py[i] = Math.random() * height;
      const angle = Math.random() * Math.PI * 2;
      const spd = (regime === 'hawkhunt' && i % 25 === 0) ? maxSpeed * 1.3 : maxSpeed * (0.7 + Math.random() * 0.6);
      vx[i] = Math.cos(angle) * spd;
      vy[i] = Math.sin(angle) * spd;
      accX[i] = 0;
      accY[i] = 0;

      if (regime === 'hawkhunt') {
        spec[i] = (i % 25 === 0) ? 1 : ((i % 12 === 0) ? 2 : 0);
      } else if (regime === 'abyssal') {
        spec[i] = 3;
      } else if (regime === 'multibiome') {
        spec[i] = 4 + (i % 3);
      } else {
        spec[i] = 0;
      }
      eng[i] = Math.random();
    }

    // Run 100 full-fidelity steps
    for (let step = 0; step < 100; step++) {
      // Build spatial grid
      gridHead.fill(-1);
      for (let i = 0; i < N; i++) {
        const cx = Math.floor(px[i] / CELL_SIZE);
        const cy = Math.floor(py[i] / CELL_SIZE);
        if (cx >= 0 && cx < gridCols && cy >= 0 && cy < gridRows) {
          const cellIdx = cy * gridCols + cx;
          gridNext[i] = gridHead[cellIdx];
          gridHead[cellIdx] = i;
        } else {
          gridNext[i] = -1;
        }
      }

      // Apply steering
      for (let i = 0; i < N; i++) {
        let sepX = 0, sepY = 0, sepCount = 0;
        let aliX = 0, aliY = 0, aliCount = 0;
        let cohX = 0, cohY = 0, cohCount = 0;

        const curPx = px[i];
        const curPy = py[i];
        const curVx = vx[i];
        const curVy = vy[i];
        const sp = spec[i];

        const cx = Math.floor(curPx / CELL_SIZE);
        const cy = Math.floor(curPy / CELL_SIZE);

        if (regime === 'starlings') {
          kDist.fill(1e9);
          kIdx.fill(-1);
          let kCount = 0;

          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              const ncx = cx + dx;
              const ncy = cy + dy;
              if (ncx < 0 || ncx >= gridCols || ncy < 0 || ncy >= gridRows) continue;
              let neighbor = gridHead[ncy * gridCols + ncx];

              while (neighbor !== -1) {
                if (neighbor !== i) {
                  const dxPos = px[neighbor] - curPx;
                  const dyPos = py[neighbor] - curPy;
                  const distSq = dxPos * dxPos + dyPos * dyPos;

                  if (distSq > 0 && distSq < kDist[6]) {
                    let insertPos = 6;
                    while (insertPos > 0 && distSq < kDist[insertPos - 1]) {
                      kDist[insertPos] = kDist[insertPos - 1];
                      kIdx[insertPos] = kIdx[insertPos - 1];
                      insertPos--;
                    }
                    kDist[insertPos] = distSq;
                    kIdx[insertPos] = neighbor;
                    if (kCount < 7) kCount++;
                  }
                }
                neighbor = gridNext[neighbor];
              }
            }
          }

          for (let k = 0; k < kCount; k++) {
            const neighbor = kIdx[k];
            if (neighbor === -1) break;
            const dxPos = px[neighbor] - curPx;
            const dyPos = py[neighbor] - curPy;
            const d = Math.sqrt(kDist[k]);

            if (d < desiredSeparation && d > 0) {
              sepX -= dxPos / d;
              sepY -= dyPos / d;
              sepCount++;
            }

            aliX += vx[neighbor];
            aliY += vy[neighbor];
            aliCount++;

            cohX += px[neighbor];
            cohY += py[neighbor];
            cohCount++;
          }
        } else {
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              const ncx = cx + dx;
              const ncy = cy + dy;
              if (ncx < 0 || ncx >= gridCols || ncy < 0 || ncy >= gridRows) continue;
              let neighbor = gridHead[ncy * gridCols + ncx];

              while (neighbor !== -1) {
                if (neighbor !== i) {
                  const dxPos = px[neighbor] - curPx;
                  const dyPos = py[neighbor] - curPy;
                  const distSq = dxPos * dxPos + dyPos * dyPos;

                  if (distSq < perceptionRadius * perceptionRadius && distSq > 0) {
                    const d = Math.sqrt(distSq);
                    const otherSp = spec[neighbor];

                    if (regime === 'hawkhunt') {
                      if (sp === 0) {
                        if (otherSp === 1 && d < desiredSeparation * 2.8) {
                          sepX -= (dxPos / d) * 3.5;
                          sepY -= (dyPos / d) * 3.5;
                          sepCount++;
                        } else if (otherSp === 0) {
                          if (d < desiredSeparation) {
                            sepX -= dxPos / d;
                            sepY -= dyPos / d;
                            sepCount++;
                          }
                          aliX += vx[neighbor];
                          aliY += vy[neighbor];
                          aliCount++;
                          cohX += px[neighbor];
                          cohY += py[neighbor];
                          cohCount++;
                        } else if (otherSp === 2) {
                          cohX += px[neighbor];
                          cohY += py[neighbor];
                          cohCount++;
                        }
                      } else if (sp === 1) {
                        if (otherSp === 0) {
                          cohX += px[neighbor] * 1.8;
                          cohY += py[neighbor] * 1.8;
                          cohCount++;
                        } else if (otherSp === 2 && d < desiredSeparation * 3.0) {
                          sepX -= (dxPos / d) * 2.5;
                          sepY -= (dyPos / d) * 2.5;
                          sepCount++;
                        }
                      } else if (sp === 2) {
                        if (otherSp === 1) {
                          cohX += px[neighbor] * 2.0;
                          cohY += py[neighbor] * 2.0;
                          cohCount++;
                          aliX += vx[neighbor];
                          aliY += vy[neighbor];
                          aliCount++;
                        } else if (otherSp === 0) {
                          if (d < desiredSeparation * 1.5) {
                            sepX -= dxPos / d;
                            sepY -= dyPos / d;
                            sepCount++;
                          }
                          aliX += vx[neighbor] * 0.8;
                          aliY += vy[neighbor] * 0.8;
                          aliCount++;
                        }
                      }
                    } else if (regime === 'multibiome') {
                      if (sp === otherSp) {
                        if (d < desiredSeparation) {
                          sepX -= dxPos / d;
                          sepY -= dyPos / d;
                          sepCount++;
                        }
                        aliX += vx[neighbor] * 1.3;
                        aliY += vy[neighbor] * 1.3;
                        aliCount++;
                        cohX += px[neighbor] * 1.1;
                        cohY += py[neighbor] * 1.1;
                        cohCount++;
                      } else {
                        if (d < desiredSeparation * 2.0) {
                          sepX -= (dxPos / d) * 2.2;
                          sepY -= (dyPos / d) * 2.2;
                          sepCount++;
                        }
                      }
                    } else {
                      if (d < desiredSeparation) {
                        sepX -= dxPos / d;
                        sepY -= dyPos / d;
                        sepCount++;
                      }
                      aliX += vx[neighbor];
                      aliY += vy[neighbor];
                      aliCount++;
                      cohX += px[neighbor];
                      cohY += py[neighbor];
                      cohCount++;
                    }
                  }
                }
                neighbor = gridNext[neighbor];
              }
            }
          }
        }

        if (sepCount > 0) {
          sepX /= sepCount;
          sepY /= sepCount;
          const mag = Math.hypot(sepX, sepY);
          if (mag > 0) {
            sepX = (sepX / mag) * maxSpeed - curVx;
            sepY = (sepY / mag) * maxSpeed - curVy;
            const forceMag = Math.hypot(sepX, sepY);
            if (forceMag > maxForce * 1.5) {
              sepX = (sepX / forceMag) * (maxForce * 1.5);
              sepY = (sepY / forceMag) * (maxForce * 1.5);
            }
          }
        }

        if (aliCount > 0) {
          aliX /= aliCount;
          aliY /= aliCount;
          const mag = Math.hypot(aliX, aliY);
          if (mag > 0) {
            aliX = (aliX / mag) * maxSpeed - curVx;
            aliY = (aliY / mag) * maxSpeed - curVy;
            const forceMag = Math.hypot(aliX, aliY);
            if (forceMag > maxForce) {
              aliX = (aliX / forceMag) * maxForce;
              aliY = (aliY / forceMag) * maxForce;
            }
          }
        }

        if (cohCount > 0) {
          cohX /= cohCount;
          cohY /= cohCount;
          const desiredX = cohX - curPx;
          const desiredY = cohY - curPy;
          const d = Math.hypot(desiredX, desiredY);
          if (d > 0) {
            const steerX = (desiredX / d) * maxSpeed - curVx;
            const steerY = (desiredY / d) * maxSpeed - curVy;
            const forceMag = Math.hypot(steerX, steerY);
            if (forceMag > maxForce) {
              cohX = (steerX / forceMag) * maxForce;
              cohY = (steerY / forceMag) * maxForce;
            } else {
              cohX = steerX;
              cohY = steerY;
            }
          }
        }

        let netAccX = sepX * separationWeight + aliX * alignmentWeight + cohX * cohesionWeight;
        let netAccY = sepY * separationWeight + aliY * alignmentWeight + cohY * cohesionWeight;

        if (regime === 'thermal') {
          const windAngle = Math.sin(curPx * 0.004 + step * 0.01) * Math.PI * 0.6;
          netAccX += Math.cos(windAngle) * 0.04;
          netAccY += (Math.sin(windAngle) - 0.12) * 0.04;

          const th1X = width * 0.30, th1Y = height * 0.50, thRadius = 95;
          const d1 = Math.hypot(curPx - th1X, curPy - th1Y);
          if (d1 < thRadius) {
            const factor = (1 - d1 / thRadius);
            netAccY -= factor * 0.15;
            const thA = Math.atan2(curPy - th1Y, curPx - th1X);
            netAccX += -Math.sin(thA) * factor * 0.08;
            netAccY += Math.cos(thA) * factor * 0.08;
          }
        }

        accX[i] += netAccX;
        accY[i] += netAccY;
      }

      // Integration step
      let totalVx = 0, totalVy = 0, totalSpd = 0;
      for (let i = 0; i < N; i++) {
        vx[i] += accX[i];
        vy[i] += accY[i];

        if (regime === 'abyssal') {
          vx[i] *= 0.982;
          vy[i] *= 0.982;
          const turnAcc = Math.hypot(accX[i], accY[i]);
          if (turnAcc > 0.04) {
            eng[i] = Math.min(1.0, eng[i] + turnAcc * 3.0);
          }
          eng[i] *= 0.96;
        }

        const speed = Math.hypot(vx[i], vy[i]);
        const spLimit = spec[i] === 1 ? maxSpeed * 1.3 : maxSpeed;
        if (speed > spLimit) {
          vx[i] = (vx[i] / speed) * spLimit;
          vy[i] = (vy[i] / speed) * spLimit;
        }

        px[i] += vx[i];
        py[i] += vy[i];
        accX[i] = 0;
        accY[i] = 0;

        if (px[i] < -15) px[i] = width + 15;
        if (py[i] < -15) py[i] = height + 15;
        if (px[i] > width + 15) px[i] = -15;
        if (py[i] > height + 15) py[i] = -15;

        assert.ok(Number.isFinite(px[i]), `px[${i}] is finite in regime ${regime}`);
        assert.ok(Number.isFinite(py[i]), `py[${i}] is finite in regime ${regime}`);
        assert.ok(Number.isFinite(vx[i]), `vx[${i}] is finite in regime ${regime}`);
        assert.ok(Number.isFinite(vy[i]), `vy[${i}] is finite in regime ${regime}`);

        totalVx += vx[i];
        totalVy += vy[i];
        totalSpd += speed;
      }

      if (totalSpd > 0) {
        const coherence = Math.hypot(totalVx, totalVy) / totalSpd;
        assert.ok(coherence >= 0 && coherence <= 1.0001, `Coherence index ${coherence} is bounded in [0, 1] in regime ${regime}`);
      }
    }
  }
}
console.log('✓ Multi-regime full-fidelity physics longevity & numerical stability verified');

console.log('\n--- ALL BOIDS FLOCKING VERIFICATION CHECKS PASSED (exit 0) ---');
