/**
 * Strange Attractors 3D Phase-Space Manifold Pure Functional Core.
 * - 4th-order Runge-Kutta (RK4) numerical ODE integrator (both pure and zero-allocation TypedArray SoA)
 * - 7 canonical 3D chaotic attractors: Aizawa, Lorenz, Thomas, Rössler, Halvorsen, Chen, Dadras
 * - Lyapunov perturbation swarm divergence & twin butterfly trajectory metrics
 * - Poincaré Z-section plane crossing detector & linear phase interpolator
 * - 3D rotation + perspective projection with near-plane guard (depth > 15 / z2 > -550)
 */

export type AttractorType =
  | 'aizawa'
  | 'lorenz'
  | 'thomas'
  | 'rossler'
  | 'halvorsen'
  | 'chen'
  | 'dadras';

export type AttractorRegime = 'stream' | 'lyapunov' | 'poincare' | 'anaglyph';

export interface AttractorDerivative {
  dx: number;
  dy: number;
  dz: number;
}

/**
 * Zero-allocation derivative evaluation into a 3-element Float64Array [dx, dy, dz].
 * `chaosMod` (default 1.0) scales the primary bifurcation/folding parameter of each system.
 */
export function computeAttractorDerivatives(
  type: AttractorType,
  x: number,
  y: number,
  z: number,
  chaosMod: number,
  out: Float64Array,
): void {
  switch (type) {
    case 'aizawa': {
      const a = 0.95 * chaosMod;
      const b = 0.7;
      const c = 0.6;
      const d = 3.5;
      const e = 0.25;
      const f = 0.1;
      out[0] = (z - b) * x - d * y;
      out[1] = d * x + (z - b) * y;
      out[2] =
        c +
        a * z -
        (z * z * z) / 3 -
        (x * x + y * y) * (1 + e * z) +
        f * z * (x * x * x);
      return;
    }
    case 'lorenz': {
      const sigma = 10.0;
      const rho = 28.0 * chaosMod;
      const beta = 8.0 / 3.0;
      out[0] = sigma * (y - x);
      out[1] = x * (rho - z) - y;
      out[2] = x * y - beta * z;
      return;
    }
    case 'thomas': {
      const b = 0.208186 / Math.max(0.5, chaosMod);
      out[0] = Math.sin(y) - b * x;
      out[1] = Math.sin(z) - b * y;
      out[2] = Math.sin(x) - b * z;
      return;
    }
    case 'rossler': {
      const a = 0.2;
      const b = 0.2;
      const c = 5.7 * chaosMod;
      out[0] = -y - z;
      out[1] = x + a * y;
      out[2] = b + z * (x - c);
      return;
    }
    case 'halvorsen': {
      const a = 1.89 * chaosMod;
      out[0] = -a * x - 4 * y - 4 * z - y * y;
      out[1] = -a * y - 4 * z - 4 * x - z * z;
      out[2] = -a * z - 4 * x - 4 * y - x * x;
      return;
    }
    case 'chen': {
      const a = 35.0;
      const b = 3.0;
      const c = 28.0 * chaosMod;
      out[0] = a * (y - x);
      out[1] = (c - a) * x - x * z + c * y;
      out[2] = x * y - b * z;
      return;
    }
    case 'dadras': {
      const a = 3.0;
      const b = 2.7 * chaosMod;
      const c = 1.7;
      const d = 2.0;
      const e = 9.0;
      out[0] = y - a * x + b * y * z;
      out[1] = c * y - x * z + z;
      out[2] = d * x * y - e * z;
      return;
    }
  }
}

export function evalAttractorDeriv(
  type: AttractorType,
  x: number,
  y: number,
  z: number,
  chaosMod = 1.0,
): AttractorDerivative {
  const scratch = new Float64Array(3);
  computeAttractorDerivatives(type, x, y, z, chaosMod, scratch);
  return { dx: scratch[0], dy: scratch[1], dz: scratch[2] };
}

// Module-scoped RK4 scratch buffers for zero-allocation hot loops
const rkK1 = new Float64Array(3);
const rkK2 = new Float64Array(3);
const rkK3 = new Float64Array(3);
const rkK4 = new Float64Array(3);

