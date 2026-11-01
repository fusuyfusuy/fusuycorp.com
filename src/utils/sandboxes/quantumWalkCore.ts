/**
 * Discrete-Time Quantum Walk (DTQW) 1D & 2D Spinor Pure Functional Core.
 * - SU(2) & 4x4 Grover/Hadamard/DFT unitary coin operators
 * - Conditional chiral shift on discrete 1D & 2D spatial lattices
 * - Quenched spatial phase disorder (Anderson Localization) & decoherence noise
 * - Initial chiral spinor states: Symmetric (|L⟩ + i|R⟩)/√2, Left |L⟩, Right |R⟩
 * - Unitary norm preservation: ∑ |ψ|² = 1.0000
 * - Projective Wavefunction Collapse (Born rule observation)
 */

export type CoinOperatorType = 'hadamard' | 'grover' | 'fourier' | 'identity' | 'classical';
export type SpinorInitType = 'symmetric' | 'left' | 'right';
export type QuantumRegimeType = '1d-walk' | '2d-grover' | 'anderson' | 'decoherence';

export interface QuantumWalkStats {
  normSum: number;
  meanPos: number;
  stdDevPos: number;
  localizationRatio: number;
}

export interface Step1DOptions {
  coinType?: CoinOperatorType;
  disorderField?: Float32Array;
  disorderStrength?: number;
  decoherenceRate?: number;
  potentialWallSite?: number;
  potentialStrength?: number;
  openBoundaries?: boolean;
}

/**
 * Creates and initializes a 1D discrete quantum walk lattice with `sites` points.
 * Returns a Float32Array of size sites * 4: [reLeft, imLeft, reRight, imRight] per site.
 */
export function createQuantumLattice(
  sites: number,
  initialSpin: SpinorInitType = 'symmetric',
  centerSite?: number,
): Float32Array {
  const psi = new Float32Array(sites * 4);
  const mid = centerSite !== undefined ? centerSite : Math.floor(sites / 2);
  const offset = mid * 4;

  if (initialSpin === 'left') {
    psi[offset] = 1.0; // |L⟩
  } else if (initialSpin === 'right') {
    psi[offset + 2] = 1.0; // |R⟩
  } else {
    const invSqrt2 = 1.0 / Math.SQRT2;
    // Symmetric initial state at origin: (|L⟩ + i|R⟩) / √2
    psi[offset] = invSqrt2; // reLeft
    psi[offset + 1] = 0; // imLeft
    psi[offset + 2] = 0; // reRight
    psi[offset + 3] = invSqrt2; // imRight
  }

  return psi;
}

/**
 * Generates a quenched deterministic-or-random spatial disorder field in [-1, 1] for Anderson Localization.
 */
export function createDisorderField(length: number, seed = 1337): Float32Array {
  const field = new Float32Array(length);
  let s = seed >>> 0;
  for (let i = 0; i < length; i++) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    field[i] = (s / 0xffffffff) * 2.0 - 1.0;
  }
  return field;
}

/**
 * Computes site probability |ψ_L(x)|² + |ψ_R(x)|² at 1D lattice index x.
 */
export function getSiteProbability1D(psi: Float32Array, site: number): number {
  const o = site * 4;
  return (
    psi[o] * psi[o] +
    psi[o + 1] * psi[o + 1] +
    psi[o + 2] * psi[o + 2] +
    psi[o + 3] * psi[o + 3]
  );
}

/**
 * Executes one step of the 1D Discrete-Time Quantum Walk.
 * Supports SU(2) parameterized coins, Hadamard, Grover-biased, DFT (Fourier), Identity,
 * plus Anderson Localization spatial phase disorder and decoherence noise.
 */
