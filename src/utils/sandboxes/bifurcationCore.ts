/**
 * Bifurcation Diagram & Lyapunov Exponent Pure Functional Core.
 * - Logistic, Sine, and Tent 1D iterative map families
 * - Analytical first-order derivatives for Lyapunov calculations
 * - Orbit computation and Lyapunov exponent estimation
 */

export type MapFamily = 'logistic' | 'sine' | 'tent';

export interface ChaoticMapStep {
  nextX: number;
  derivative: number;
}

/**
 * Evaluates f_r(x) and analytical f'_r(x) for the given 1D chaotic map family.
 */
export function evaluateChaoticMap(family: MapFamily, r: number, x: number): ChaoticMapStep {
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
      // f_r(x) = r * min(x, 1 - x)
      // f'_r(x) = r if x < 0.5, -r if x > 0.5, 0 at 0.5
      let nextX: number;
      let derivative: number;
      if (x < 0.5) {
        nextX = r * x;
        derivative = r;
      } else if (x > 0.5) {
        nextX = r * (1.0 - x);
        derivative = -r;
      } else {
        nextX = r * 0.5;
        derivative = 0;
      }
      return { nextX, derivative };
    }
  }
}

/**
 * Computes asymptotic attractor orbit and exact finite-time Lyapunov exponent:
 * λ(r) = (1 / N) * ∑ ln |f'_r(x_n)|
 */
export function computeOrbitAndLyapunov(
  family: MapFamily,
  r: number,
  warmupSteps: number,
  sampleSteps: number,
  outOrbit: Float32Array,
): { lyapunov: number } {
  let x = 0.499;

  // Asymptotic warmup to reach the steady-state attractor / manifold
  for (let i = 0; i < warmupSteps; i++) {
    const res = evaluateChaoticMap(family, r, x);
    x = res.nextX;
    // Guard against runaway/NaN
    if (!Number.isFinite(x) || x < 0 || x > 1) {
      x = 0.499;
    }
  }

  let sumLogDeriv = 0;
  const orbitLen = outOrbit.length;
  const numSamples = Math.max(1, sampleSteps);

  for (let i = 0; i < numSamples; i++) {
    const res = evaluateChaoticMap(family, r, x);
    x = res.nextX;
    if (i < orbitLen) {
      outOrbit[i] = x;
    }
    const absDeriv = Math.abs(res.derivative);
    sumLogDeriv += Math.log(Math.max(1e-12, absDeriv));
  }

  const lyapunov = sumLogDeriv / numSamples;
  return { lyapunov };
}
