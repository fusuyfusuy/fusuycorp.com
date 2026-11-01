/**
 * Discrete-Time Quantum Walk (DTQW) 1D Spinor Pure Functional Core.
 * - SU(2) unitary coin operator: C(θ, φ)
 * - Conditional chiral shift on discrete 1D spatial lattice
 * - Unitary norm preservation: ∑ (|ψ_↑|² + |ψ_↓|²) = 1.0000
 * - Wavefunction collapse (Born rule observation)
 */

export interface QuantumWalkStats {
  normSum: number;
  meanPos: number;
  stdDevPos: number;
}

/**
 * Creates and initializes a 1D discrete quantum walk lattice with `sites` points.
 * Returns a Float32Array of size sites * 4: [reUp, imUp, reDown, imDown] per site.
 * Initialized at center site in the symmetric chiral superposition (|↑⟩ + i|↓⟩) / √2.
 */
export function createQuantumLattice(sites: number): Float32Array {
  const psi = new Float32Array(sites * 4);
  const mid = Math.floor(sites / 2);
  const invSqrt2 = 1.0 / Math.SQRT2;

  // Symmetric initial state at origin: (|↑⟩ + i|↓⟩) / √2
  const offset = mid * 4;
  psi[offset] = invSqrt2; // reUp
  psi[offset + 1] = 0; // imUp
  psi[offset + 2] = 0; // reDown
  psi[offset + 3] = invSqrt2; // imDown

  return psi;
}

/**
 * Executes one step of the 1D Discrete-Time Quantum Walk.
 * Unitary Coin operator C(θ, φ) followed by chiral shift:
 * |↑⟩ shifts left (x - 1), |↓⟩ shifts right (x + 1).
 */
export function stepQuantumWalk1D(
  psi: Float32Array,
  nextPsi: Float32Array,
  sites: number,
  coinAngleRad: number,
  phaseShiftRad: number,
  potentialWallSite?: number,
  potentialStrength = 0,
): QuantumWalkStats {
  nextPsi.fill(0);

  const cosTheta = Math.cos(coinAngleRad);
  const sinTheta = Math.sin(coinAngleRad);
  const cosPhi = Math.cos(phaseShiftRad);
  const sinPhi = Math.sin(phaseShiftRad);

  for (let x = 0; x < sites; x++) {
    const o = x * 4;
    const ur = psi[o];
    const ui = psi[o + 1];
    const dr = psi[o + 2];
    const di = psi[o + 3];

    if (ur === 0 && ui === 0 && dr === 0 && di === 0) continue;

    // Unitary SU(2) coin operation:
    // [u'] = [ cos(θ)     sin(θ)   ] [u]
    // [d']   [ sin(θ)e^iφ -cos(θ)e^iφ] [d]
    let curUr = cosTheta * ur + sinTheta * dr;
    let curUi = cosTheta * ui + sinTheta * di;

    const baseDr = sinTheta * ur - cosTheta * dr;
    const baseDi = sinTheta * ui - cosTheta * di;

    let curDr = baseDr * cosPhi - baseDi * sinPhi;
    let curDi = baseDr * sinPhi + baseDi * cosPhi;

    // Optional potential barrier phase kick: exp(i * V)
    if (potentialWallSite !== undefined && x === potentialWallSite) {
      const cosV = Math.cos(potentialStrength);
      const sinV = Math.sin(potentialStrength);

      const nUr = curUr * cosV - curUi * sinV;
      const nUi = curUr * sinV + curUi * cosV;
      curUr = nUr;
      curUi = nUi;

      const nDr = curDr * cosV - curDi * sinV;
      const nDi = curDr * sinV + curDi * cosV;
      curDr = nDr;
      curDi = nDi;
    }

    // Chiral spatial shift:
    // Spin-Up (|↑⟩) shifts left (x - 1)
    // Spin-Down (|↓⟩) shifts right (x + 1)
    const leftX = (x - 1 + sites) % sites;
    const rightX = (x + 1) % sites;

    const leftOffset = leftX * 4;
    nextPsi[leftOffset] += curUr;
    nextPsi[leftOffset + 1] += curUi;

    const rightOffset = rightX * 4;
    nextPsi[rightOffset + 2] += curDr;
    nextPsi[rightOffset + 3] += curDi;
  }

  // Compute Born rule position probabilities and moments
  let normSum = 0;
  let meanPos = 0;

  for (let x = 0; x < sites; x++) {
    const o = x * 4;
    const prob =
      nextPsi[o] * nextPsi[o] +
      nextPsi[o + 1] * nextPsi[o + 1] +
      nextPsi[o + 2] * nextPsi[o + 2] +
      nextPsi[o + 3] * nextPsi[o + 3];
    normSum += prob;
    meanPos += x * prob;
  }

  if (normSum > 0) {
    meanPos /= normSum;
  }

  let varPos = 0;
  for (let x = 0; x < sites; x++) {
    const o = x * 4;
    const prob =
      nextPsi[o] * nextPsi[o] +
      nextPsi[o + 1] * nextPsi[o + 1] +
      nextPsi[o + 2] * nextPsi[o + 2] +
      nextPsi[o + 3] * nextPsi[o + 3];
    const diff = x - meanPos;
    varPos += diff * diff * prob;
  }

  if (normSum > 0) {
    varPos /= normSum;
  }

  const stdDevPos = Math.sqrt(Math.max(0, varPos));

  return { normSum, meanPos, stdDevPos };
}
