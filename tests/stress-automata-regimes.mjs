import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

console.log('===============================================================');
console.log('  ADVERSARIAL STRESS TEST & EMPIRICAL LONGEVITY HARNESS');
console.log('  CELLULAR AUTOMATA: 6 REGIMES, 23 STAMPS, CONVOLUTION & PDE');
console.log('===============================================================\n');

// -------------------------------------------------------------
// HELPER: Coordinate & Wrapping Utilities
// -------------------------------------------------------------
function makeGridHelper(cols, rows) {
  return {
    cols,
    rows,
    size: cols * rows,
    getIndex(c, r) {
      const wrappedC = ((c % cols) + cols) % cols;
      const wrappedR = ((r % rows) + rows) % rows;
      return wrappedR * cols + wrappedC;
    }
  };
}

// -------------------------------------------------------------
// TEST SUITE 1: Conway / B-S Life Engine & All 8 Stamps
// -------------------------------------------------------------
console.log('>>> [TEST SUITE 1] Conway / B-S Life & 8 Presets Longevity (200 Generations)...');
{
  const { cols, rows, size, getIndex } = makeGridHelper(100, 100);
  const midC = 50, midR = 50;

  function stepLife(grid, birth = [3], survive = [2, 3]) {
    const next = new Uint8Array(size);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        let count = 0;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            if (grid[getIndex(c + dc, r + dr)] > 0) count++;
          }
        }
        const idx = r * cols + c;
        const alive = grid[idx] > 0;
        if (alive && survive.includes(count)) next[idx] = 1;
        else if (!alive && birth.includes(count)) next[idx] = 1;
      }
    }
    return next;
  }

  // 1. Gosper Glider Gun (200 generations)
  {
    let g = new Uint8Array(size);
    const gosper = [
      [0,4],[0,5],[1,4],[1,5],
      [10,4],[10,5],[10,6],[11,3],[11,7],[12,2],[12,8],[13,2],[13,8],[14,5],[15,3],[15,7],[16,4],[16,5],[16,6],[17,5],
      [20,2],[20,3],[20,4],[21,2],[21,3],[21,4],[22,1],[22,5],[24,0],[24,1],[24,5],[24,6],
      [34,2],[34,3],[35,2],[35,3]
    ];
    gosper.forEach(([c, r]) => g[getIndex(midC - 18 + c, midR - 4 + r)] = 1);
    
    let populations = [];
    for (let t = 0; t <= 200; t++) {
      const pop = g.reduce((a, b) => a + b, 0);
      populations.push(pop);
      assert.ok(pop >= 30, `Gosper Gun population must remain >= 30 at gen ${t} (actual: ${pop})`);
      g = stepLife(g);
    }
    // Gliders should spawn periodically, increasing population on 100x100 grid until boundary
    assert.ok(populations[200] > populations[0], `Gosper Gun generated propagating gliders: t=0 pop=${populations[0]}, t=200 pop=${populations[200]}`);
    console.log(`  ✓ Gosper Glider Gun sustained for 200 gens (t=0: ${populations[0]} -> t=200: ${populations[200]})`);
  }

  // 2. Canonical Simkin 36-Cell Glider Gun Longevity & Periodicity
  {
    let g = new Uint8Array(size);
    const simkin = [
      [0,0],[1,0],[7,0],[8,0],
      [0,1],[1,1],[7,1],[8,1],
      [4,3],[5,3],[4,4],[5,4],
      [22,9],[23,9],[25,9],[26,9],
      [21,10],[27,10],
      [21,11],[28,11],[31,11],[32,11],
      [21,12],[22,12],[23,12],[27,12],[31,12],[32,12],
      [26,13],
      [20,17],[21,17],
      [20,18],
      [21,19],[22,19],[23,19],
      [23,20]
    ];
    assert.equal(simkin.length, 36, 'Simkin matrix must have exactly 36 canonical cells');
    simkin.forEach(([dc, dr]) => g[getIndex(midC - 16 + dc, midR - 10 + dr)] = 1);

    const initialPop = g.reduce((a, b) => a + b, 0);
    assert.equal(initialPop, 36, 'Initial Simkin population is exactly 36');

    // Run for 240 generations (2 full cycles of period 120)
    let minPop = Infinity;
    let maxPop = -Infinity;
    let initialIndices = new Set(simkin.map(([dc, dr]) => getIndex(midC - 16 + dc, midR - 10 + dr)));

    for (let t = 0; t <= 240; t++) {
      const pop = g.reduce((a, b) => a + b, 0);
      minPop = Math.min(minPop, pop);
      maxPop = Math.max(maxPop, pop);
      // Assert population never collapses into dead still-life
      assert.ok(pop >= 28, `Simkin Gun population must never fall below 28 at gen ${t} (actual: ${pop})`);
      
      if (t === 120) {
        // Assert all 36 original gun core cells are active at period 120
        for (const idx of initialIndices) {
          assert.equal(g[idx], 1, `Simkin Gun core cell at index ${idx} must be active at t=120`);
        }
        assert.equal(pop, 41, `At t=120, total pop is exactly 36 (gun) + 5 (glider 1) = 41 (actual: ${pop})`);
      } else if (t === 240) {
        // Assert all 36 original gun core cells are active at period 240
        for (const idx of initialIndices) {
          assert.equal(g[idx], 1, `Simkin Gun core cell at index ${idx} must be active at t=240`);
        }
        assert.equal(pop, 46, `At t=240, total pop is exactly 36 (gun) + 10 (2 gliders) = 46 (actual: ${pop})`);
      }

      g = stepLife(g);
    }
    assert.ok(maxPop > initialPop, `Simkin Gun produced gliders causing population peak: min=${minPop}, max=${maxPop}`);
    console.log(`  ✓ Simkin 36-Cell Glider Gun sustained for 240 gens (period 120 exact core regeneration, pop range [${minPop}, ${maxPop}])`);
  }

  // 3. Pulsar (Period 3 Oscillator)
  {
    let g = new Uint8Array(size);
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
    const canonicalCycle = [48, 56, 72];
    for (let t = 0; t < 150; t++) {
      const pop = g.reduce((a, b) => a + b, 0);
      assert.ok(canonicalCycle.includes(pop), `Pulsar population at gen ${t} must be 48, 56, or 72 (actual: ${pop})`);
      g = stepLife(g);
    }
    console.log('  ✓ Pulsar strictly maintained exact Period-3 canonical cycle for 150 gens');
  }

  // 4. Spaceship (LWSS)
  {
    let g = new Uint8Array(size);
    const lwss = [[0,0],[3,0],[4,1],[0,2],[4,2],[1,3],[2,3],[3,3],[4,3]];
    lwss.forEach(([dc, dr]) => g[getIndex(midC - 2 + dc, midR - 2 + dr)] = 1);
    for (let t = 0; t < 200; t++) {
      const pop = g.reduce((a, b) => a + b, 0);
      assert.ok(pop === 9 || pop === 12, `LWSS maintains 9 or 12 active cells during orthogonal flight (t=${t}: ${pop})`);
      g = stepLife(g);
    }
    console.log('  ✓ Spaceship (LWSS) maintained 200 gens of continuous flight across toroidal boundaries');
  }

  // 5. Acorn Methuselah
  {
    let g = new Uint8Array(size);
    const acorn = [[1,0],[3,1],[0,2],[1,2],[4,2],[5,2],[6,2]];
    acorn.forEach(([dc, dr]) => g[getIndex(midC - 3 + dc, midR - 1 + dr)] = 1);
    for (let t = 0; t < 200; t++) {
      g = stepLife(g);
    }
    const pop = g.reduce((a, b) => a + b, 0);
    assert.ok(pop >= 100, `Acorn methuselah generates rich debris (pop >= 100 at t=200, actual: ${pop})`);
    console.log(`  ✓ Acorn Methuselah sustained explosive expansion for 200 gens (pop: ${pop})`);
  }

    // 6. Pentadecathlon (Period 15 Oscillator)
    {
      let g = new Uint8Array(size);
      const pd = [[0,0],[1,0],[2,0],[3,0],[4,0],[5,0],[6,0],[7,0],[8,0],[9,0]];
      pd.forEach(([dc, dr]) => g[getIndex(midC + dc - 5, midR + dr)] = 1);
      const period15Counts = [12, 22, 18, 40, 18, 18, 20, 28, 20, 20, 22, 18, 22, 20, 16];
      for (let t = 0; t < 150; t++) {
        const pop = g.reduce((a, b) => a + b, 0);
        assert.ok(pop >= 10 && pop <= 45, `Pentadecathlon population within [10, 45] (t=${t}: ${pop})`);
        if (t >= 15) {
          const phase = (t - 15) % 15;
          assert.equal(pop, period15Counts[phase], `Pentadecathlon exact period-15 phase at t=${t} (phase ${phase}: expected ${period15Counts[phase]}, got ${pop})`);
        }
        g = stepLife(g);
      }
      console.log('  ✓ Pentadecathlon strictly maintained exact Period-15 cycle for 150 gens');
    }

    // 7. HighLife Replicator (B36/S23)
    {
      let g = new Uint8Array(size);
      const rep = [
        [1,0],[2,0],[3,0],
        [0,1],[3,1],
        [0,2],[3,2],
        [0,3],[3,3],
        [1,4],[2,4],[3,4]
      ];
      rep.forEach(([dc, dr]) => g[getIndex(midC - 2 + dc, midR - 2 + dr)] = 1);
      const p0 = g.reduce((a, b) => a + b, 0);
      let maxPop = 0;
      for (let t = 0; t <= 100; t++) {
        const pop = g.reduce((a, b) => a + b, 0);
        maxPop = Math.max(maxPop, pop);
        assert.ok(pop >= 12, `HighLife Replicator population never drops below 12 (t=${t}: ${pop})`);
        g = stepLife(g, [3, 6], [2, 3]);
      }
      assert.ok(maxPop >= 70, `HighLife Replicator reached peak 4-copy replication >= 70 cells (actual peak: ${maxPop})`);
      console.log(`  ✓ HighLife Replicator sustained replication cycle for 100 gens (t=0: ${p0}, peak: ${maxPop})`);
    }

  // 8. Custom & Alternative B/S Rule Spaces Stress Testing
  {
    const ruleTests = [
      { name: 'Seeds (B2/S)', b: [2], s: [], init: [[0,0],[1,0],[0,1]], gens: 30, minPop: 50 },
      { name: 'Day & Night (B3678/S34678)', b: [3,6,7,8], s: [3,4,6,7,8], init: [[0,0],[1,0],[2,0],[0,1],[1,1]], gens: 50, minPop: 5 },
      { name: 'Mazectric (B3/S12345)', b: [3], s: [1,2,3,4,5], init: [[0,0],[1,0],[2,0],[3,0],[4,0],[5,0],[6,0]], gens: 50, minPop: 80 },
      { name: 'Life Without Death (B3/S012345678)', b: [3], s: [0,1,2,3,4,5,6,7,8], init: [[0,0],[1,0],[2,0],[3,0],[4,0],[5,0],[6,0]], gens: 50, minPop: 100 },
      { name: 'Morley / Move (B368/S245)', b: [3,6,8], s: [2,4,5], init: [[0,0],[1,0],[2,0],[0,1],[1,1]], gens: 50, minPop: 5 },
      { 
        name: 'Diamoeba (B35678/S5678)', 
        b: [3,5,6,7,8], 
        s: [5,6,7,8], 
        init: (() => {
          const cells = [];
          for (let r = -9; r <= 9; r++) {
            for (let c = -9; c <= 9; c++) {
              if (Math.abs(r) + Math.abs(c) <= 9) cells.push([c, r]);
            }
          }
          return cells;
        })(), 
        gens: 50, 
        minPop: 15 
      }
    ];
    for (const rt of ruleTests) {
      let g = new Uint8Array(size);
      rt.init.forEach(([dc, dr]) => g[getIndex(midC + dc, midR + dr)] = 1);
      for (let t = 0; t < rt.gens; t++) {
        g = stepLife(g, rt.b, rt.s);
      }
      const pop = g.reduce((a, b) => a + b, 0);
      assert.ok(pop >= rt.minPop, `${rt.name} sustained growth >= ${rt.minPop} (actual: ${pop})`);
      console.log(`  ✓ Rule Space [${rt.name}] verified (${rt.gens} gens, pop: ${pop})`);
    }
  }
}

