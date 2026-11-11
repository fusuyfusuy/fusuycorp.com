/**
 * Pure Functional Core for the Abelian Sandpile Model (Bak-Tang-Wiesenfeld).
 * - Implements discrete toppling operator on contiguous Int32Array grids.
 * - Supports Von Neumann (4-neighbor), Hexagonal (6-neighbor), and Moore (8-neighbor) lattice topologies.
 * - Supports Creutz Identity Element I = (6 - (6)_stable)_stable and Abelian group addition A (+) B.
 * - Supports SOC power-law log-log histogram P(s) ~ s^-tau and impermeable barrier walls (-1).
 * - Supports dissipative open boundaries (required for self-organized criticality)
 *   as well as toroidal boundary conditions.
 * - Zero DOM / zero window dependencies. Pure Node-erasable TypeScript.
 */

export type LatticeTopology = 'vonNeumann' | 'moore' | 'hexagonal';

export const WALL_CELL = -1;
export const MAX_SANDPILE_GRAINS = 0x3fffffff;

function addGrainsClamped(cur: number, delta: number): number {
  const sum = cur + delta;
  return sum > MAX_SANDPILE_GRAINS ? MAX_SANDPILE_GRAINS : sum;
}

export interface SandpileStepResult {
  toppledSites: number;
  boundaryDissipated: number;
}

export function getTopologyThreshold(topology: LatticeTopology = 'vonNeumann'): number {
  if (topology === 'moore') return 8;
  if (topology === 'hexagonal') return 6;
  return 4;
}

const HEX_DX = [-1, 1, 0, 0, 1, -1];
const HEX_DY = [0, 0, -1, 1, -1, 1];

const MOORE_DX = [-1, 0, 1, -1, 1, -1, 0, 1];
const MOORE_DY = [-1, -1, -1, 0, 0, 1, 1, 1];

/**
 * Executes a single parallel synchronous toppling step of the Abelian Sandpile.
 * Sites with z >= z_c distribute 1 grain to each of their lattice neighbors.
 * Cells marked with WALL_CELL (-1) act as impermeable barriers.
 * Grains falling off boundary dissipate when openBoundary is true.
 */