export function stepQuantumWalk1D(
  psi: Float32Array,
  nextPsi: Float32Array,
  sites: number,
  coinAngleRad: number = Math.PI / 4,
  phaseShiftRad: number = 0,
  potentialWallSite?: number,
  potentialStrength = 0,
  options?: Step1DOptions,
): QuantumWalkStats {
  nextPsi.fill(0);

  const coinType = options?.coinType ?? 'hadamard';
  const disorderField = options?.disorderField;
  const disorderStrength = options?.disorderStrength ?? 0;
  const decoherenceRate = options?.decoherenceRate ?? 0;
  const openBoundaries = options?.openBoundaries ?? true;
  const wallSite = options?.potentialWallSite ?? potentialWallSite;
  const wallStrength = options?.potentialStrength ?? potentialStrength;

  // Grover 1D coin uses θ = π/3 (cos θ = 0.5, sin θ = √3/2) unless overridden
  const effectiveTheta =
    coinType === 'identity'
      ? 0
      : coinType === 'grover'
        ? Math.PI / 3
        : coinAngleRad;
  const cosTheta = Math.cos(effectiveTheta);
  const sinTheta = Math.sin(effectiveTheta);
  const cosPhi = Math.cos(phaseShiftRad);
  const sinPhi = Math.sin(phaseShiftRad);
  const invSqrt2 = 1.0 / Math.SQRT2;

  for (let x = 0; x < sites; x++) {
    const o = x * 4;
    const lr = psi[o];
    const li = psi[o + 1];
    const rr = psi[o + 2];
    const ri = psi[o + 3];

    if (lr === 0 && li === 0 && rr === 0 && ri === 0) continue;

    let curLr = 0;
    let curLi = 0;
    let curRr = 0;
    let curRi = 0;

    if (coinType === 'fourier') {
      // Unitary DFT coin: L' = (L + i R)/√2, R' = (L - i R)/√2
      curLr = invSqrt2 * (lr - ri);
      curLi = invSqrt2 * (li + rr);
      const baseRr = invSqrt2 * (lr + ri);
      const baseRi = invSqrt2 * (li - rr);
      curRr = baseRr * cosPhi - baseRi * sinPhi;
      curRi = baseRr * sinPhi + baseRi * cosPhi;
    } else if (coinType === 'classical') {
      const pSite = lr * lr + li * li + rr * rr + ri * ri;
      const amp = Math.sqrt(pSite * 0.5);
      curLr = amp;
      curLi = 0;
      curRr = 0;
      curRi = amp;
    } else if (coinType === 'identity') {
      curLr = lr;
      curLi = li;
      curRr = rr;
      curRi = ri;
    } else {
      // Unitary SU(2) coin C(θ, φ):
      // [L'] = [ cos(θ)        sin(θ)      ] [L]
      // [R']   [ sin(θ)e^iφ   -cos(θ)e^iφ  ] [R]
      curLr = cosTheta * lr + sinTheta * rr;
      curLi = cosTheta * li + sinTheta * ri;

      const baseRr = sinTheta * lr - cosTheta * rr;
      const baseRi = sinTheta * li - cosTheta * ri;

      curRr = baseRr * cosPhi - baseRi * sinPhi;
      curRi = baseRr * sinPhi + baseRi * cosPhi;
    }

    // Quenched spatial phase disorder (Anderson Localization) + Decoherence noise
    let totalPhaseKick = 0;
    if (disorderField && disorderStrength > 0) {
      totalPhaseKick += disorderField[x] * disorderStrength * Math.PI;
    }
    if (wallSite !== undefined && x === wallSite && wallStrength !== 0) {
      totalPhaseKick += wallStrength;
    }

    if (totalPhaseKick !== 0) {
      const cosV = Math.cos(totalPhaseKick);
      const sinV = Math.sin(totalPhaseKick);

      const nLr = curLr * cosV - curLi * sinV;
      const nLi = curLr * sinV + curLi * cosV;
      curLr = nLr;
      curLi = nLi;

      const nRr = curRr * cosV - curRi * sinV;
      const nRi = curRr * sinV + curRi * cosV;
      curRr = nRr;
      curRi = nRi;
    }

    // Decoherence random phase dephasing between chiral components
    if (decoherenceRate > 0) {
      if (Math.random() < decoherenceRate) {
        const noiseAngle = (Math.random() * 2 - 1) * Math.PI;
        const cn = Math.cos(noiseAngle);
        const sn = Math.sin(noiseAngle);
        const nRr = curRr * cn - curRi * sn;
        const nRi = curRr * sn + curRi * cn;
        curRr = nRr;
        curRi = nRi;
      }
    }

    // Conditional chiral spatial shift:
    // Left component (|L⟩) -> x - 1, Right component (|R⟩) -> x + 1
    if (openBoundaries) {
      if (x > 0) {
        const leftOffset = (x - 1) * 4;
        nextPsi[leftOffset] += curLr;
        nextPsi[leftOffset + 1] += curLi;
      } else {
        // Reflective boundary at x = 0 preserves unitarity
        nextPsi[2] += curLr;
        nextPsi[3] += curLi;
      }
      if (x < sites - 1) {
        const rightOffset = (x + 1) * 4;
        nextPsi[rightOffset + 2] += curRr;
        nextPsi[rightOffset + 3] += curRi;
      } else {
        // Reflective boundary at x = sites - 1 preserves unitarity
        const lastOffset = (sites - 1) * 4;
        nextPsi[lastOffset] += curRr;
        nextPsi[lastOffset + 1] += curRi;
      }
    } else {
      const leftX = (x - 1 + sites) % sites;
      const rightX = (x + 1) % sites;

      const leftOffset = leftX * 4;
      nextPsi[leftOffset] += curLr;
      nextPsi[leftOffset + 1] += curLi;

      const rightOffset = rightX * 4;
      nextPsi[rightOffset + 2] += curRr;
      nextPsi[rightOffset + 3] += curRi;
    }
  }

  return computeStats1D(nextPsi, sites);
}