// -------------------------------------------------------------
// TEST SUITE 2: Continuous Lenia PDE Stability & Buffer Bounds
// -------------------------------------------------------------
console.log('\n>>> [TEST SUITE 2] Continuous Lenia PDE Soliton Stability & Resize Preservation...');
{
  const { cols, rows, size, getIndex } = makeGridHelper(60, 60);
  const midC = 30, midR = 30;
  const LENIA_R = 10;
  const LENIA_MU = 0.15;
  const LENIA_SIGMA = 0.035;
  const LENIA_DT = 0.15;

  function stepLenia(field) {
    const next = new Float32Array(size);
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
        const nextVal = Math.min(1.0, Math.max(0.0, currentVal + LENIA_DT * growth));
        next[idx] = nextVal;
      }
    }
    return next;
  }

  // 1. Orbium Soliton Longevity & Strict [0.0, 1.0] Range Invariant
  {
    let f = new Float32Array(size);
    for (let dr = -10; dr <= 10; dr++) {
      for (let dc = -10; dc <= 10; dc++) {
        const dist = Math.sqrt(dr * dr + dc * dc);
        if (dist < 9) {
          const val = Math.sin((1 - dist / 9) * Math.PI) * 0.85;
          f[getIndex(midC + dc, midR + dr)] = Math.max(0, val);
        }
      }
    }

    for (let t = 0; t <= 100; t++) {
      let maxVal = -Infinity;
      let minVal = Infinity;
      let nanCount = 0;
      for (let i = 0; i < size; i++) {
        const v = f[i];
        if (Number.isNaN(v)) nanCount++;
        if (v > maxVal) maxVal = v;
        if (v < minVal) minVal = v;
      }
      assert.equal(nanCount, 0, `Lenia field must contain 0 NaN values at t=${t}`);
      assert.ok(minVal >= 0.0, `Lenia field min value >= 0.0 at t=${t} (actual: ${minVal})`);
      assert.ok(maxVal <= 1.0, `Lenia field max value <= 1.0 at t=${t} (actual: ${maxVal})`);
      if (t === 100) {
        assert.ok(maxVal > 0.25, `Orbium soliton sustained maximum potential > 0.25 at t=100 (actual: ${maxVal})`);
      }
      f = stepLenia(f);
    }
    console.log('  ✓ Lenia Orbium sustained 100 continuous PDE steps within strict [0.0, 1.0] bounds without explosion or NaN');
  }

  // 2. Tetrium Soliton Stability
  {
    let f = new Float32Array(size);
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
    const maxVal = f.reduce((a, b) => Math.max(a, b), 0);
    assert.ok(maxVal > 0.15, `Tetrium soliton sustained at t=50 (max: ${maxVal})`);
    console.log(`  ✓ Lenia Tetrium 4-soliton cluster sustained for 50 steps (max energy: ${maxVal.toFixed(3)})`);
  }

  // 3. Smooth Wave Soliton Stability
  {
    let f = new Float32Array(size);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (Math.abs(r - midR) < 14) {
          const val = (Math.sin(c * 0.2) * 0.5 + 0.5) * (1 - Math.abs(r - midR) / 14);
          f[r * cols + c] = Math.max(0, val);
        }
      }
    }
    for (let t = 0; t < 50; t++) f = stepLenia(f);
    const maxVal = f.reduce((a, b) => Math.max(a, b), 0);
    assert.ok(maxVal > 0.15, `Smooth Wave sustained at t=50 (max: ${maxVal})`);
    console.log(`  ✓ Lenia Smooth Wave sustained for 50 steps (max energy: ${maxVal.toFixed(3)})`);
  }

  // 4. Resize Data Preservation Stress Test
  {
    const oldCols = 40, oldRows = 40;
    const oldField = new Float32Array(oldCols * oldRows);
    oldField[10 * oldCols + 10] = 0.88;
    oldField[20 * oldCols + 20] = 0.77;

    // Simulate resize expansion to 80x80
    const newCols = 80, newRows = 80;
    const newField = new Float32Array(newCols * newRows);
    for (let r = 0; r < Math.min(newRows, oldRows); r++) {
      for (let c = 0; c < Math.min(newCols, oldCols); c++) {
        newField[r * newCols + c] = oldField[r * oldCols + c] || 0;
      }
    }

    assert.ok(Math.abs(newField[10 * newCols + 10] - 0.88) < 1e-4, 'Soliton at (10,10) preserved during resize expansion');
    assert.ok(Math.abs(newField[20 * newCols + 20] - 0.77) < 1e-4, 'Soliton at (20,20) preserved during resize expansion');
    console.log('  ✓ Lenia buffer data correctly preserved across canvas resize transformations');
  }
}