export function stepSandpileTopple(
  grid: Int32Array,
  nextGrid: Int32Array,
  cols: number,
  rows: number,
  openBoundary = true,
  topology: LatticeTopology = 'vonNeumann'
): SandpileStepResult {
  if (!Number.isFinite(cols) || !Number.isFinite(rows)) {
    return { toppledSites: 0, boundaryDissipated: 0 };
  }
  cols = Math.floor(cols);
  rows = Math.floor(rows);
  const total = cols * rows;
  if (cols <= 0 || rows <= 0 || grid.length < total || nextGrid.length < total) {
    return { toppledSites: 0, boundaryDissipated: 0 };
  }
  nextGrid.fill(0, 0, total);
  let toppledSites = 0;
  let boundaryDissipated = 0;
  const threshold = getTopologyThreshold(topology);

  // Preserve wall cells first so neighbors can detect them
  for (let i = 0; i < total; i++) {
    if (grid[i] === WALL_CELL) {
      nextGrid[i] = WALL_CELL;
    }
  }

  if (topology === 'vonNeumann') {
    for (let y = 0; y < rows; y++) {
      const rowOffset = y * cols;
      for (let x = 0; x < cols; x++) {
        const idx = rowOffset + x;
        const rawNum = grid[idx];
        if (rawNum === WALL_CELL) continue;
        const num = rawNum > MAX_SANDPILE_GRAINS ? MAX_SANDPILE_GRAINS : rawNum < 0 ? 0 : rawNum;

        if (num < 4) {
          nextGrid[idx] = addGrainsClamped(nextGrid[idx], num);
        } else {
          const count = num >> 2;
          toppledSites++;
          nextGrid[idx] = addGrainsClamped(nextGrid[idx], num - (count << 2));

          // Up
          if (y > 0) {
            const nIdx = (y - 1) * cols + x;
            if (grid[nIdx] === WALL_CELL) boundaryDissipated += count;
            else nextGrid[nIdx] = addGrainsClamped(nextGrid[nIdx], count);
          } else if (openBoundary) {
            boundaryDissipated += count;
          } else {
            const nIdx = (rows - 1) * cols + x;
            if (grid[nIdx] !== WALL_CELL) nextGrid[nIdx] = addGrainsClamped(nextGrid[nIdx], count);
          }

          // Down
          if (y < rows - 1) {
            const nIdx = (y + 1) * cols + x;
            if (grid[nIdx] === WALL_CELL) boundaryDissipated += count;
            else nextGrid[nIdx] = addGrainsClamped(nextGrid[nIdx], count);
          } else if (openBoundary) {
            boundaryDissipated += count;
          } else {
            const nIdx = x;
            if (grid[nIdx] !== WALL_CELL) nextGrid[nIdx] = addGrainsClamped(nextGrid[nIdx], count);
          }

          // Left
          if (x > 0) {
            const nIdx = rowOffset + (x - 1);
            if (grid[nIdx] === WALL_CELL) boundaryDissipated += count;
            else nextGrid[nIdx] = addGrainsClamped(nextGrid[nIdx], count);
          } else if (openBoundary) {
            boundaryDissipated += count;
          } else {
            const nIdx = rowOffset + (cols - 1);
            if (grid[nIdx] !== WALL_CELL) nextGrid[nIdx] = addGrainsClamped(nextGrid[nIdx], count);
          }

          // Right
          if (x < cols - 1) {
            const nIdx = rowOffset + (x + 1);
            if (grid[nIdx] === WALL_CELL) boundaryDissipated += count;
            else nextGrid[nIdx] = addGrainsClamped(nextGrid[nIdx], count);
          } else if (openBoundary) {
            boundaryDissipated += count;
          } else {
            const nIdx = rowOffset;
            if (grid[nIdx] !== WALL_CELL) nextGrid[nIdx] = addGrainsClamped(nextGrid[nIdx], count);
          }
        }
      }
    }
    return { toppledSites, boundaryDissipated };
  }

  const dxArr = topology === 'moore' ? MOORE_DX : HEX_DX;
  const dyArr = topology === 'moore' ? MOORE_DY : HEX_DY;
  const deg = dxArr.length;

  for (let y = 0; y < rows; y++) {
    const rowOffset = y * cols;
    for (let x = 0; x < cols; x++) {
      const idx = rowOffset + x;
      const rawNum = grid[idx];
      if (rawNum === WALL_CELL) continue;
      const num = rawNum > MAX_SANDPILE_GRAINS ? MAX_SANDPILE_GRAINS : rawNum < 0 ? 0 : rawNum;

      if (num < threshold) {
        nextGrid[idx] = addGrainsClamped(nextGrid[idx], num);
      } else {
        const count = Math.floor(num / threshold);
        toppledSites++;
        nextGrid[idx] = addGrainsClamped(nextGrid[idx], num - count * threshold);

        for (let k = 0; k < deg; k++) {
          let nx = x + dxArr[k];
          let ny = y + dyArr[k];
          if (nx >= 0 && nx < cols && ny >= 0 && ny < rows) {
            const nIdx = ny * cols + nx;
            if (grid[nIdx] === WALL_CELL) {
              boundaryDissipated += count;
            } else {
              nextGrid[nIdx] = addGrainsClamped(nextGrid[nIdx], count);
            }
          } else if (openBoundary) {
            boundaryDissipated += count;
          } else {
            nx = (nx + cols) % cols;
            ny = (ny + rows) % rows;
            const nIdx = ny * cols + nx;
            if (grid[nIdx] !== WALL_CELL) {
              nextGrid[nIdx] = addGrainsClamped(nextGrid[nIdx], count);
            }
          }
        }
      }
    }
  }

  return { toppledSites, boundaryDissipated };
}