/**
 * Computes norm sum, mean position, standard deviation σ, and origin localization ratio for 1D lattice.
 */
export function computeStats1D(psi: Float32Array, sites: number): QuantumWalkStats {
  let normSum = 0;
  let meanPos = 0;
  const mid = Math.floor(sites / 2);
  let centerBandProb = 0;

  for (let x = 0; x < sites; x++) {
    const o = x * 4;
    const prob =
      psi[o] * psi[o] +
      psi[o + 1] * psi[o + 1] +
      psi[o + 2] * psi[o + 2] +
      psi[o + 3] * psi[o + 3];
    normSum += prob;
    meanPos += x * prob;
    if (Math.abs(x - mid) <= 8) {
      centerBandProb += prob;
    }
  }

  if (normSum > 0) {
    meanPos /= normSum;
  }

  let varPos = 0;
  for (let x = 0; x < sites; x++) {
    const o = x * 4;
    const prob =
      psi[o] * psi[o] +
      psi[o + 1] * psi[o + 1] +
      psi[o + 2] * psi[o + 2] +
      psi[o + 3] * psi[o + 3];
    const diff = x - meanPos;
    varPos += diff * diff * prob;
  }

  if (normSum > 0) {
    varPos /= normSum;
  }

  return {
    normSum,
    meanPos,
    stdDevPos: Math.sqrt(Math.max(0, varPos)),
    localizationRatio: normSum > 0 ? centerBandProb / normSum : 0,
  };
}

/**
 * Projective Wavefunction Collapse in 1D (Born rule measurement).
 * Returns the collapsed site index and resets `psi` to an eigenstate at that site.
 */
export function collapseQuantumWalk1D(
  psi: Float32Array,
  sites: number,
  spinState: SpinorInitType = 'symmetric',
  preferredSite?: number,
): number {
  let total = 0;
  for (let x = 0; x < sites; x++) {
    total += getSiteProbability1D(psi, x);
  }
  const mid = Math.floor(sites / 2);
  if (total <= 0) return mid;

  let collapsedSite = mid;
  if (
    preferredSite !== undefined &&
    preferredSite >= 0 &&
    preferredSite < sites &&
    getSiteProbability1D(psi, preferredSite) > 1e-4
  ) {
    collapsedSite = preferredSite;
  } else {
    const rand = Math.random() * total;
    let acc = 0;
    for (let x = 0; x < sites; x++) {
      acc += getSiteProbability1D(psi, x);
      if (rand <= acc) {
        collapsedSite = x;
        break;
      }
    }
  }

  psi.fill(0);
  const o = collapsedSite * 4;
  if (spinState === 'left') {
    psi[o] = 1.0;
  } else if (spinState === 'right') {
    psi[o + 2] = 1.0;
  } else {
    const invSqrt2 = 1.0 / Math.SQRT2;
    psi[o] = invSqrt2;
    psi[o + 3] = invSqrt2;
  }

  return collapsedSite;
}