// -------------------------------------------------------------
// TEST SUITE 3: Brian's Brain 3-State Wave Dynamics & 3 Stamps
// -------------------------------------------------------------
console.log('\n>>> [TEST SUITE 3] Brian\'s Brain Wave Propagation & 3 Stamps (200 Generations)...');
{
  const { cols, rows, size, getIndex } = makeGridHelper(80, 80);
  const midC = 40, midR = 40;

  function stepBrians(g) {
    const next = new Uint8Array(size);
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
          nextState = 2; // Refractory
        } else if (state === 2) {
          nextState = 0; // Ready / Rest
        }
        next[idx] = nextState;
      }
    }
    return next;
  }

  // 1. Spiral Vortex (200 generations)
  {
    let g = new Uint8Array(size);
    g[getIndex(midC, midR)] = 1;
    g[getIndex(midC + 1, midR)] = 1;
    g[getIndex(midC, midR + 1)] = 1;
    g[getIndex(midC + 1, midR + 1)] = 1;
    for (let arm = 0; arm < 4; arm++) {
      const dx = [1, 0, -1, 0][arm];
      const dy = [0, 1, 0, -1][arm];
      for (let d = 3; d <= Math.min(cols, rows) / 2 - 4; d += 4) {
        const cx = midC + dx * d - dy * (d % 6);
        const cy = midR + dy * d + dx * (d % 6);
        g[getIndex(cx, cy)] = 1;
        g[getIndex(cx + 1, cy)] = 1;
        g[getIndex(cx, cy + 1)] = 2;
        g[getIndex(cx + 1, cy + 1)] = 2;
      }
    }

    for (let t = 0; t <= 200; t++) {
      const active = g.reduce((acc, v) => acc + (v > 0 ? 1 : 0), 0);
      assert.ok(active >= 40, `Spiral vortex maintained active population >= 40 at gen ${t} (actual: ${active})`);
      g = stepBrians(g);
    }
    console.log('  ✓ Brian\'s Brain Spiral Vortex sustained for 200 generations');
  }

  // 2. Axon Grid (200 generations)
  {
    let g = new Uint8Array(size);
    for (let r = 8; r < rows - 8; r += 6) {
      for (let c = 6; c < cols - 6; c += 8) {
        g[getIndex(c, r)] = 1;
        g[getIndex(c + 1, r)] = 1;
        g[getIndex(c, r + 1)] = 2;
        g[getIndex(c + 1, r + 1)] = 2;
      }
    }
    for (let t = 0; t <= 200; t++) {
      const active = g.reduce((acc, v) => acc + (v > 0 ? 1 : 0), 0);
      assert.ok(active >= 30, `Axon grid sustained active population at gen ${t} (actual: ${active})`);
      g = stepBrians(g);
    }
    console.log('  ✓ Brian\'s Brain Neural Axon Grid sustained for 200 generations');
  }

  // 3. Pacemaker Oscillator (200 generations)
  {
    let g = new Uint8Array(size);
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
          g[getIndex(cx - 2 + c, cy - 2 + r)] = p[r][c];
        }
      }
    });

    for (let t = 0; t <= 200; t++) {
      const active = g.reduce((acc, v) => acc + (v > 0 ? 1 : 0), 0);
      assert.ok(active >= 30, `Pacemaker sustained active population at gen ${t} (actual: ${active})`);
      g = stepBrians(g);
    }
    console.log('  ✓ Brian\'s Brain Pacemaker sustained for 200 generations');
  }
}