/**
 * 4th-order Runge-Kutta ODE step for 3D chaotic attractors.
 */
export function stepAttractorRK4(
  type: AttractorType,
  x: number,
  y: number,
  z: number,
  dt: number,
  chaosMod = 1.0,
): { x: number; y: number; z: number; speed: number } {
  computeAttractorDerivatives(type, x, y, z, chaosMod, rkK1);
  computeAttractorDerivatives(
    type,
    x + 0.5 * dt * rkK1[0],
    y + 0.5 * dt * rkK1[1],
    z + 0.5 * dt * rkK1[2],
    chaosMod,
    rkK2,
  );
  computeAttractorDerivatives(
    type,
    x + 0.5 * dt * rkK2[0],
    y + 0.5 * dt * rkK2[1],
    z + 0.5 * dt * rkK2[2],
    chaosMod,
    rkK3,
  );
  computeAttractorDerivatives(
    type,
    x + dt * rkK3[0],
    y + dt * rkK3[1],
    z + dt * rkK3[2],
    chaosMod,
    rkK4,
  );

  const dx = (dt / 6) * (rkK1[0] + 2 * rkK2[0] + 2 * rkK3[0] + rkK4[0]);
  const dy = (dt / 6) * (rkK1[1] + 2 * rkK2[1] + 2 * rkK3[1] + rkK4[1]);
  const dz = (dt / 6) * (rkK1[2] + 2 * rkK2[2] + 2 * rkK3[2] + rkK4[2]);

  const nextX = x + dx;
  const nextY = y + dy;
  const nextZ = z + dz;
  const speed = dt > 0 ? Math.sqrt(dx * dx + dy * dy + dz * dz) / dt : 0;

  return { x: nextX, y: nextY, z: nextZ, speed };
}

/**
 * Zero-allocation in-place RK4 step over flat SoA Float32Array [x, y, z, speed].
 * Includes NaN/divergence respawn guard (`!Number.isFinite` or `|coord| > 200`).
 */
export function stepParticleSwarmRK4(
  pData: Float32Array,
  prevZ: Float32Array,
  activeCount: number,
  type: AttractorType,
  subDt: number,
  chaosMod = 1.0,
): number {
  let totalVel = 0;
  for (let i = 0; i < activeCount; i++) {
    const o = i * 4;
    const px0 = pData[o];
    const py0 = pData[o + 1];
    const pz0 = pData[o + 2];
    prevZ[i] = pz0;

    computeAttractorDerivatives(type, px0, py0, pz0, chaosMod, rkK1);
    computeAttractorDerivatives(
      type,
      px0 + 0.5 * subDt * rkK1[0],
      py0 + 0.5 * subDt * rkK1[1],
      pz0 + 0.5 * subDt * rkK1[2],
      chaosMod,
      rkK2,
    );
    computeAttractorDerivatives(
      type,
      px0 + 0.5 * subDt * rkK2[0],
      py0 + 0.5 * subDt * rkK2[1],
      pz0 + 0.5 * subDt * rkK2[2],
      chaosMod,
      rkK3,
    );
    computeAttractorDerivatives(
      type,
      px0 + subDt * rkK3[0],
      py0 + subDt * rkK3[1],
      pz0 + subDt * rkK3[2],
      chaosMod,
      rkK4,
    );

    const dx = (subDt / 6) * (rkK1[0] + 2 * rkK2[0] + 2 * rkK3[0] + rkK4[0]);
    const dy = (subDt / 6) * (rkK1[1] + 2 * rkK2[1] + 2 * rkK3[1] + rkK4[1]);
    const dz = (subDt / 6) * (rkK1[2] + 2 * rkK2[2] + 2 * rkK3[2] + rkK4[2]);

    const nx = px0 + dx;
    const ny = py0 + dy;
    const nz = pz0 + dz;

    if (
      !Number.isFinite(nx) ||
      !Number.isFinite(ny) ||
      !Number.isFinite(nz) ||
      Math.abs(nx) > 200 ||
      Math.abs(ny) > 200 ||
      Math.abs(nz) > 200
    ) {
      pData[o] = (Math.random() - 0.5) * 2;
      pData[o + 1] = (Math.random() - 0.5) * 2;
      pData[o + 2] = type === 'lorenz' || type === 'chen' ? 15 + (Math.random() - 0.5) * 4 : (Math.random() - 0.5) * 2;
      pData[o + 3] = 0;
      prevZ[i] = pData[o + 2];
      continue;
    }

    const spd = subDt > 0 ? Math.sqrt(dx * dx + dy * dy + dz * dz) / subDt : 0;
    pData[o] = nx;
    pData[o + 1] = ny;
    pData[o + 2] = nz;
    pData[o + 3] = spd;
    totalVel += spd;
  }
  return totalVel;
}