/**
 * Exploits the Abelian commutativity of the toppling operator to relax a grid
 * in-place via Gauss-Seidel sweeps to its unique stable fixed point (g)_stable.
 */
export function stabilizeSandpileInPlace(
  grid: Int32Array,
  cols: number,
  rows: number,
  topology: LatticeTopology = 'vonNeumann',
  maxSteps = 12000
): number {
  if (!Number.isFinite(cols) || !Number.isFinite(rows)) return 0;
  cols = Math.floor(cols);
  rows = Math.floor(rows);
  if (cols <= 0 || rows <= 0 || grid.length < cols * rows) return 0;
  const safeMaxSteps = Number.isFinite(maxSteps) ? Math.max(0, Math.min(200000, Math.floor(maxSteps))) : 12000;
  const threshold = getTopologyThreshold(topology);
  let steps = 0;

  if (topology === 'vonNeumann') {
    while (steps < safeMaxSteps) {
      let active = 0;
      for (let y = 0; y < rows; y++) {
        const rowOffset = y * cols;
        for (let x = 0; x < cols; x++) {
          const idx = rowOffset + x;
          const rawV = grid[idx];
          if (rawV >= 4) {
            const v = rawV > MAX_SANDPILE_GRAINS ? MAX_SANDPILE_GRAINS : rawV;
            const c = v >> 2;
            active++;
            grid[idx] = v - (c << 2);
            if (y > 0 && grid[idx - cols] !== WALL_CELL) grid[idx - cols] = addGrainsClamped(grid[idx - cols], c);
            if (y < rows - 1 && grid[idx + cols] !== WALL_CELL) grid[idx + cols] = addGrainsClamped(grid[idx + cols], c);
            if (x > 0 && grid[idx - 1] !== WALL_CELL) grid[idx - 1] = addGrainsClamped(grid[idx - 1], c);
            if (x < cols - 1 && grid[idx + 1] !== WALL_CELL) grid[idx + 1] = addGrainsClamped(grid[idx + 1], c);
          }
        }
      }
      steps++;
      if (active === 0) break;
    }
    return steps;
  }

  const dxArr = topology === 'moore' ? MOORE_DX : HEX_DX;
  const dyArr = topology === 'moore' ? MOORE_DY : HEX_DY;
  const deg = dxArr.length;

  while (steps < safeMaxSteps) {
    let active = 0;
    for (let y = 0; y < rows; y++) {
      const rowOffset = y * cols;
      for (let x = 0; x < cols; x++) {
        const idx = rowOffset + x;
        const rawV = grid[idx];
        if (rawV >= threshold) {
          const v = rawV > MAX_SANDPILE_GRAINS ? MAX_SANDPILE_GRAINS : rawV;
          const c = Math.floor(v / threshold);
          active++;
          grid[idx] = v - c * threshold;
          for (let k = 0; k < deg; k++) {
            const nx = x + dxArr[k];
            const ny = y + dyArr[k];
            if (nx >= 0 && nx < cols && ny >= 0 && ny < rows) {
              const nIdx = ny * cols + nx;
              if (grid[nIdx] !== WALL_CELL) grid[nIdx] = addGrainsClamped(grid[nIdx], c);
            }
          }
        }
      }
    }
    steps++;
    if (active === 0) break;
  }
  return steps;
}

/**
 * Computes the exact Creutz Identity Element of the Abelian Sandpile Group:
 *   I = (2*z_max - (2*z_max)_stable)_stable
 * For the standard 4-neighbor Von Neumann lattice (z_max = 3):
 *   I = (6 - (6)_stable)_stable
 * Uses 4-fold quadrant symmetry acceleration when applicable on large even Von Neumann grids.
 */