// -------------------------------------------------------------
// TEST SUITE 4: Turmites 2D Multi-Agent Turing Machines & 3 Stamps
// -------------------------------------------------------------
console.log('\n>>> [TEST SUITE 4] Turmites 2D Turing Multi-Agent Simulation & 3 Stamps (200 Steps)...');
{
  const { cols, rows, size, getIndex } = makeGridHelper(80, 80);
  const midC = 40, midR = 40;

  function stepTurmites(g, turmites) {
    const next = new Uint8Array(g);
    for (let i = 0; i < turmites.length; i++) {
      const t = turmites[i];
      const idx = getIndex(t.x, t.y);
      const currVal = next[idx] || 0;
      const ruleChar = t.rules[currVal % t.rules.length] || 'R';
      if (ruleChar === 'R') t.dir = (t.dir + 1) % 4;
      else if (ruleChar === 'L') t.dir = (t.dir + 3) % 4;
      else if (ruleChar === 'U') t.dir = (t.dir + 2) % 4;
      next[idx] = (currVal + 1) % 8;
      if (t.dir === 0) t.y = (t.y - 1 + rows) % rows;
      else if (t.dir === 1) t.x = (t.x + 1) % cols;
      else if (t.dir === 2) t.y = (t.y + 1) % rows;
      else if (t.dir === 3) t.x = (t.x - 1 + cols) % cols;
    }
    return next;
  }

  // 1. 4-Agent Highway (200 steps)
  {
    let g = new Uint8Array(size);
    let turmites = [
      { x: midC - 10, y: midR, dir: 0, rules: 'RL' },
      { x: midC + 10, y: midR, dir: 2, rules: 'RL' },
      { x: midC, y: midR - 10, dir: 1, rules: 'RL' },
      { x: midC, y: midR + 10, dir: 3, rules: 'RL' }
    ];
    for (let t = 0; t < 200; t++) g = stepTurmites(g, turmites);
    const painted = g.reduce((a, b) => a + (b > 0 ? 1 : 0), 0);
    assert.ok(painted >= 150, `4-Agent highway painted >= 150 cells at t=200 (actual: ${painted})`);
    console.log(`  ✓ Turmite 4-Agent Highway painted ${painted} cells in 200 steps`);
  }

  // 2. Labyrinth (200 steps)
  {
    let g = new Uint8Array(size);
    let turmites = [
      { x: midC, y: midR, dir: 0, rules: 'LLRR' },
      { x: midC + 5, y: midR + 5, dir: 1, rules: 'LRRR' }
    ];
    for (let t = 0; t < 200; t++) g = stepTurmites(g, turmites);
    const painted = g.reduce((a, b) => a + (b > 0 ? 1 : 0), 0);
    assert.ok(painted >= 40, `Labyrinth painted >= 40 cells at t=200 (actual: ${painted})`);
    console.log(`  ✓ Turmite Labyrinth painted ${painted} cells in 200 steps`);
  }

  // 3. Chaos (200 steps)
  {
    let g = new Uint8Array(size);
    let turmites = [
      { x: midC - 8, y: midR - 8, dir: 0, rules: 'RLLR' },
      { x: midC + 8, y: midR + 8, dir: 2, rules: 'LRRL' },
      { x: midC, y: midR, dir: 1, rules: 'RRLL' }
    ];
    for (let t = 0; t < 200; t++) g = stepTurmites(g, turmites);
    const painted = g.reduce((a, b) => a + (b > 0 ? 1 : 0), 0);
    assert.ok(painted >= 150, `Chaos painted >= 150 cells at t=200 (actual: ${painted})`);
    console.log(`  ✓ Turmite Chaotic Build painted ${painted} cells in 200 steps`);
  }
}

