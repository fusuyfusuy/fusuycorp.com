/**
 * Pure Functional Core for Wolfram Elementary Cellular Automata & Rule 110.
 * - Evaluates 8-bit Wolfram elementary rules (0..255) across 1D discrete row buffers.
 * - Computes localized 3-gram block Shannon entropy H in [0, 3] bits.
 * - Classifies Wolfram dynamical regimes (Class I, II, III, IV).
 * - Matthew Cook's 14-cell periodic ether background ("00010011011111") & glider perturbation generator.
 * - Phase-defect ether filter detector for isolating emergent gliders.
 * - Zero DOM / zero window dependencies. Pure Node-erasable TypeScript.
 */

export type WolframClass = 'I' | 'II' | 'III' | 'IV';

export interface ElementaryStepResult {
  activeCount: number;
  shannonEntropy: number;
  wolframClass: WolframClass;
}

/**
 * Matthew Cook's canonical 14-cell periodic ether background pattern for Rule 110:
 * "00010011011111" repeated indefinitely.
 */
export const RULE110_ETHER_PATTERN: readonly number[] = [
  0, 0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 1, 1, 1
];

const CLASS_IV_RULES = new Set([54, 106, 110, 124, 137, 147, 193]);
const CLASS_III_RULES = new Set([
  18, 22, 30, 45, 60, 73, 75, 86, 89, 90, 101, 102, 105, 120, 122, 126, 129,
  135, 146, 149, 150, 153, 161, 165, 182, 195, 225
]);
const CLASS_I_RULES = new Set([
  0, 8, 32, 40, 64, 96, 128, 136, 160, 168, 192, 224, 234, 235, 238, 239, 248,
  249, 250, 251, 252, 253, 254, 255
]);

/**
 * Classifies an elementary cellular automaton rule (0..255) and its observed
 * 3-gram block Shannon entropy into Wolfram Classes I–IV.
 */
export function classifyWolframRule(
  ruleByte: number,
  shannonEntropy: number,
  activeDensity: number
): WolframClass {
  const r = ruleByte & 0xff;
  if (CLASS_IV_RULES.has(r)) return 'IV';
  if (CLASS_I_RULES.has(r) || activeDensity <= 0.005 || activeDensity >= 0.995 || shannonEntropy < 0.05) {
    return 'I';
  }
  if (CLASS_III_RULES.has(r) || shannonEntropy > 2.45) {
    return 'III';
  }
  if (shannonEntropy >= 1.55 && shannonEntropy <= 2.35 && activeDensity > 0.15 && activeDensity < 0.85) {
    return 'IV';
  }
  return 'II';
}

const GRAM_COUNTS = new Uint32Array(8);

/**
 * Evaluates an 8-bit Wolfram rule (0..255) for a 1D lattice row.
 * Computes 3-gram block Shannon entropy across the resulting row transitions.
 */
export function stepElementaryAutomatonRow(
  currRow: Uint8Array,
  nextRow: Uint8Array,
  ruleByte: number,
  boundaryMode: 'periodic' | 'zero' | 'one' = 'periodic'
): ElementaryStepResult {
  const len = Math.min(currRow.length, nextRow.length);
  if (len === 0) return { activeCount: 0, shannonEntropy: 0, wolframClass: 'I' };

  const rule = ruleByte & 0xff;
  GRAM_COUNTS.fill(0);
  let activeCount = 0;

  for (let i = 0; i < len; i++) {
    let left: number;
    let right: number;

    if (i > 0) {
      left = currRow[i - 1];
    } else if (boundaryMode === 'periodic') {
      left = currRow[len - 1];
    } else {
      left = boundaryMode === 'one' ? 1 : 0;
    }

    const self = currRow[i];

    if (i < len - 1) {
      right = currRow[i + 1];
    } else if (boundaryMode === 'periodic') {
      right = currRow[0];
    } else {
      right = boundaryMode === 'one' ? 1 : 0;
    }

    const neighborhood = ((left & 1) << 2) | ((self & 1) << 1) | (right & 1);
    GRAM_COUNTS[neighborhood]++;

    const nextBit = (rule >> neighborhood) & 1;
    nextRow[i] = nextBit;
    if (nextBit === 1) {
      activeCount++;
    }
  }

  // Calculate 3-gram block Shannon entropy H = -sum(p * log2(p)) in [0, 3] bits
  let shannonEntropy = 0;
  const invLen = 1.0 / len;
  for (let k = 0; k < 8; k++) {
    const c = GRAM_COUNTS[k];
    if (c > 0) {
      const p = c * invLen;
      shannonEntropy -= p * Math.log2(p);
    }
  }

  const activeDensity = activeCount * invLen;
  const wolframClass = classifyWolframRule(rule, shannonEntropy, activeDensity);

  return { activeCount, shannonEntropy, wolframClass };
}

/**
 * Seeds initial configurations into a row buffer.
 */
export function seedRule110Ether(
  row: Uint8Array,
  mode: 'singleRight' | 'singleCenter' | 'etherGliders' | 'random50'
): void {
  const len = row.length;
  row.fill(0);
  if (len === 0) return;

  if (mode === 'singleRight') {
    // Single active bit on right edge (Wolfram standard single impulse for Rule 110)
    const target = Math.max(0, len - 10);
    row[target] = 1;
  } else if (mode === 'singleCenter') {
    // Single active bit in center (canonical for Rule 30 / Rule 90 Sierpinski fractal)
    row[Math.floor(len / 2)] = 1;
  } else if (mode === 'etherGliders') {
    // Fill with Matthew Cook's 14-cell periodic ether crystal ("00010011011111")
    const pLen = RULE110_ETHER_PATTERN.length;
    for (let i = 0; i < len; i++) {
      row[i] = RULE110_ETHER_PATTERN[i % pLen];
    }
    // Inject localized phase defects (glider packets & collision seeds) across the lattice
    const q1 = Math.floor(len * 0.25);
    const mid = Math.floor(len * 0.5);
    const q3 = Math.floor(len * 0.75);

    const offsets = [
      q1, q1 + 2, q1 + 5,
      mid - 3, mid, mid + 4, mid + 5,
      q3 - 4, q3 - 1, q3 + 2, q3 + 3
    ];
    for (let k = 0; k < offsets.length; k++) {
      const idx = offsets[k];
      if (idx >= 0 && idx < len) {
        row[idx] ^= 1;
      }
    }
  } else if (mode === 'random50') {
    for (let i = 0; i < len; i++) {
      row[i] = Math.random() < 0.5 ? 1 : 0;
    }
  }
}

/**
 * Checks whether a local neighborhood around `col` in `row` deviates from
 * all 14 cyclic shifts of Cook's periodic ether background "00010011011111".
 * Returns true if the cell is part of a mobile glider / phase defect.
 */
export function isEtherDefectAt(row: Uint8Array, col: number): boolean {
  const len = row.length;
  if (len === 0) return false;
  const rawCol = Number.isFinite(col) ? Math.trunc(col) : 0;
  const c = ((rawCol % len) + len) % len;
  if (len < 14) return row[c] === 1;

  // Check if the 7-cell window centered at col matches any phase of the 14-cell ether
  for (let phase = 0; phase < 14; phase++) {
    let matches = true;
    for (let d = -3; d <= 3; d++) {
      const idx = (c + d + len) % len;
      const etherBit = RULE110_ETHER_PATTERN[(idx + phase) % 14];
      if (row[idx] !== etherBit) {
        matches = false;
        break;
      }
    }
    if (matches) return false;
  }
  return true;
}