export function computeIdentitySandpile(
  grid: Int32Array,
  cols: number,
  rows: number,
  topology: LatticeTopology = 'vonNeumann',
  maxSteps = 10000
): void {
  if (!Number.isFinite(cols) || !Number.isFinite(rows)) return;
  cols = Math.floor(cols);
  rows = Math.floor(rows);
  if (cols <= 0 || rows <= 0 || grid.length < cols * rows) return;
  const safeMaxSteps = Number.isFinite(maxSteps) ? Math.max(0, Math.min(200000, Math.floor(maxSteps))) : 10000;
  const total = cols * rows;
  const threshold = getTopologyThreshold(topology);
  const twoZMax = 2 * (threshold - 1); // 6 for vonNeumann, 10 for hexagonal, 14 for moore

  let hasWalls = false;
  for (let i = 0; i < total; i++) {
    if (grid[i] === WALL_CELL) {
      hasWalls = true;
      break;
    }
  }

  // Fast quadrant-symmetric solver for even-sized Von Neumann grids without walls
  if (!hasWalls && topology === 'vonNeumann' && (cols & 1) === 0 && (rows & 1) === 0) {
    const hw = cols >> 1;
    const hh = rows >> 1;
    const q = new Int32Array(hw * hh).fill(twoZMax);

    const relaxQuad = () => {
      let s = 0;
      while (s < safeMaxSteps) {
        let active = 0;
        for (let y = 0; y < hh; y++) {
          const r = y * hw;
          for (let x = 0; x < hw; x++) {
            const i = r + x;
            const v = q[i];
            if (v >= 4) {
              const c = v >> 2;
              active++;
              q[i] = v - (c << 2);
              if (y > 0) q[i - hw] += c;
              if (y < hh - 1) q[i + hw] += c;
              else q[i] += c; // mirror across horizontal midline
              if (x > 0) q[i - 1] += c;
              if (x < hw - 1) q[i + 1] += c;
              else q[i] += c; // mirror across vertical midline
            }
          }
        }
        s++;
        if (active === 0) break;
      }
    };

    // Phase 1: (6)_stable
    relaxQuad();
    // Dual complement: 6 - (6)_stable
    for (let i = 0; i < q.length; i++) {
      q[i] = twoZMax - q[i];
    }
    // Phase 2: (6 - (6)_stable)_stable
    relaxQuad();

    // Unfold 4-fold symmetry into full grid
    for (let y = 0; y < hh; y++) {
      const my = rows - 1 - y;
      for (let x = 0; x < hw; x++) {
        const mx = cols - 1 - x;
        const val = q[y * hw + x];
        grid[y * cols + x] = val;
        grid[y * cols + mx] = val;
        grid[my * cols + x] = val;
        grid[my * cols + mx] = val;
      }
    }
    return;
  }

  // General solver for arbitrary dimensions / topologies
  for (let i = 0; i < total; i++) {
    if (grid[i] !== WALL_CELL) {
      grid[i] = twoZMax;
    }
  }
  stabilizeSandpileInPlace(grid, cols, rows, topology, safeMaxSteps);
  for (let i = 0; i < total; i++) {
    if (grid[i] !== WALL_CELL) {
      grid[i] = twoZMax - grid[i];
    }
  }
  stabilizeSandpileInPlace(grid, cols, rows, topology, safeMaxSteps);
}

/**
 * Performs Abelian group addition A (+) B = (A + B)_stable.
 * When stabilize is false, writes the unrelaxed sum A + B into outGrid so callers can animate relaxation.
 */