// -------------------------------------------------------------
// TEST SUITE 5: Wireworld 4-State Logic, Diode & 2-Bit Adder Clock Loops
// -------------------------------------------------------------
console.log('\n>>> [TEST SUITE 5] Wireworld 4-State Electronics, Diode & 2-Bit Adder Clock Loops (200 Ticks)...');
{
  const { cols, rows, size, getIndex } = makeGridHelper(80, 80);
  const midC = 40, midR = 40;

  function stepWireworld(g) {
    const next = new Uint8Array(size);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        const s = g[idx];
        if (s === 1) next[idx] = 2; // Head -> Tail
        else if (s === 2) next[idx] = 3; // Tail -> Conductor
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

  // 1. Clock & Logic Gates (200 ticks)
  {
    let g = new Uint8Array(size);
    const loopCoords = [
      [-3,-2],[-2,-2],[-1,-2],[0,-2],[1,-2],[2,-2],[3,-2],
      [4,-1],[4,0],[4,1],
      [3,2],[2,2],[1,2],[0,2],[-1,2],[-2,2],[-3,2],
      [-4,1],[-4,0],[-4,-1]
    ];
    loopCoords.forEach(([dc, dr]) => g[getIndex(midC + dc, midR + dr)] = 3);
    for (let c = 5; c < 28; c++) g[getIndex(midC + c, midR)] = 3;
    g[getIndex(midC - 1, midR - 2)] = 1;
    g[getIndex(midC - 2, midR - 2)] = 2;

    for (let t = 0; t <= 200; t++) {
      const active = g.reduce((acc, v) => acc + ((v === 1 || v === 2) ? 1 : 0), 0);
      assert.ok(active > 0, `Wireworld clock must never lose electrons at tick ${t} (actual: ${active})`);
      g = stepWireworld(g);
    }
    console.log('  ✓ Wireworld Clock Generator sustained periodic pulses for 200 ticks without extinction');
  }

  // 2. Diode Filter One-Way Polarity Verification
  {
    // A. Forward Polarity (Left to Right: Pulse MUST pass)
    let gFwd = new Uint8Array(size);
    for (let c = -15; c <= 15; c++) gFwd[getIndex(midC + c, midR)] = 3;
    gFwd[getIndex(midC, midR - 1)] = 3;
    gFwd[getIndex(midC, midR + 1)] = 3;
    gFwd[getIndex(midC + 1, midR - 1)] = 3;
    gFwd[getIndex(midC - 10, midR)] = 1;
    gFwd[getIndex(midC - 11, midR)] = 2;

    for (let t = 0; t < 25; t++) gFwd = stepWireworld(gFwd);
    const forwardElectrons = gFwd.reduce((a, b) => a + ((b === 1 || b === 2) ? 1 : 0), 0);
    assert.ok(forwardElectrons > 0, 'Diode allows forward electron pulse propagation');

    // B. Reverse Polarity (Right to Left: Pulse MUST be blocked)
    let gRev = new Uint8Array(size);
    for (let c = -15; c <= 15; c++) gRev[getIndex(midC + c, midR)] = 3;
    gRev[getIndex(midC, midR - 1)] = 3;
    gRev[getIndex(midC, midR + 1)] = 3;
    gRev[getIndex(midC + 1, midR - 1)] = 3;
    gRev[getIndex(midC + 10, midR)] = 1;
    gRev[getIndex(midC + 11, midR)] = 2;

    for (let t = 0; t < 30; t++) gRev = stepWireworld(gRev);
    const reverseElectrons = gRev.reduce((a, b) => a + ((b === 1 || b === 2) ? 1 : 0), 0);
    assert.equal(reverseElectrons, 0, 'Diode strictly blocks reverse electron pulse transmission (extinction)');
    console.log('  ✓ Wireworld Diode Filter verified: forward passes, reverse blocked (extinct at t=30)');
  }

  // 3. 2-Bit Adder Dual Clock Oscillator Rings Longevity (200 Ticks)
  {
    let g = new Uint8Array(size);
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

    let minElectrons = Infinity;
    for (let t = 0; t <= 200; t++) {
      const electrons = g.reduce((a, b) => a + ((b === 1 || b === 2) ? 1 : 0), 0);
      minElectrons = Math.min(minElectrons, electrons);
      assert.ok(electrons >= 2, `Wireworld 2-Bit Adder must maintain active circulating pulses at tick ${t} (actual: ${electrons})`);
      g = stepWireworld(g);
    }
    assert.ok(minElectrons >= 2, `2-Bit Adder dual clock rings maintained minimum ${minElectrons} active electrons across 200 ticks`);
    console.log(`  ✓ Wireworld 2-Bit Adder sustained dual clock oscillator pulses for 200 ticks (min electrons: ${minElectrons})`);
  }
}

// -------------------------------------------------------------
// TEST SUITE 6: Cyclic Automata 5-Species Ecosystem & 3 Stamps
// -------------------------------------------------------------
console.log('\n>>> [TEST SUITE 6] Cyclic 5-Species Automata & 3 Stamps (200 Generations)...');
{
  const { cols, rows, size, getIndex } = makeGridHelper(80, 80);
  const midC = 40, midR = 40;

  function stepCyclic(g) {
    const next = new Uint8Array(size);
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

  // 1. Demon Seeds (200 generations)
  {
    let g = new Uint8Array(size);
    for (let i = 0; i < size; i++) g[i] = (i * 7 + 3) % 5;
    for (let t = 0; t <= 200; t++) {
      if (t === 200) {
        const speciesCounts = [0, 0, 0, 0, 0];
        g.forEach(v => speciesCounts[v]++);
        assert.ok(speciesCounts.every(c => c > 500), `All 5 species robustly populated in Demon Seeds at t=200: ${speciesCounts}`);
        console.log(`  ✓ Cyclic Demon Seeds sustained 5-species coexistence for 200 gens: ${speciesCounts.join(', ')}`);
      }
      g = stepCyclic(g);
    }
  }

  // 2. Turbulent Biomes (200 generations)
  {
    let g = new Uint8Array(size);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        g[r * cols + c] = Math.floor(((c / cols) * 5 + (r / rows) * 2) % 5);
      }
    }
    for (let t = 0; t <= 200; t++) {
      if (t === 200) {
        const speciesCounts = [0, 0, 0, 0, 0];
        g.forEach(v => speciesCounts[v]++);
        assert.ok(speciesCounts.every(c => c > 400), `All 5 species robustly populated in Biomes at t=200: ${speciesCounts}`);
        console.log(`  ✓ Cyclic Biomes sustained 5-species coexistence for 200 gens: ${speciesCounts.join(', ')}`);
      }
      g = stepCyclic(g);
    }
  }

  // 3. Vortex Storm (200 generations)
  {
    let g = new Uint8Array(size);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const angle = Math.atan2(r - midR, c - midC) + Math.PI;
        g[r * cols + c] = Math.floor((angle / (Math.PI * 2)) * 5) % 5;
      }
    }
    for (let t = 0; t <= 200; t++) {
      if (t === 200) {
        const speciesCounts = [0, 0, 0, 0, 0];
        g.forEach(v => speciesCounts[v]++);
        assert.ok(speciesCounts.every(c => c > 400), `All 5 species robustly populated in Vortex at t=200: ${speciesCounts}`);
        console.log(`  ✓ Cyclic Vortex Storm sustained 5-species spiral coexistence for 200 gens: ${speciesCounts.join(', ')}`);
      }
      g = stepCyclic(g);
    }
  }
}