/**
 * Creates a 2D discrete quantum walk lattice of dimensions `gridSize x gridSize`.
 * Each site (x, y) holds 4 complex amplitudes: [L_re, L_im, R_re, R_im, U_re, U_im, D_re, D_im] (8 floats).
 */
export function createQuantumLattice2D(
  gridSize: number,
  initialSpin: SpinorInitType = 'symmetric',
): Float32Array {
  const psi2D = new Float32Array(gridSize * gridSize * 8);
  const mid = Math.floor(gridSize / 2);
  const o = (mid * gridSize + mid) * 8;

  if (initialSpin === 'left') {
    // Biased left-up chiral state
    const invSqrt2 = 1.0 / Math.SQRT2;
    psi2D[o] = invSqrt2; // L_re
    psi2D[o + 4] = invSqrt2; // U_re
  } else if (initialSpin === 'right') {
    // Biased right-down chiral state
    const invSqrt2 = 1.0 / Math.SQRT2;
    psi2D[o + 2] = invSqrt2; // R_re
    psi2D[o + 6] = invSqrt2; // D_re
  } else {
    // Symmetric non-localizing 4-state superposition: (|L⟩ - |R⟩ + i|U⟩ - i|D⟩) / 2
    psi2D[o] = 0.5; // L_re
    psi2D[o + 2] = -0.5; // R_re
    psi2D[o + 5] = 0.5; // U_im
    psi2D[o + 7] = -0.5; // D_im
  }

  return psi2D;
}

/**
 * Steps a 2D Discrete-Time Quantum Walk using the 4x4 Grover diffusion operator G_4 = 2|s⟩⟨s| - I,
 * 2D Hadamard (H_2 ⊗ H_2), or 2D DFT_4 coin, plus optional Anderson disorder & decoherence.
 */