export function addSandpilesAbelian(
  gridA: Int32Array,
  gridB: Int32Array,
  outGrid: Int32Array,
  cols: number,
  rows: number,
  topology: LatticeTopology = 'vonNeumann',
  stabilize = true,
  maxSteps = 10000
): void {
  const hasValidDims = Number.isFinite(cols) && Number.isFinite(rows) && Math.floor(cols) > 0 && Math.floor(rows) > 0;
  const c = hasValidDims ? Math.floor(cols) : 0;
  const r = hasValidDims ? Math.floor(rows) : 0;
  const len = hasValidDims
    ? Math.min(c * r, gridA.length, gridB.length, outGrid.length)
    : Math.min(gridA.length, gridB.length, outGrid.length);
  for (let i = 0; i < len; i++) {
    if (gridA[i] === WALL_CELL || gridB[i] === WALL_CELL) {
      outGrid[i] = WALL_CELL;
    } else {
      outGrid[i] = addGrainsClamped(Math.max(0, gridA[i]), Math.max(0, gridB[i]));
    }
  }
  if (stabilize && hasValidDims) {
    stabilizeSandpileInPlace(outGrid, c, r, topology, maxSteps);
  }
}

/**
 * Records a completed cascade size s (number of topplings) into a logarithmic histogram
 * and estimates the SOC power-law scaling exponent tau where P(s) ~ s^(-tau).
 */
export function recordCascadeSize(histogramBins: Float32Array, cascadeSize: number): void {
  if (!Number.isFinite(cascadeSize) || cascadeSize <= 0 || histogramBins.length === 0) return;
  const logS = Math.log10(cascadeSize);
  // Map log10(s) in [0, 5.5] across histogramBins.length
  const norm = Math.min(0.999, Math.max(0, logS / 5.5));
  const bin = Math.floor(norm * histogramBins.length);
  histogramBins[bin] += 1;
}

export function estimatePowerLawTau(histogramBins: Float32Array): number {
  let n = 0;
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  const numBins = histogramBins.length;

  for (let b = 0; b < numBins; b++) {
    const count = histogramBins[b];
    if (Number.isFinite(count) && count > 0) {
      const logS = ((b + 0.5) / numBins) * 5.5;
      // Normalize by logarithmic bin width (s_bin ~ 10^logS)
      const logP = Math.log10(count) - logS * 0.35;
      sumX += logS;
      sumY += logP;
      sumXY += logS * logP;
      sumXX += logS * logS;
      n++;
    }
  }

  if (n < 3) return 1.22; // Theoretical 2D BTW exponent ~ 1.22
  const denom = n * sumXX - sumX * sumX;
  if (Math.abs(denom) < 1e-6) return 1.22;
  const slope = (n * sumXY - sumX * sumY) / denom;
  const tau = Math.max(0.5, Math.min(2.8, -slope));
  return Number.isFinite(tau) ? tau : 1.22;
}

/**
 * Seeds canonical BTW sandpile configurations.
 */
export function seedSandpilePreset(
  grid: Int32Array,
  cols: number,
  rows: number,
  preset: 'tower' | 'maxStable' | 'corners' | 'diamond' | 'identity',
  topology: LatticeTopology = 'vonNeumann'
): void {
  if (!Number.isFinite(cols) || !Number.isFinite(rows)) return;
  cols = Math.floor(cols);
  rows = Math.floor(rows);
  if (cols <= 0 || rows <= 0 || grid.length < cols * rows) return;
  grid.fill(0, 0, cols * rows);
  const midX = Math.floor(cols / 2);
  const midY = Math.floor(rows / 2);
  const maxStableVal = getTopologyThreshold(topology) - 1;

  if (preset === 'tower') {
    // Single massive central singularity (fractal cascade source)
    grid[midY * cols + midX] = 60000;
  } else if (preset === 'maxStable') {
    // Maximum stable state: all cells = z_c - 1 (one drop triggers system-wide cascade)
    grid.fill(maxStableVal, 0, cols * rows);
  } else if (preset === 'corners') {
    // 4 balanced corner towers that collide at the center
    const minDim = Math.min(cols, rows);
    const offset = Math.min(Math.max(0, minDim - 1), minDim >= 5 ? Math.max(2, Math.floor(minDim * 0.15)) : 0);
    const grainCount = 15000;
    grid[offset * cols + offset] = grainCount;
    grid[offset * cols + (cols - 1 - offset)] = grainCount;
    grid[(rows - 1 - offset) * cols + offset] = grainCount;
    grid[(rows - 1 - offset) * cols + (cols - 1 - offset)] = grainCount;
  } else if (preset === 'diamond') {
    // Rhombic diamond seed of stable grains with central impulse
    const rad = Math.floor(Math.min(cols, rows) * 0.25);
    for (let dy = -rad; dy <= rad; dy++) {
      for (let dx = -rad; dx <= rad; dx++) {
        if (Math.abs(dx) + Math.abs(dy) <= rad) {
          const gx = midX + dx;
          const gy = midY + dy;
          if (gx >= 0 && gx < cols && gy >= 0 && gy < rows) {
            grid[gy * cols + gx] = maxStableVal;
          }
        }
      }
    }
    grid[midY * cols + midX] = 8000;
  } else if (preset === 'identity') {
    computeIdentitySandpile(grid, cols, rows, topology);
  }
}