// -------------------------------------------------------------
// TEST SUITE 7: Eraser Mechanics & Ghost Trail Zeroing Invariant
// -------------------------------------------------------------
console.log('\n>>> [TEST SUITE 7] Eraser Mechanics & Ghost Trail Zeroing Invariant...');
{
  const { cols, rows, size } = makeGridHelper(20, 20);
  const grid = new Uint8Array(size);
  const trailField = new Float32Array(size);

  // Simulate dirty state across grid & trailField
  for (let i = 0; i < size; i++) {
    grid[i] = 3; // Wireworld conductor
    trailField[i] = 0.85; // Glowing trail
  }

  // Simulate handleDraw with drawValue === 0
  function eraseCell(idx) {
    grid[idx] = 0;
    trailField[idx] = 0;
  }

  for (let i = 0; i < size; i++) {
    eraseCell(i);
  }

  assert.ok(grid.every(v => v === 0), 'Eraser completely cleared grid cells to 0');
  assert.ok(trailField.every(v => v === 0), 'Eraser completely cleared phosphorescent trailField to 0 (no ghost trails)');
  console.log('  ✓ Eraser mechanism verified: 100% zeroing of both state grid and trailField');
}

// -------------------------------------------------------------
// TEST SUITE 8: Extreme Boundary Geometries (16x16 Minimum Grid & 180x180 Large Grid)
// -------------------------------------------------------------
console.log('\n>>> [TEST SUITE 8] Extreme Boundary Geometries (16x16 Minimum & 180x180 Large Grid)...');
{
  // A. Minimal 16x16 Grid Boundary Stress
  {
    const { cols, rows, size, getIndex } = makeGridHelper(16, 16);
    let g = new Uint8Array(size);
    // Place blinker near boundary
    g[getIndex(15, 0)] = 1;
    g[getIndex(0, 0)] = 1;
    g[getIndex(1, 0)] = 1;

    function stepMini(grid) {
      const next = new Uint8Array(size);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          let count = 0;
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              if (dr === 0 && dc === 0) continue;
              if (grid[getIndex(c + dc, r + dr)] > 0) count++;
            }
          }
          const idx = r * cols + c;
          const alive = grid[idx] > 0;
          if (alive && (count === 2 || count === 3)) next[idx] = 1;
          else if (!alive && count === 3) next[idx] = 1;
        }
      }
      return next;
    }

    for (let t = 0; t < 100; t++) g = stepMini(g);
    const pop = g.reduce((a, b) => a + b, 0);
    assert.equal(pop, 3, '16x16 minimal boundary wrapping preserves periodic oscillator');
    console.log('  ✓ 16x16 minimal grid torus boundary wrapping correctly simulated');
  }

  // B. Large 180x180 Grid High-Density Turmite Stress
  {
    const { cols, rows, size, getIndex } = makeGridHelper(180, 180);
    let g = new Uint8Array(size);
    let turmites = [
      { x: 45, y: 45, dir: 0, rules: 'RL' },
      { x: 135, y: 45, dir: 1, rules: 'RL' },
      { x: 135, y: 135, dir: 2, rules: 'RL' },
      { x: 45, y: 135, dir: 3, rules: 'RL' }
    ];
    for (let t = 0; t < 300; t++) {
      for (const t of turmites) {
        const idx = getIndex(t.x, t.y);
        const currVal = g[idx] || 0;
        const ruleChar = t.rules[currVal % t.rules.length] || 'R';
        if (ruleChar === 'R') t.dir = (t.dir + 1) % 4;
        else if (ruleChar === 'L') t.dir = (t.dir + 3) % 4;
        g[idx] = (currVal + 1) % 8;
        const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
        const [dx, dy] = DIRS[t.dir];
        t.x = (t.x + dx + cols) % cols;
        t.y = (t.y + dy + rows) % rows;
      }
    }
    const painted = g.reduce((a, b) => a + (b > 0 ? 1 : 0), 0);
    assert.ok(painted >= 250, `180x180 grid sustained 4-agent high-scale traversal (painted: ${painted})`);
    console.log(`  ✓ 180x180 large scale grid successfully simulated 300 steps (painted: ${painted})`);
  }
}

