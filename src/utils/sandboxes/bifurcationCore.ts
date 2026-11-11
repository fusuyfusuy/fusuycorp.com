/**
 * Bifurcation Diagram, Feigenbaum Universality & Cobweb Orbit Pure Functional Core.
 * - 5 canonical 1D unimodal chaotic map families: Logistic, Sine, Tent, Gauss, Ricker
 * - Analytical first-order derivatives for finite-time Lyapunov exponent λ(r)
 * - Orbit settling, period detection, and Cobweb diagram (x_{n+1} = f(x_n)) trajectory generation
 */

export type MapFamily = 'logistic' | 'sine' | 'tent' | 'gauss' | 'ricker';

export const FEIGENBAUM_DELTA = 4.669201609102990671853;
export const FEIGENBAUM_ALPHA = 2.502907875095892822283;

export interface FeigenbaumLandmark {
  r: number;
  label: string;
  period: string;
}

export const BIFURCATION_LANDMARKS: readonly FeigenbaumLandmark[] = [
  { r: 3.0, label: 'r₁ = 3.0000', period: 'P1→P2' },
  { r: 3.44949, label: 'r₂ = 3.4495', period: 'P2→P4' },
  { r: 3.54409, label: 'r₃ = 3.5441', period: 'P4→P8' },
  { r: 3.5699456, label: 'r∞ = 3.5699', period: 'CHAOS' },
  { r: 3.828427, label: 'r_P3 = 3.8284', period: 'P3 ISLAND' },
];

export interface ChaoticMapStep {
  nextX: number;
  derivative: number;
}

/**
 * Evaluates f_r(x) and analytical f'_r(x) for the given 1D chaotic map family on x in [0, 1].
 */
export function evaluateChaoticMap(family: MapFamily, r: number, x: number): ChaoticMapStep {
  if (!Number.isFinite(r) || !Number.isFinite(x)) {
    return { nextX: 0.499, derivative: 0 };
  }
  r = Math.max(-1e6, Math.min(1e6, r));
  x = Math.max(-1e6, Math.min(1e6, x));
  switch (family) {
    case 'logistic': {
      // f_r(x) = r * x * (1 - x)
      // f'_r(x) = r * (1 - 2 * x)
      const nextX = r * x * (1.0 - x);
      const derivative = r * (1.0 - 2.0 * x);
      return { nextX, derivative };
    }
    case 'sine': {
      // f_r(x) = (r / 4) * sin(pi * x)
      // f'_r(x) = (r * pi / 4) * cos(pi * x)
      const nextX = (r / 4.0) * Math.sin(Math.PI * x);
      const derivative = ((r * Math.PI) / 4.0) * Math.cos(Math.PI * x);
      return { nextX, derivative };
    }
    case 'tent': {
      // Supports direct tent slope r in [0, 2] as well as [2.8, 4.0] viewport sweep mapped to mu in [1.0, 2.0]
      const mu = r <= 2.0001 ? Math.max(0, r) : Math.max(0.5, Math.min(2.0, 1.0 + (r - 2.8) / 1.2));
      if (x < 0.5) {
        return { nextX: mu * x, derivative: mu };
      } else if (x > 0.5) {
        return { nextX: mu * (1.0 - x), derivative: -mu };
      }
      return { nextX: mu * 0.5, derivative: 0 };
    }
    case 'gauss': {
      // Gauss "Mouse" map u_{n+1} = exp(-alpha * u_n^2) + beta normalized to x in [0, 1]
      const alpha = 6.2;
      const clampedR = Math.max(-10, Math.min(20, r));
      const beta = -0.9 + 0.65 * ((clampedR - 2.8) / 1.2);
      const u = 1.9 * x - 0.9;
      const expTerm = Math.exp(-alpha * u * u);
      const nextU = expTerm + beta;
      const nextX = Math.max(0.0, Math.min(1.0, (nextU + 0.9) / 1.9));
      const derivative = -2.0 * alpha * u * expTerm;
      return { nextX, derivative };
    }
    case 'ricker': {
      // Ricker population map u_{n+1} = u_n * exp(rho * (1 - u_n)) normalized to x in [0, 1]
      const rho = Math.max(0.5, Math.min(20.0, 1.8 + 1.8 * ((r - 2.8) / 1.2)));
      const u = Math.max(0.0, 4.0 * x);
      const expArg = Math.max(-80.0, Math.min(80.0, rho * (1.0 - u)));
      const expTerm = Math.exp(expArg);
      const nextU = u === 0 ? 0 : u * expTerm;
      const nextX = Math.max(0.0, Math.min(1.0, nextU / 4.0));
      const derivative = (1.0 - rho * u) * expTerm;
      return { nextX, derivative };
    }
    default:
      return { nextX: 0.499, derivative: 0 };
  }
}

