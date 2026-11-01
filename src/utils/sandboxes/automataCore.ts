/**
 * Pure Functional Core for Cellular Automata & Artificial Life.
 * - Conway Life family B/S bitmask parser and toroidal Moore neighborhood stepper.
 * - Multi-state Generations & Brian's Brain refractory stepper.
 * - Bert Chan continuous Lenia soliton kernel and Gaussian growth mapping.
 * - Wireworld and 5-species Cyclic cellular automata steppers.
 * - Zero DOM / zero window dependencies. Pure Node-erasable TypeScript.
 */

export interface LifeRuleConfig {
  birthMask: number;
  surviveMask: number;
  states: number;
}

/**
 * Parses life rule strings into bitmasks and state counts.
 * Supports standard Golly B/S format ("B3/S23", "B36/S23", "B2/S", "B2/S0/3")
 * and legacy S/B format ("23/3").
 */
export function parseLifeRuleString(ruleStr: string): LifeRuleConfig {
  const clean = (ruleStr || 'B3/S23').trim();
  let birthMask = 0;
  let surviveMask = 0;
  let states = 2;

  const parts = clean.split('/');

  // Multi-state rule suffix: e.g. B2/S0/3 or B.../S.../C
  if (parts.length >= 3) {
    const parsedStates = parseInt(parts[2].replace(/[^0-9]/g, ''), 10);
    if (Number.isFinite(parsedStates) && parsedStates >= 2) {
      states = parsedStates;
    }
  }

  const bMatch = clean.match(/B([0-8]*)/i);
  const sMatch = clean.match(/S([0-8]*)/i);

  if (bMatch || sMatch) {
    const bDigits = bMatch ? bMatch[1] : '';
    for (let i = 0; i < bDigits.length; i++) {
      birthMask |= 1 << parseInt(bDigits[i], 10);
    }
    const sDigits = sMatch ? sMatch[1] : '';
    for (let i = 0; i < sDigits.length; i++) {
      surviveMask |= 1 << parseInt(sDigits[i], 10);
    }
  } else if (parts.length >= 2 && /^[0-8]*$/.test(parts[0]) && /^[0-8]*$/.test(parts[1])) {
    // S/B format
    const sDigits = parts[0];
    const bDigits = parts[1];
    for (let i = 0; i < sDigits.length; i++) {
      surviveMask |= 1 << parseInt(sDigits[i], 10);
    }
    for (let i = 0; i < bDigits.length; i++) {
      birthMask |= 1 << parseInt(bDigits[i], 10);
    }
  } else {
    // Default Conway Life
    birthMask = 1 << 3;
    surviveMask = (1 << 2) | (1 << 3);
  }

  return { birthMask, surviveMask, states };
}

/**
 * Executes a single parallel synchronous step of discrete 2D cellular automata
 * on toroidal Moore neighborhoods. Supports 2-state Conway Life family and
 * multi-state Generations / Brian's Brain.
 */
export function stepDiscreteAutomata(
  grid: Uint8Array,
  nextGrid: Uint8Array,
  ageGrid: Uint16Array,
  cols: number,
  rows: number,
  birthMask: number,
  surviveMask: number,
  numStates = 2
): { population: number; births: number; activeStates: number } {
  let population = 0;
  let births = 0;
  let activeStates = 0;

  for (let y = 0; y < rows; y++) {
    const ym = (y - 1 + rows) % rows;
    const yp = (y + 1) % rows;
    const rowM = ym * cols;
    const rowC = y * cols;
    const rowP = yp * cols;

    for (let x = 0; x < cols; x++) {
      const xm = (x - 1 + cols) % cols;
      const xp = (x + 1) % cols;

      // Count Moore neighbors in state 1 (active/firing)
      let neighbors = 0;
      if (grid[rowM + xm] === 1) neighbors++;
      if (grid[rowM + x] === 1) neighbors++;
      if (grid[rowM + xp] === 1) neighbors++;
      if (grid[rowC + xm] === 1) neighbors++;
      if (grid[rowC + xp] === 1) neighbors++;
      if (grid[rowP + xm] === 1) neighbors++;
      if (grid[rowP + x] === 1) neighbors++;
      if (grid[rowP + xp] === 1) neighbors++;

      const idx = rowC + x;
      const current = grid[idx];

      if (current === 0) {
        // Dead / Ready state
        if ((birthMask & (1 << neighbors)) !== 0) {
          nextGrid[idx] = 1;
          births++;
          population++;
          activeStates++;
          ageGrid[idx] = 1;
        } else {
          nextGrid[idx] = 0;
          ageGrid[idx] = 0;
        }
      } else if (current === 1) {
        // Active / Living state
        if ((surviveMask & (1 << neighbors)) !== 0) {
          nextGrid[idx] = 1;
          population++;
          activeStates++;
          ageGrid[idx] = Math.min(65500, ageGrid[idx] + 1);
        } else {
          if (numStates > 2) {
            // Transitions to dying / refractory state
            nextGrid[idx] = 2;
            activeStates++;
            ageGrid[idx] = 0;
          } else {
            nextGrid[idx] = 0;
            ageGrid[idx] = 0;
          }
        }
      } else {
        // Multi-state refractory decay (state >= 2)
        const nextState = (current + 1) % numStates;
        nextGrid[idx] = nextState;
        ageGrid[idx] = 0;
        if (nextState > 0) {
          activeStates++;
        }
        if (nextState === 1) {
          population++;
        }
      }
    }
  }

  return { population, births, activeStates };
}

