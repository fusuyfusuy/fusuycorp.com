/**
 * Pure Functional Core for Langton's Ant & Multi-Color Turmite Automata.
 * - Simulates 2D discrete grid navigation with emergent highways and order-out-of-chaos.
 * - Supports arbitrary multi-color rulesets ('RL', 'RLR', 'LLRR', 'LRRRRRLLR', 'RRLLLRLLLRRR', 'LLRRRLRLRLLR').
 * - Supports multi-ant colony formations and 10,400-step emergent highway phase detection.
 * - Zero DOM / zero window dependencies. Pure Node-erasable TypeScript.
 */

export interface AntAgent {
  x: number;
  y: number;
  dir: number; // 0=Up, 1=Right, 2=Down, 3=Left
  color?: string;
}

export type ColonyFormation = 'single' | 'quad-collision' | 'ring-8';
export type EmergentPhase = 'SYMMETRY' | 'CHAOS' | 'HIGHWAY' | 'COLONY';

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
  const numAnts = ants.length;
  if (!Number.isFinite(cols) || !Number.isFinite(rows) || !Number.isFinite(stepsPerBatch)) {
    return 0;
  }
  cols = Math.floor(cols);
  rows = Math.floor(rows);
  const batch = Math.min(1000000, Math.floor(stepsPerBatch));
  if (
    cols <= 0 ||
    rows <= 0 ||
    grid.length < cols * rows ||
    numRules === 0 ||
    numAnts === 0 ||
    batch <= 0
  ) {
    return 0;
  }

  for (let a = 0; a < numAnts; a++) {
    const ant = ants[a];
    const ax = Number.isFinite(ant.x) ? Math.trunc(ant.x) : 0;
    const ay = Number.isFinite(ant.y) ? Math.trunc(ant.y) : 0;
    ant.x = ((ax % cols) + cols) % cols;
    ant.y = ((ay % rows) + rows) % rows;
    ant.dir = ant.dir & 3;
  }

  let totalSteps = 0;

  for (let s = 0; s < batch; s++) {
    for (let a = 0; a < numAnts; a++) {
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

      // Advance ant with toroidal topology wrap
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
 * Generates deterministic multi-ant colony formations on the grid.
 */
export function spawnColonyFormation(
  cols: number,
  rows: number,
  formation: ColonyFormation = 'single'
): AntAgent[] {
  if (!Number.isFinite(cols) || !Number.isFinite(rows)) return [];
  cols = Math.floor(cols);
  rows = Math.floor(rows);
  if (cols <= 0 || rows <= 0) return [];
  const cx = Math.floor(cols / 2);
  const cy = Math.floor(rows / 2);
  const clampX = (x: number) => Math.max(0, Math.min(cols - 1, x));
  const clampY = (y: number) => Math.max(0, Math.min(rows - 1, y));
  const maxSpan = Math.max(0, Math.floor((Math.min(cols, rows) - 1) / 2));

  if (formation === 'quad-collision') {
    const offset = Math.min(maxSpan, Math.max(8, Math.floor(Math.min(cols, rows) * 0.12)));
    return [
      { x: clampX(cx - offset), y: clampY(cy - offset), dir: 1, color: '#ffe600' },
      { x: clampX(cx + offset), y: clampY(cy - offset), dir: 2, color: '#00f0ff' },
      { x: clampX(cx + offset), y: clampY(cy + offset), dir: 3, color: '#ff2a85' },
      { x: clampX(cx - offset), y: clampY(cy + offset), dir: 0, color: '#10b981' }
    ];
  }

  if (formation === 'ring-8') {
    const radius = Math.min(maxSpan, Math.max(14, Math.floor(Math.min(cols, rows) * 0.2)));
    const colors = ['#ffe600', '#00f0ff', '#ff2a85', '#10b981', '#a855f7', '#f97316', '#ffffff', '#38bdf8'];
    const ring: AntAgent[] = [];
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4;
      const x = clampX(Math.round(cx + Math.cos(angle) * radius));
      const y = clampY(Math.round(cy + Math.sin(angle) * radius));
      ring.push({ x, y, dir: (i + 2) & 3, color: colors[i] });
    }
    return ring;
  }

  return [{ x: clampX(cx), y: clampY(cy), dir: 0, color: '#ffffff' }];
}

/**
 * Classifies the current dynamical phase of the Turmite simulation.
 * Classic 'RL' Langton's Ant transitions from early symmetry (<500) to chaos (500..10,399)
 * and locks into a 104-step periodic diagonal highway at ~10,400 steps.
 */
export function detectHighwayPhase(
  ruleStr: string,
  totalSteps: number,
  numAnts: number
): EmergentPhase {
  const safeAnts = Number.isFinite(numAnts) ? numAnts : 1;
  const safeSteps = Number.isFinite(totalSteps) ? totalSteps : 0;
  if (safeAnts > 1) return 'COLONY';
  const clean = (ruleStr || 'RL').toUpperCase().replace(/[^LR]/g, '');
  if (clean === 'RL' || clean === 'LR') {
    if (safeSteps < 500) return 'SYMMETRY';
    if (safeSteps >= 10400) return 'HIGHWAY';
    return 'CHAOS';
  }
  if (clean === 'LLRR' || clean === 'RRLLLRLLLRRR') {
    return 'SYMMETRY';
  }
  if (clean === 'LLRRRLRLRLLR' || clean === 'LRRRRRLLR') {
    return safeSteps >= 10400 ? 'HIGHWAY' : 'CHAOS';
  }
  return 'CHAOS';
}

/**
 * Curated 16-color palette for multi-color turmites.
 * Index 0 is reserved for unvisited background cells; states >= 1 cycle through 1..15
 * so active cells in 9- to 12-state rules never vanish into the background.
 */
export const TURMITE_PALETTE: number[][] = [
  [5, 6, 8],        // State 0: Void black (unvisited)
  [255, 230, 0],    // State 1: Brutal Yellow
  [0, 240, 255],    // State 2: Electric Cyan
  [255, 42, 133],   // State 3: Neon Magenta
  [16, 185, 129],   // State 4: Emerald Green
  [168, 85, 247],   // State 5: Violet Purple
  [249, 115, 22],   // State 6: Amber Orange
  [255, 255, 255],  // State 7: Pure White
  [59, 130, 246],   // State 8: Cobalt Blue
  [236, 72, 153],   // State 9: Hot Rose
  [132, 204, 22],   // State 10: Acid Lime
  [20, 184, 166],   // State 11: Teal
  [244, 63, 94],    // State 12: Crimson
  [234, 179, 8],    // State 13: Gold
  [139, 92, 246],   // State 14: Indigo
  [217, 70, 239]    // State 15: Fuchsia
];

/**
 * Blits the discrete state grid directly to Uint8ClampedArray RGBA pixels.
 */
export function renderLangtonsAntToRgba(
  grid: Uint8Array,
  rgbaOut: Uint8ClampedArray,
  palette = TURMITE_PALETTE
): void {
  if (palette.length === 0) return;
  const len = Math.min(grid.length, rgbaOut.length >>> 2);
  const activeColors = Math.max(1, palette.length - 1);

  for (let i = 0; i < len; i++) {
    const state = grid[i];
    const color =
      state === 0 || palette.length === 1
        ? palette[0]
        : palette[1 + ((state - 1) % activeColors)];
    const pIdx = i * 4;
    rgbaOut[pIdx] = color[0];
    rgbaOut[pIdx + 1] = color[1];
    rgbaOut[pIdx + 2] = color[2];
    rgbaOut[pIdx + 3] = 255;
  }
}