export function stepQuantumWalk2D(
  psi2D: Float32Array,
  nextPsi2D: Float32Array,
  gridSize: number,
  coinType: CoinOperatorType = 'grover',
  disorderField2D?: Float32Array,
  disorderStrength = 0,
  decoherenceRate = 0,
): QuantumWalkStats {
  nextPsi2D.fill(0);

  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      const idx = y * gridSize + x;
      const o = idx * 8;

      const lRe = psi2D[o];
      const lIm = psi2D[o + 1];
      const rRe = psi2D[o + 2];
      const rIm = psi2D[o + 3];
      const uRe = psi2D[o + 4];
      const uIm = psi2D[o + 5];
      const dRe = psi2D[o + 6];
      const dIm = psi2D[o + 7];

      if (
        lRe === 0 &&
        lIm === 0 &&
        rRe === 0 &&
        rIm === 0 &&
        uRe === 0 &&
        uIm === 0 &&
        dRe === 0 &&
        dIm === 0
      ) {
        continue;
      }

      let nlRe = 0,
        nlIm = 0,
        nrRe = 0,
        nrIm = 0,
        nuRe = 0,
        nuIm = 0,
        ndRe = 0,
        ndIm = 0;

      if (coinType === 'hadamard') {
        // H_2 ⊗ H_2 (4x4 Hadamard)
        nlRe = 0.5 * (lRe + rRe + uRe + dRe);
        nlIm = 0.5 * (lIm + rIm + uIm + dIm);
        nrRe = 0.5 * (lRe - rRe + uRe - dRe);
        nrIm = 0.5 * (lIm - rIm + uIm - dIm);
        nuRe = 0.5 * (lRe + rRe - uRe - dRe);
        nuIm = 0.5 * (lIm + rIm - uIm - dIm);
        ndRe = 0.5 * (lRe - rRe - uRe + dRe);
        ndIm = 0.5 * (lIm - rIm - uIm + dIm);
      } else if (coinType === 'fourier') {
        // 4x4 Discrete Fourier Transform Coin (F_4)
        nlRe = 0.5 * (lRe + rRe + uRe + dRe);
        nlIm = 0.5 * (lIm + rIm + uIm + dIm);
        // k=1: [1, i, -1, -i]
        nrRe = 0.5 * (lRe - rIm - uRe + dIm);
        nrIm = 0.5 * (lIm + rRe - uIm - dRe);
        // k=2: [1, -1, 1, -1]
        nuRe = 0.5 * (lRe - rRe + uRe - dRe);
        nuIm = 0.5 * (lIm - rIm + uIm - dIm);
        // k=3: [1, -i, -1, i]
        ndRe = 0.5 * (lRe + rIm - uRe - dIm);
        ndIm = 0.5 * (lIm - rRe - uIm + dRe);
      } else if (coinType === 'identity') {
        nlRe = lRe;
        nlIm = lIm;
        nrRe = rRe;
        nrIm = rIm;
        nuRe = uRe;
        nuIm = uIm;
        ndRe = dRe;
        ndIm = dIm;
      } else if (coinType === 'classical') {
        const pSite =
          lRe * lRe +
          lIm * lIm +
          rRe * rRe +
          rIm * rIm +
          uRe * uRe +
          uIm * uIm +
          dRe * dRe +
          dIm * dIm;
        const amp = Math.sqrt(pSite * 0.25);
        nlRe = amp;
        nrIm = amp;
        nuRe = -amp;
        ndIm = -amp;
      } else {
        // Default: 4x4 Grover Diffusion Operator G_4 = 2|s⟩⟨s| - I
        const meanRe = 0.5 * (lRe + rRe + uRe + dRe);
        const meanIm = 0.5 * (lIm + rIm + uIm + dIm);
        nlRe = meanRe - lRe;
        nlIm = meanIm - lIm;
        nrRe = meanRe - rRe;
        nrIm = meanIm - rIm;
        nuRe = meanRe - uRe;
        nuIm = meanIm - uIm;
        ndRe = meanRe - dRe;
        ndIm = meanIm - dIm;
      }

      // Quenched 2D Anderson phase disorder + decoherence
      let phaseKick = 0;
      if (disorderField2D && disorderStrength > 0) {
        phaseKick += disorderField2D[idx] * disorderStrength * Math.PI;
      }
      if (decoherenceRate > 0 && Math.random() < decoherenceRate) {
        phaseKick += (Math.random() * 2 - 1) * Math.PI;
      }

      if (phaseKick !== 0) {
        const cv = Math.cos(phaseKick);
        const sv = Math.sin(phaseKick);
        let tr = nlRe * cv - nlIm * sv;
        nlIm = nlRe * sv + nlIm * cv;
        nlRe = tr;

        tr = nrRe * cv - nrIm * sv;
        nrIm = nrRe * sv + nrIm * cv;
        nrRe = tr;

        tr = nuRe * cv - nuIm * sv;
        nuIm = nuRe * sv + nuIm * cv;
        nuRe = tr;

        tr = ndRe * cv - ndIm * sv;
        ndIm = ndRe * sv + ndIm * cv;
        ndRe = tr;
      }

      // Conditional 2D Chiral Shifts with reflective boundary conditions
      // Left: x - 1
      if (x > 0) {
        const t = (y * gridSize + (x - 1)) * 8;
        nextPsi2D[t] += nlRe;
        nextPsi2D[t + 1] += nlIm;
      } else {
        const t = (y * gridSize + x) * 8;
        nextPsi2D[t + 2] += nlRe;
        nextPsi2D[t + 3] += nlIm;
      }

      // Right: x + 1
      if (x < gridSize - 1) {
        const t = (y * gridSize + (x + 1)) * 8;
        nextPsi2D[t + 2] += nrRe;
        nextPsi2D[t + 3] += nrIm;
      } else {
        const t = (y * gridSize + x) * 8;
        nextPsi2D[t] += nrRe;
        nextPsi2D[t + 1] += nrIm;
      }

      // Up: y - 1
      if (y > 0) {
        const t = ((y - 1) * gridSize + x) * 8;
        nextPsi2D[t + 4] += nuRe;
        nextPsi2D[t + 5] += nuIm;
      } else {
        const t = (y * gridSize + x) * 8;
        nextPsi2D[t + 6] += nuRe;
        nextPsi2D[t + 7] += nuIm;
      }

      // Down: y + 1
      if (y < gridSize - 1) {
        const t = ((y + 1) * gridSize + x) * 8;
        nextPsi2D[t + 6] += ndRe;
        nextPsi2D[t + 7] += ndIm;
      } else {
        const t = (y * gridSize + x) * 8;
        nextPsi2D[t + 4] += ndRe;
        nextPsi2D[t + 5] += ndIm;
      }
    }
  }

  const mid = Math.floor(gridSize / 2);
  let normSum = 0;
  let radialVar = 0;
  let centerBandProb = 0;

  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      const o = (y * gridSize + x) * 8;
      const p =
        nextPsi2D[o] * nextPsi2D[o] +
        nextPsi2D[o + 1] * nextPsi2D[o + 1] +
        nextPsi2D[o + 2] * nextPsi2D[o + 2] +
        nextPsi2D[o + 3] * nextPsi2D[o + 3] +
        nextPsi2D[o + 4] * nextPsi2D[o + 4] +
        nextPsi2D[o + 5] * nextPsi2D[o + 5] +
        nextPsi2D[o + 6] * nextPsi2D[o + 6] +
        nextPsi2D[o + 7] * nextPsi2D[o + 7];
      normSum += p;
      const dx = x - mid;
      const dy = y - mid;
      const r2 = dx * dx + dy * dy;
      radialVar += r2 * p;
      if (r2 <= 9) {
        centerBandProb += p;
      }
    }
  }

  if (normSum > 0) {
    radialVar /= normSum;
  }

  return {
    normSum,
    meanPos: mid,
    stdDevPos: Math.sqrt(Math.max(0, radialVar)),
    localizationRatio: normSum > 0 ? centerBandProb / normSum : 0,
  };
}