/**
 * Precomputed radial annular convolution kernel for continuous Lenia.
 */
export interface LeniaTap {
  dx: number;
  dy: number;
  weight: number;
}

export const LENIA_R = 10;
export const LENIA_TAPS: LeniaTap[] = [];
export let LENIA_WEIGHT_SUM = 0;

for (let tdr = -LENIA_R; tdr <= LENIA_R; tdr += 2) {
  for (let tdc = -LENIA_R; tdc <= LENIA_R; tdc += 2) {
    const tdist = Math.sqrt(tdr * tdr + tdc * tdc);
    if (tdist <= LENIA_R) {
      const tw = Math.exp(-Math.pow((tdist / LENIA_R - 0.5) / 0.15, 2));
      LENIA_TAPS.push({ dx: tdc, dy: tdr, weight: tw });
      LENIA_WEIGHT_SUM += tw;
    }
  }
}

let cachedLeniaRadius = LENIA_R;
let cachedLeniaTaps: LeniaTap[] = LENIA_TAPS;
let cachedLeniaWeightSum = Math.max(1e-6, LENIA_WEIGHT_SUM);

export function getLeniaTaps(radius = LENIA_R): { taps: LeniaTap[]; weightSum: number } {
  if (cachedLeniaRadius === radius && cachedLeniaTaps.length > 0) {
    return { taps: cachedLeniaTaps, weightSum: cachedLeniaWeightSum };
  }

  const taps: LeniaTap[] = [];
  let sum = 0;
  const stride = radius >= 10 ? 2 : 1;

  for (let dy = -radius; dy <= radius; dy += stride) {
    for (let dx = -radius; dx <= radius; dx += stride) {
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= radius) {
        // Annular ring profile: peak at 0.5 * radius
        const rNorm = dist / radius;
        const w = Math.exp(-Math.pow((rNorm - 0.5) / 0.15, 2));
        taps.push({ dx, dy, weight: w });
        sum += w;
      }
    }
  }

  cachedLeniaRadius = radius;
  cachedLeniaTaps = taps;
  cachedLeniaWeightSum = Math.max(1e-6, sum);
  return { taps, weightSum: cachedLeniaWeightSum };
}

/**
 * Executes a continuous Euler step of Bert Chan's Lenia:
 * Soliton annular ring convolution + Gaussian growth mapping G(u).
 */
export function stepLeniaContinuous(
  field: Float32Array,
  nextField: Float32Array,
  cols: number,
  rows: number,
  mu = 0.15,
  sigma = 0.017,
  dt = 0.1
): { meanMass: number } {
  const { taps, weightSum } = getLeniaTaps(10);
  const numTaps = taps.length;
  const invWeight = 1.0 / weightSum;
  const twoSigmaSq = 2.0 * sigma * sigma;
  let totalMass = 0;

  for (let y = 0; y < rows; y++) {
    const rowOffset = y * cols;

    for (let x = 0; x < cols; x++) {
      let sum = 0;

      for (let t = 0; t < numTaps; t++) {
        const tap = taps[t];
        const nx = (x + tap.dx + cols) % cols;
        const ny = (y + tap.dy + rows) % rows;
        sum += field[ny * cols + nx] * tap.weight;
      }

      const u = sum * invWeight;
      // Gaussian growth mapping G(u) = 2 * exp(-(u - mu)^2 / (2 * sigma^2)) - 1
      const diff = u - mu;
      const growth = 2.0 * Math.exp(-(diff * diff) / twoSigmaSq) - 1.0;

      const curVal = field[rowOffset + x];
      let nextVal = curVal + dt * growth;
      if (!Number.isFinite(nextVal)) nextVal = 0;
      if (nextVal < 0.0) nextVal = 0.0;
      else if (nextVal > 1.0) nextVal = 1.0;

      nextField[rowOffset + x] = nextVal;
      totalMass += nextVal;
    }
  }

  field.set(nextField);
  const meanMass = totalMass / (cols * rows);
  return { meanMass };
}

/**
 * Wireworld Cellular Automaton (4 States: 0=Empty, 1=Electron Head, 2=Electron Tail, 3=Conductor).
 */