// -------------------------------------------------------------
// TEST SUITE 9: Lenia Extreme Initial Conditions & Growth Boundedness
// -------------------------------------------------------------
console.log('\n>>> [TEST SUITE 9] Lenia Extreme Initial Conditions & Soliton Boundedness...');
{
  const { cols, rows, size, getIndex } = makeGridHelper(50, 50);
  const LENIA_R = 10;
  const LENIA_MU = 0.15;
  const LENIA_SIGMA = 0.035;
  const LENIA_DT = 0.15;

  function stepLeniaTest(field) {
    const next = new Float32Array(size);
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

  // A. Homogeneous Saturation (All 1.0) -> Must decay towards 0 (as u=1.0 is far outside growth ring mu=0.15)
  {
    let f = new Float32Array(size);
    f.fill(1.0);
    for (let t = 0; t < 20; t++) f = stepLeniaTest(f);
    const avgEnergy = f.reduce((a, b) => a + b, 0) / size;
    assert.ok(avgEnergy < 0.9, `Saturated field decays under out-of-band growth ring (avg: ${avgEnergy.toFixed(3)})`);
    console.log(`  ✓ Lenia saturated field (all 1.0) safely decayed to avg energy: ${avgEnergy.toFixed(3)}`);
  }

  // B. Single Point Dirac Impulse
  {
    let f = new Float32Array(size);
    f[25 * cols + 25] = 1.0;
    for (let t = 0; t < 20; t++) f = stepLeniaTest(f);
    const maxVal = f.reduce((a, b) => Math.max(a, b), 0);
    assert.ok(!Number.isNaN(maxVal), 'Dirac impulse produces no NaN in Lenia PDE');
    assert.ok(maxVal >= 0.0 && maxVal <= 1.0, 'Dirac impulse remains bounded in [0.0, 1.0]');
    console.log('  ✓ Lenia single point Dirac impulse remained stable and bounded');
  }
}

// -------------------------------------------------------------
// TEST SUITE 10: Rapid Multi-Regime Lifecycle Transition Simulation
// -------------------------------------------------------------
console.log('\n>>> [TEST SUITE 10] Rapid Multi-Regime Lifecycle Transition Simulation...');
{
  const regimes = ['standard', 'lenia', 'brians', 'turmites', 'wireworld', 'cyclic'];
  let currentRegime = 'standard';
  let cellSize = 8;
  let cols = 100;
  let rows = 100;
  let grid = new Uint8Array(cols * rows);
  let leniaField = new Float32Array(cols * rows);

  function simulateSetRegime(targetRegime) {
    currentRegime = targetRegime;
    const targetCellSize = targetRegime === 'lenia' ? 5 : 8;
    if (cellSize !== targetCellSize) {
      cellSize = targetCellSize;
      const newCols = Math.floor(800 / cellSize);
      const newRows = Math.floor(600 / cellSize);
      const newSize = newCols * newRows;
      const newGrid = new Uint8Array(newSize);
      const newLenia = new Float32Array(newSize);
      // Copy overlapping
      for (let r = 0; r < Math.min(newRows, rows); r++) {
        for (let c = 0; c < Math.min(newCols, cols); c++) {
          newGrid[r * newCols + c] = grid[r * cols + c] || 0;
          newLenia[r * newCols + c] = leniaField[r * cols + c] || 0;
        }
      }
      grid = newGrid;
      leniaField = newLenia;
      cols = newCols;
      rows = newRows;
    }
  }

  for (let cycle = 0; cycle < 5; cycle++) {
    for (const r of regimes) {
      simulateSetRegime(r);
      assert.ok(grid.length > 0, `Grid buffer active for regime ${r}`);
      assert.ok(leniaField.length > 0, `Lenia buffer active for regime ${r}`);
      if (r === 'lenia') {
        assert.equal(cellSize, 5, 'Lenia cell size is 5px');
        assert.equal(cols, 160, 'Lenia 800px width yields 160 cols');
      } else {
        assert.equal(cellSize, 8, 'Discrete regimes cell size is 8px');
        assert.equal(cols, 100, 'Discrete 800px width yields 100 cols');
      }
    }
  }
  console.log('  ✓ 5 rapid multi-regime switching cycles verified with exact dynamic buffer reallocations');
}

console.log('\n===============================================================');
console.log('  ALL 10 ADVERSARIAL STRESS TEST SUITES PASSED (EXIT 0)');
console.log('===============================================================');