export function getScaleForAttractor(type: AttractorType): number {
  switch (type) {
    case 'aizawa':
      return 130;
    case 'lorenz':
      return 9.5;
    case 'thomas':
      return 65;
    case 'rossler':
      return 16;
    case 'halvorsen':
      return 18;
    case 'chen':
      return 8.5;
    case 'dadras':
      return 18;
  }
}

export function getDtForAttractor(type: AttractorType): number {
  switch (type) {
    case 'aizawa':
      return 0.008;
    case 'lorenz':
      return 0.005;
    case 'thomas':
      return 0.04;
    case 'rossler':
      return 0.015;
    case 'halvorsen':
      return 0.005;
    case 'chen':
      return 0.0025;
    case 'dadras':
      return 0.006;
  }
}

export function getCenterOffsetInto(type: AttractorType, out: Float64Array): void {
  out[0] = 0;
  out[1] = 0;
  switch (type) {
    case 'lorenz':
      out[2] = -25;
      return;
    case 'chen':
      out[2] = -22;
      return;
    case 'rossler':
      out[2] = -10;
      return;
    default:
      out[2] = 0;
      return;
  }
}

/**
 * Computes average Euclidean divergence from focal particle 0 across the swarm
 * and estimates the instantaneous Lyapunov divergence ratio.
 */
export function computeSwarmDivergence(
  pData: Float32Array,
  activeCount: number,
  initialDelta = 1e-4,
): { meanSpread: number; logRatio: number } {
  if (activeCount <= 1) return { meanSpread: 0, logRatio: 0 };
  const x0 = pData[0];
  const y0 = pData[1];
  const z0 = pData[2];
  let sumDist = 0;
  const sampleCount = Math.min(activeCount, 256);
  for (let i = 1; i < sampleCount; i++) {
    const o = i * 4;
    const dx = pData[o] - x0;
    const dy = pData[o + 1] - y0;
    const dz = pData[o + 2] - z0;
    sumDist += Math.sqrt(dx * dx + dy * dy + dz * dz);
  }
  const meanSpread = sumDist / (sampleCount - 1);
  const ratio = Math.max(1, meanSpread / Math.max(1e-9, initialDelta));
  return {
    meanSpread,
    logRatio: Math.log(ratio),
  };
}

/**
 * 3D rotation + perspective projection with near-plane guard (depth > 15).
 */
export function project3DPoint(
  x: number,
  y: number,
  z: number,
  yaw: number,
  pitch: number,
  fovScale: number,
  cameraDist: number,
): { sx: number; sy: number; depth: number; visible: boolean } {
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);

  // Rotation around Y-axis (yaw)
  const x1 = x * cosY - z * sinY;
  const z1 = x * sinY + z * cosY;

  // Rotation around X-axis (pitch)
  const y2 = y * cosP - z1 * sinP;
  const z2 = y * sinP + z1 * cosP;

  const depth = z2 + cameraDist;
  const visible = depth > 15 && z2 > -550;

  if (!visible || depth <= 0) {
    return { sx: 0, sy: 0, depth, visible: false };
  }

  const sx = (x1 / depth) * fovScale;
  const sy = (-y2 / depth) * fovScale;

  return { sx, sy, depth, visible: true };
}