/**
 * Computes asymptotic attractor orbit, finite-time Lyapunov exponent λ(r), and detected cycle period:
 * λ(r) = (1 / N) * ∑ ln |f'_r(x_n)|
 */
export function computeOrbitAndLyapunov(
  family: MapFamily,
  r: number,
  warmupSteps: number,
  sampleSteps: number,
  outOrbit: Float32Array,
  initialX = 0.499,
): { lyapunov: number; period: number } {
  const safeR = Number.isFinite(r) ? r : 3.569946;
  const safeWarmup = Number.isFinite(warmupSteps) ? Math.max(0, Math.min(10000, Math.floor(warmupSteps))) : 0;
  let x = Number.isFinite(initialX) && initialX > 0 && initialX < 1 ? initialX : 0.499;

  // Asymptotic warmup to settle onto the steady-state attractor manifold
  for (let i = 0; i < safeWarmup; i++) {
    const res = evaluateChaoticMap(family, safeR, x);
    x = res.nextX;
    if (!Number.isFinite(x) || x < 0 || x > 1) {
      x = 0.499;
    }
  }

  let sumLogDeriv = 0;
  const orbitLen = outOrbit.length;
  const maxSamples = Math.max(16384, orbitLen);
  const numSamples = Number.isFinite(sampleSteps) ? Math.max(1, Math.min(maxSamples, Math.floor(sampleSteps))) : 1;

  for (let i = 0; i < numSamples; i++) {
    const res = evaluateChaoticMap(family, safeR, x);
    x = res.nextX;
    if (!Number.isFinite(x) || x < 0 || x > 1) {
      x = 0.499;
    }
    if (i < orbitLen) {
      outOrbit[i] = x;
    }
    const absDeriv = Number.isFinite(res.derivative) ? Math.abs(res.derivative) : 0;
    sumLogDeriv += Math.log(Math.max(1e-12, Math.min(1e12, absDeriv)));
  }

  const lyapunov = sumLogDeriv / numSamples;

  // Detect cycle period (up to period 16) from the tail of outOrbit
  const filled = Math.min(orbitLen, numSamples);
  let period = 0;
  if (filled >= 32 && lyapunov < 0.015) {
    const last = outOrbit[filled - 1];
    for (let p = 1; p <= 16; p++) {
      if (
        Math.abs(outOrbit[filled - 1 - p] - last) < 1e-3 &&
        Math.abs(outOrbit[filled - 1 - 2 * p] - last) < 1e-3
      ) {
        period = p;
        break;
      }
    }
  }

  return { lyapunov, period };
}

/**
 * Generates interleaved (x, y) vertices in [0, 1]^2 for a Cobweb diagram:
 * (x_0, 0) -> (x_0, x_1) -> (x_1, x_1) -> (x_1, x_2) -> ...
 * Returns the number of vertices written (each vertex occupies 2 floats in outPoints).
 */
export function computeCobwebTrajectory(
  family: MapFamily,
  r: number,
  x0: number,
  steps: number,
  outPoints: Float32Array,
): number {
  const maxVertices = Math.floor(outPoints.length / 2);
  if (maxVertices < 2) return 0;

  const safeR = Number.isFinite(r) ? r : 3.569946;
  const safeSteps = Number.isFinite(steps) ? Math.max(0, Math.floor(steps)) : 0;
  let x = Math.max(0.001, Math.min(0.999, Number.isFinite(x0) ? x0 : 0.5));
  let vIdx = 0;

  // Start on the horizontal axis at (x0, 0)
  outPoints[vIdx * 2] = x;
  outPoints[vIdx * 2 + 1] = 0;
  vIdx++;

  const totalSteps = Math.min(safeSteps, Math.floor((maxVertices - 1) / 2));
  for (let i = 0; i < totalSteps; i++) {
    const { nextX } = evaluateChaoticMap(family, safeR, x);
    const y = Math.max(0.0, Math.min(1.0, Number.isFinite(nextX) ? nextX : 0.5));

    // Vertical projection to map curve: (x_n, f(x_n))
    outPoints[vIdx * 2] = x;
    outPoints[vIdx * 2 + 1] = y;
    vIdx++;

    // Horizontal projection to identity diagonal y = x: (x_{n+1}, x_{n+1})
    outPoints[vIdx * 2] = y;
    outPoints[vIdx * 2 + 1] = y;
    vIdx++;

    x = y;
  }

  return vIdx;
}