export function stepWireworldAutomata(
  grid: Uint8Array,
  nextGrid: Uint8Array,
  cols: number,
  rows: number
): { activeHeads: number } {
  let activeHeads = 0;

  for (let y = 0; y < rows; y++) {
    const ym = (y - 1 + rows) % rows;
    const yp = (y + 1) % rows;
    const rowM = ym * cols;
    const rowC = y * cols;
    const rowP = yp * cols;

    for (let x = 0; x < cols; x++) {
      const idx = rowC + x;
      const state = grid[idx];
      let nextState = 0;

      if (state === 0) {
        nextState = 0; // Empty remains empty
      } else if (state === 1) {
        nextState = 2; // Electron Head -> Electron Tail
        activeHeads++;
      } else if (state === 2) {
        nextState = 3; // Electron Tail -> Conductor wire
      } else if (state === 3) {
        // Conductor -> Head iff exactly 1 or 2 neighboring cells are Electron Heads
        const xm = (x - 1 + cols) % cols;
        const xp = (x + 1) % cols;
        let heads = 0;
        if (grid[rowM + xm] === 1) heads++;
        if (grid[rowM + x] === 1) heads++;
        if (grid[rowM + xp] === 1) heads++;
        if (grid[rowC + xm] === 1) heads++;
        if (grid[rowC + xp] === 1) heads++;
        if (grid[rowP + xm] === 1) heads++;
        if (grid[rowP + x] === 1) heads++;
        if (grid[rowP + xp] === 1) heads++;

        nextState = heads === 1 || heads === 2 ? 1 : 3;
        if (nextState === 1) activeHeads++;
      }

      nextGrid[idx] = nextState;
    }
  }

  grid.set(nextGrid);
  return { activeHeads };
}

/**
 * 5-Species Cyclic Cellular Automaton (Rock-Paper-Scissors-Lizard-Spock lattice).
 */
export function stepCyclicAutomata(
  grid: Uint8Array,
  nextGrid: Uint8Array,
  cols: number,
  rows: number,
  numSpecies = 5,
  threshold = 1
): { changedCount: number } {
  let changedCount = 0;

  for (let y = 0; y < rows; y++) {
    const ym = (y - 1 + rows) % rows;
    const yp = (y + 1) % rows;
    const rowM = ym * cols;
    const rowC = y * cols;
    const rowP = yp * cols;

    for (let x = 0; x < cols; x++) {
      const idx = rowC + x;
      const current = grid[idx];
      const target = (current + 1) % numSpecies;
      const xm = (x - 1 + cols) % cols;
      const xp = (x + 1) % cols;

      let count = 0;
      if (grid[rowM + xm] === target) count++;
      if (grid[rowM + x] === target) count++;
      if (grid[rowM + xp] === target) count++;
      if (grid[rowC + xm] === target) count++;
      if (grid[rowC + xp] === target) count++;
      if (grid[rowP + xm] === target) count++;
      if (grid[rowP + x] === target) count++;
      if (grid[rowP + xp] === target) count++;

      if (count >= threshold) {
        nextGrid[idx] = target;
        changedCount++;
      } else {
        nextGrid[idx] = current;
      }
    }
  }

  grid.set(nextGrid);
  return { changedCount };
}

export interface TurmiteAgent {
  x: number;
  y: number;
  dir: number; // 0=Up, 1=Right, 2=Down, 3=Left
  color?: string;
  rules: string;
}

/**
 * Multi-Ant Turmite agent stepper.
 */
export function stepTurmiteAgents(
  grid: Uint8Array,
  cols: number,
  rows: number,
  turmites: TurmiteAgent[],
  trailField?: Float32Array
): void {
  const DIRS = [
    [0, -1], // Up
    [1, 0],  // Right
    [0, 1],  // Down
    [-1, 0]  // Left
  ];

  for (let i = 0; i < turmites.length; i++) {
    const ant = turmites[i];
    const x = ((ant.x % cols) + cols) % cols;
    const y = ((ant.y % rows) + rows) % rows;
    const idx = y * cols + x;
    const state = grid[idx];
    const ruleChar = ant.rules[state % ant.rules.length] || 'R';

    if (ruleChar === 'R') {
      ant.dir = (ant.dir + 1) & 3;
    } else if (ruleChar === 'L') {
      ant.dir = (ant.dir + 3) & 3;
    } else if (ruleChar === 'U') {
      ant.dir = (ant.dir + 2) & 3;
    }

    grid[idx] = (state + 1) % 8;
    if (trailField) {
      trailField[idx] = 1.0;
    }

    const [dx, dy] = DIRS[ant.dir];
    ant.x = (x + dx + cols) % cols;
    ant.y = (y + dy + rows) % rows;
  }
}
