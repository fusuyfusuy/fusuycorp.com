/**
 * Pure Functional Core for Langton's Ant & Multi-Color Turmite Automata.
 * - Simulates 2D discrete grid navigation with emergent highways and order-out-of-chaos.
 * - Supports arbitrary multi-color rulesets ('RL', 'RLR', 'LLRR', 'RRLLLRLLLRRR').
 * - Zero DOM / zero window dependencies. Pure Node-erasable TypeScript.
 */

export interface AntAgent {
  x: number;
  y: number;
  dir: number; // 0=Up, 1=Right, 2=Down, 3=Left
  color?: string;
}

/**
 * Parses a string of 'L' and 'R' instructions into a Uint8Array of turns.
 * 0 = Turn Left (counter-clockwise), 1 = Turn Right (clockwise).
 */
export function parseTurmiteRule(ruleStr: string): Uint8Array {
  const sanitized = (ruleStr || '').toUpperCase().replace(/[^LR]/g, '');
  const activeStr = sanitized.length >= 2 ? sanitized : 'RL';
  const out = new Uint8Array(activeStr.length);
  for (let i = 0; i < activeStr.length; i++) {
    out[i] = activeStr[i] === 'R' ? 1 : 0;
  }
  return out;
}

/**
 * Advances all ants toroidally through the grid for `stepsPerBatch` steps.
 * In each step:
 * 1. Read cell state under ant.
 * 2. Turn 90 deg clockwise (R) or counter-clockwise (L) based on ruleTurns[state % ruleTurns.length].
 * 3. Increment cell state: (state + 1) % ruleTurns.length.
 * 4. Move forward one cell with toroidal boundary wrapping.
 * Returns the total number of agent step transitions executed.
 */
export function stepLangtonsAnts(
  grid: Uint8Array,
  cols: number,
  rows: number,
  ants: AntAgent[],
  ruleTurns: Uint8Array,
  stepsPerBatch: number
): number {
  const numRules = ruleTurns.length;
  if (numRules === 0 || ants.length === 0 || stepsPerBatch <= 0) return 0;

  const antCount = ants.length;
  let totalSteps = 0;

  for (let s = 0; s < stepsPerBatch; s++) {
    for (let a = 0; a < antCount; a++) {
      const ant = ants[a];
      const idx = ant.y * cols + ant.x;
      const state = grid[idx];

      // Turn based on rule
      const turn = ruleTurns[state % numRules];
      if (turn === 1) {
        ant.dir = (ant.dir + 1) & 3; // Clockwise (Right)
      } else {
        ant.dir = (ant.dir + 3) & 3; // Counter-clockwise (Left)
      }

      // Cycle cell state
      grid[idx] = (state + 1) % numRules;

      // Advance ant with toroidal wrap
      if (ant.dir === 0) {
        ant.y = (ant.y - 1 + rows) % rows;
      } else if (ant.dir === 1) {
        ant.x = (ant.x + 1) % cols;
      } else if (ant.dir === 2) {
        ant.y = (ant.y + 1) % rows;
      } else {
        ant.x = (ant.x - 1 + cols) % cols;
      }

      totalSteps++;
    }
  }

  return totalSteps;
}

/**
 * Curated 8-color palette for multi-color turmites.
 */
export const TURMITE_PALETTE: number[][] = [
  [5, 6, 8],        // State 0: Void black
  [255, 230, 0],    // State 1: Yellow
  [0, 240, 255],    // State 2: Cyan
  [255, 42, 133],   // State 3: Pink
  [16, 185, 129],   // State 4: Emerald green
  [168, 85, 247],   // State 5: Violet purple
  [249, 115, 22],   // State 6: Amber orange
  [255, 255, 255]   // State 7: Saturated white
];

/**
 * Blits the discrete state grid directly to Uint8ClampedArray RGBA pixels.
 */
export function renderLangtonsAntToRgba(
  grid: Uint8Array,
  rgbaOut: Uint8ClampedArray,
  palette = TURMITE_PALETTE
): void {
  const len = grid.length;
  const numColors = palette.length;

  for (let i = 0; i < len; i++) {
    const color = palette[grid[i] % numColors];
    const pIdx = i * 4;
    rgbaOut[pIdx] = color[0];
    rgbaOut[pIdx + 1] = color[1];
    rgbaOut[pIdx + 2] = color[2];
    rgbaOut[pIdx + 3] = 255;
  }
}
