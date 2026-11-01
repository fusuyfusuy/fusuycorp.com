/**
 * Pure Functional Core for Wolfram Elementary Cellular Automata & Rule 110.
 * - Evaluates 8-bit Wolfram elementary rules across 1D discrete row buffers.
 * - Computes localized 3-gram block Shannon entropy H in [0, 3] bits.
 * - Matthew Cook's periodic ether background & glider perturbation generator.
 * - Zero DOM / zero window dependencies. Pure Node-erasable TypeScript.
 */

export interface ElementaryStepResult {
  activeCount: number;
  shannonEntropy: number;
}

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
  const len = currRow.length;
  if (len === 0) return { activeCount: 0, shannonEntropy: 0 };

  const rule = ruleByte & 0xff;
  const gramCounts = new Uint32Array(8);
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
    gramCounts[neighborhood]++;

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
    const c = gramCounts[k];
    if (c > 0) {
      const p = c * invLen;
      shannonEntropy -= p * Math.log2(p);
    }
  }

  return { activeCount, shannonEntropy };
}

/**
 * Matthew Cook's canonical 14-cell periodic ether background pattern for Rule 110:
 * "00010011011111" repeated indefinitely.
 */
const RULE110_ETHER_PATTERN = [0, 0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 1, 1, 1];

/**
 * Seeds initial configurations into a row buffer.
 */
export function seedRule110Ether(
  row: Uint8Array,
  mode: 'singleRight' | 'etherGliders' | 'random50'
): void {
  const len = row.length;
  row.fill(0);

  if (mode === 'singleRight') {
    // Single active bit on right edge (Wolfram standard single impulse)
    const target = Math.max(0, len - 10);
    row[target] = 1;
  } else if (mode === 'etherGliders') {
    // Fill with Cook's 14-cell ether periodic crystal
    const pLen = RULE110_ETHER_PATTERN.length;
    for (let i = 0; i < len; i++) {
      row[i] = RULE110_ETHER_PATTERN[i % pLen];
    }
    // Inject localized phase defects (glider origins) in the central third
    const mid = Math.floor(len / 2);
    row[mid] = row[mid] ^ 1;
    row[mid + 4] = row[mid + 4] ^ 1;
    row[mid + 5] = row[mid + 5] ^ 1;
  } else if (mode === 'random50') {
    for (let i = 0; i < len; i++) {
      row[i] = Math.random() < 0.5 ? 1 : 0;
    }
  }
}