/**
 * Predefined brutalist color tables for high-contrast rendering.
 * Indexed by normalized grain level: 0, 1, 2, 3, >= 4 (toppling flash).
 */
const PALETTES: Record<number, number[][]> = {
  // 0: Neon (Default cyber aesthetic)
  0: [
    [5, 6, 8],        // 0: Void black
    [0, 240, 255],    // 1: Cyan
    [255, 42, 133],   // 2: Pink
    [255, 230, 0],    // 3: Yellow
    [255, 255, 255]   // 4+: Critical white
  ],
  // 1: Fire (Thermal energy gradient)
  1: [
    [10, 0, 2],       // 0: Dark ember
    [180, 20, 0],     // 1: Deep red
    [255, 120, 0],    // 2: Orange
    [255, 240, 40],   // 3: Bright yellow
    [255, 255, 255]   // 4+: White heat
  ],
  // 2: Cyber / Matrix (Terminal phosphors)
  2: [
    [2, 8, 4],        // 0: Terminal black
    [10, 80, 30],     // 1: Dark phosphor
    [16, 185, 129],   // 2: Bright emerald
    [163, 230, 53],   // 3: Acid lime
    [255, 255, 255]   // 4+: Saturated white
  ]
};

/**
 * Maps grain heights and wall barriers (-1) to Uint8ClampedArray RGBA pixels.
 */
export function renderSandpileToRgba(
  grid: Int32Array,
  rgbaOut: Uint8ClampedArray,
  paletteId = 0,
  topology: LatticeTopology = 'vonNeumann'
): void {
  const pal = PALETTES[paletteId] || PALETTES[0];
  const threshold = getTopologyThreshold(topology);
  const maxStable = threshold - 1;
  const len = Math.min(grid.length, rgbaOut.length >>> 2);

  for (let i = 0; i < len; i++) {
    const val = grid[i];
    const pIdx = i * 4;
    if (val === WALL_CELL) {
      rgbaOut[pIdx] = 90;
      rgbaOut[pIdx + 1] = 98;
      rgbaOut[pIdx + 2] = 115;
      rgbaOut[pIdx + 3] = 255;
      continue;
    }
    let colorIdx = 0;
    if (val <= 0) {
      colorIdx = 0;
    } else if (val >= threshold) {
      colorIdx = 4;
    } else if (maxStable === 3) {
      colorIdx = val;
    } else {
      colorIdx = Math.min(3, Math.max(1, Math.ceil((val / maxStable) * 3)));
    }
    const c = pal[colorIdx];
    rgbaOut[pIdx] = c[0];
    rgbaOut[pIdx + 1] = c[1];
    rgbaOut[pIdx + 2] = c[2];
    rgbaOut[pIdx + 3] = 255;
  }
}
