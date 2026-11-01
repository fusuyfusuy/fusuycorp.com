/**
 * Pure Functional Core for the Abelian Sandpile Model (Bak-Tang-Wiesenfeld).
 * - Implements discrete toppling operator on contiguous Int32Array grids.
 * - Supports dissipative open boundaries (required for self-organized criticality)
 *   as well as toroidal boundary conditions.
 * - Zero DOM / zero window dependencies. Pure Node-erasable TypeScript.
 */

export interface SandpileStepResult {
  toppledSites: number;
  boundaryDissipated: number;
}

/**
 * Executes a single parallel synchronous toppling step of the Abelian Sandpile.
 * Sites with z >= 4 distribute 1 grain to each of their 4 orthogonal neighbors.
 * Grains falling off boundary dissipate when openBoundary is true.
 */
export function stepSandpileTopple(
  grid: Int32Array,
  nextGrid: Int32Array,
  cols: number,
  rows: number,
  openBoundary = true
): SandpileStepResult {
  nextGrid.fill(0);
  let toppledSites = 0;
  let boundaryDissipated = 0;

  for (let y = 0; y < rows; y++) {
    const rowOffset = y * cols;
    for (let x = 0; x < cols; x++) {
      const idx = rowOffset + x;
      const num = grid[idx];

      if (num < 4) {
        nextGrid[idx] += num;
      } else {
        const count = Math.floor(num / 4);
        toppledSites++;
        nextGrid[idx] += num - count * 4;

        // Up
        if (y > 0) {
          nextGrid[(y - 1) * cols + x] += count;
        } else if (openBoundary) {
          boundaryDissipated += count;
        } else {
          nextGrid[(rows - 1) * cols + x] += count;
        }

        // Down
        if (y < rows - 1) {
          nextGrid[(y + 1) * cols + x] += count;
        } else if (openBoundary) {
          boundaryDissipated += count;
        } else {
          nextGrid[x] += count;
        }

        // Left
        if (x > 0) {
          nextGrid[rowOffset + (x - 1)] += count;
        } else if (openBoundary) {
          boundaryDissipated += count;
        } else {
          nextGrid[rowOffset + (cols - 1)] += count;
        }

        // Right
        if (x < cols - 1) {
          nextGrid[rowOffset + (x + 1)] += count;
        } else if (openBoundary) {
          boundaryDissipated += count;
        } else {
          nextGrid[rowOffset] += count;
        }
      }
    }
  }

  return { toppledSites, boundaryDissipated };
}

/**
 * Seeds canonical BTW sandpile configurations.
 */
export function seedSandpilePreset(
  grid: Int32Array,
  cols: number,
  rows: number,
  preset: 'tower' | 'maxStable' | 'corners' | 'diamond'
): void {
  grid.fill(0);
  const midX = Math.floor(cols / 2);
  const midY = Math.floor(rows / 2);

  if (preset === 'tower') {
    // Single massive central singularity (fractal avalanche source)
    grid[midY * cols + midX] = 60000;
  } else if (preset === 'maxStable') {
    // Maximum stable state: all cells = 3 (one drop triggers system-wide avalanche)
    grid.fill(3);
  } else if (preset === 'corners') {
    // 4 balanced corner towers that collide at the center
    const offset = Math.max(2, Math.floor(Math.min(cols, rows) * 0.15));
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
            grid[gy * cols + gx] = 3;
          }
        }
      }
    }
    grid[midY * cols + midX] = 8000;
  }
}

/**
 * Predefined brutalist color tables for high-contrast rendering.
 * Indexed by grain count: 0, 1, 2, 3, >= 4.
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
    [0, 240, 255],    // 3: High-voltage cyan
    [255, 255, 255]   // 4+: Saturated white
  ]
};

/**
 * Maps grain heights 0, 1, 2, 3, >= 4 to Uint8ClampedArray RGBA pixels.
 */
export function renderSandpileToRgba(
  grid: Int32Array,
  rgbaOut: Uint8ClampedArray,
  paletteId = 0
): void {
  const pal = PALETTES[paletteId] || PALETTES[0];
  const len = grid.length;

  for (let i = 0; i < len; i++) {
    const val = grid[i];
    const colorIdx = val <= 0 ? 0 : val === 1 ? 1 : val === 2 ? 2 : val === 3 ? 3 : 4;
    const c = pal[colorIdx];
    const pIdx = i * 4;
    rgbaOut[pIdx] = c[0];
    rgbaOut[pIdx + 1] = c[1];
    rgbaOut[pIdx + 2] = c[2];
    rgbaOut[pIdx + 3] = 255;
  }
}