/**
 * Projective Wavefunction Collapse in 2D (Born rule measurement).
 * Returns [collapsedX, collapsedY] and resets `psi2D` to an eigenstate at that site.
 */
export function collapseQuantumWalk2D(
  psi2D: Float32Array,
  gridSize: number,
  spinState: SpinorInitType = 'symmetric',
): [number, number] {
  const totalCells = gridSize * gridSize;
  let total = 0;
  for (let i = 0; i < totalCells; i++) {
    const o = i * 8;
    total +=
      psi2D[o] * psi2D[o] +
      psi2D[o + 1] * psi2D[o + 1] +
      psi2D[o + 2] * psi2D[o + 2] +
      psi2D[o + 3] * psi2D[o + 3] +
      psi2D[o + 4] * psi2D[o + 4] +
      psi2D[o + 5] * psi2D[o + 5] +
      psi2D[o + 6] * psi2D[o + 6] +
      psi2D[o + 7] * psi2D[o + 7];
  }
  const mid = Math.floor(gridSize / 2);
  if (total <= 0) return [mid, mid];

  const rand = Math.random() * total;
  let acc = 0;
  let chosenIdx = mid * gridSize + mid;
  for (let i = 0; i < totalCells; i++) {
    const o = i * 8;
    const p =
      psi2D[o] * psi2D[o] +
      psi2D[o + 1] * psi2D[o + 1] +
      psi2D[o + 2] * psi2D[o + 2] +
      psi2D[o + 3] * psi2D[o + 3] +
      psi2D[o + 4] * psi2D[o + 4] +
      psi2D[o + 5] * psi2D[o + 5] +
      psi2D[o + 6] * psi2D[o + 6] +
      psi2D[o + 7] * psi2D[o + 7];
    acc += p;
    if (rand <= acc) {
      chosenIdx = i;
      break;
    }
  }

  psi2D.fill(0);
  const o = chosenIdx * 8;
  if (spinState === 'left') {
    const invSqrt2 = 1.0 / Math.SQRT2;
    psi2D[o] = invSqrt2;
    psi2D[o + 4] = invSqrt2;
  } else if (spinState === 'right') {
    const invSqrt2 = 1.0 / Math.SQRT2;
    psi2D[o + 2] = invSqrt2;
    psi2D[o + 6] = invSqrt2;
  } else {
    psi2D[o] = 0.5;
    psi2D[o + 2] = -0.5;
    psi2D[o + 5] = 0.5;
    psi2D[o + 7] = -0.5;
  }

  const cx = chosenIdx % gridSize;
  const cy = Math.floor(chosenIdx / gridSize);
  return [cx, cy];
}
