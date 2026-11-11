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
  if (!out || out.length < 3) return;
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z) || !Number.isFinite(chaosMod)) {
    out[0] = 0;
    out[1] = 0;
    out[2] = 0;
    return;
  }
  x = Math.max(-1e6, Math.min(1e6, x));
  y = Math.max(-1e6, Math.min(1e6, y));
  z = Math.max(-1e6, Math.min(1e6, z));
  chaosMod = Math.max(-1e4, Math.min(1e4, chaosMod));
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
    default: {
      out[0] = 0;
      out[1] = 0;
      out[2] = 0;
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
  let curX = Number.isFinite(x) && Math.abs(x) <= 200 ? x : 0.1;
  let curY = Number.isFinite(y) && Math.abs(y) <= 200 ? y : 0.0;
  let curZ =
    Number.isFinite(z) && Math.abs(z) <= 200
      ? z
      : type === 'lorenz' || type === 'chen'
        ? 15
        : 0.1;
  const safeMod = Number.isFinite(chaosMod) ? Math.max(0.1, Math.min(5.0, chaosMod)) : 1.0;

  if (!Number.isFinite(dt) || dt === 0) {
    return { x: curX, y: curY, z: curZ, speed: 0 };
  }

  const clampedDt = Math.max(-0.5, Math.min(0.5, dt));
  const maxStep = Math.max(1e-4, getDtForAttractor(type) * 2.5);
  const steps = Math.max(1, Math.ceil(Math.abs(clampedDt) / maxStep));
  const subDt = clampedDt / steps;
  let speed = 0;

  for (let s = 0; s < steps; s++) {
    computeAttractorDerivatives(type, curX, curY, curZ, safeMod, rkK1);
    computeAttractorDerivatives(
      type,
      curX + 0.5 * subDt * rkK1[0],
      curY + 0.5 * subDt * rkK1[1],
      curZ + 0.5 * subDt * rkK1[2],
      safeMod,
      rkK2,
    );
    computeAttractorDerivatives(
      type,
      curX + 0.5 * subDt * rkK2[0],
      curY + 0.5 * subDt * rkK2[1],
      curZ + 0.5 * subDt * rkK2[2],
      safeMod,
      rkK3,
    );
    computeAttractorDerivatives(
      type,
      curX + subDt * rkK3[0],
      curY + subDt * rkK3[1],
      curZ + subDt * rkK3[2],
      safeMod,
      rkK4,
    );

    const dx = (subDt / 6) * (rkK1[0] + 2 * rkK2[0] + 2 * rkK3[0] + rkK4[0]);
    const dy = (subDt / 6) * (rkK1[1] + 2 * rkK2[1] + 2 * rkK3[1] + rkK4[1]);
    const dz = (subDt / 6) * (rkK1[2] + 2 * rkK2[2] + 2 * rkK3[2] + rkK4[2]);

    const nx = curX + dx;
    const ny = curY + dy;
    const nz = curZ + dz;

    if (
      !Number.isFinite(nx) ||
      !Number.isFinite(ny) ||
      !Number.isFinite(nz) ||
      Math.abs(nx) > 200 ||
      Math.abs(ny) > 200 ||
      Math.abs(nz) > 200
    ) {
      curX = 0.1;
      curY = 0.0;
      curZ = type === 'lorenz' || type === 'chen' ? 15 : 0.1;
      speed = 0;
      break;
    }

    curX = nx;
    curY = ny;
    curZ = nz;
    speed = Math.abs(subDt) > 0 ? Math.sqrt(dx * dx + dy * dy + dz * dz) / Math.abs(subDt) : 0;
  }

  return { x: curX, y: curY, z: curZ, speed };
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
  const safeCount = Number.isFinite(activeCount)
    ? Math.max(0, Math.min(Math.floor(activeCount), Math.floor(pData.length / 4), prevZ.length))
    : 0;
  if (safeCount === 0) return 0;

  for (let i = 0; i < safeCount; i++) {
    const o = i * 4;
    if (
      !Number.isFinite(pData[o]) ||
      !Number.isFinite(pData[o + 1]) ||
      !Number.isFinite(pData[o + 2]) ||
      Math.abs(pData[o]) > 200 ||
      Math.abs(pData[o + 1]) > 200 ||
      Math.abs(pData[o + 2]) > 200
    ) {
      pData[o] = (Math.random() - 0.5) * 2;
      pData[o + 1] = (Math.random() - 0.5) * 2;
      pData[o + 2] = type === 'lorenz' || type === 'chen' ? 15 + (Math.random() - 0.5) * 4 : (Math.random() - 0.5) * 2;
      pData[o + 3] = 0;
      prevZ[i] = pData[o + 2];
    } else if (!Number.isFinite(pData[o + 3])) {
      pData[o + 3] = 0;
    }
  }

  if (!Number.isFinite(subDt) || subDt <= 0) return 0;

  const safeMod = Number.isFinite(chaosMod) ? Math.max(0.1, Math.min(5.0, chaosMod)) : 1.0;
  const clampedDt = Math.min(0.5, subDt);
  const maxStep = Math.max(1e-4, getDtForAttractor(type) * 2.5);
  const steps = Math.max(1, Math.ceil(clampedDt / maxStep));
  const dt = clampedDt / steps;

  let totalVel = 0;
  for (let i = 0; i < safeCount; i++) {
    const o = i * 4;
    let px = pData[o];
    let py = pData[o + 1];
    let pz = pData[o + 2];
    if (!Number.isFinite(px) || !Number.isFinite(py) || !Number.isFinite(pz)) {
      px = (Math.random() - 0.5) * 2;
      py = (Math.random() - 0.5) * 2;
      pz = type === 'lorenz' || type === 'chen' ? 15 + (Math.random() - 0.5) * 4 : (Math.random() - 0.5) * 2;
    }
    prevZ[i] = pz;

    let spd = 0;
    let respawned = false;
    for (let s = 0; s < steps; s++) {
      computeAttractorDerivatives(type, px, py, pz, safeMod, rkK1);
      computeAttractorDerivatives(
        type,
        px + 0.5 * dt * rkK1[0],
        py + 0.5 * dt * rkK1[1],
        pz + 0.5 * dt * rkK1[2],
        safeMod,
        rkK2,
      );
      computeAttractorDerivatives(
        type,
        px + 0.5 * dt * rkK2[0],
        py + 0.5 * dt * rkK2[1],
        pz + 0.5 * dt * rkK2[2],
        safeMod,
        rkK3,
      );
      computeAttractorDerivatives(
        type,
        px + dt * rkK3[0],
        py + dt * rkK3[1],
        pz + dt * rkK3[2],
        safeMod,
        rkK4,
      );

      const dx = (dt / 6) * (rkK1[0] + 2 * rkK2[0] + 2 * rkK3[0] + rkK4[0]);
      const dy = (dt / 6) * (rkK1[1] + 2 * rkK2[1] + 2 * rkK3[1] + rkK4[1]);
      const dz = (dt / 6) * (rkK1[2] + 2 * rkK2[2] + 2 * rkK3[2] + rkK4[2]);

      const nx = px + dx;
      const ny = py + dy;
      const nz = pz + dz;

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
        respawned = true;
        break;
      }

      px = nx;
      py = ny;
      pz = nz;
      spd = dt > 0 ? Math.sqrt(dx * dx + dy * dy + dz * dz) / dt : 0;
    }

    if (respawned) continue;

    pData[o] = px;
    pData[o + 1] = py;
    pData[o + 2] = pz;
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
  if (!out || out.length < 3) return;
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
  const maxParticles = Math.floor(pData.length / 4);
  const safeActive = Number.isFinite(activeCount) ? Math.min(Math.floor(activeCount), maxParticles) : 0;
  if (safeActive <= 1) return { meanSpread: 0, logRatio: 0 };
  const x0 = pData[0];
  const y0 = pData[1];
  const z0 = pData[2];
  if (!Number.isFinite(x0) || !Number.isFinite(y0) || !Number.isFinite(z0)) {
    return { meanSpread: 0, logRatio: 0 };
  }
  let sumDist = 0;
  let validCount = 0;
  const sampleCount = Math.min(safeActive, 256);
  for (let i = 1; i < sampleCount; i++) {
    const o = i * 4;
    const dx = pData[o] - x0;
    const dy = pData[o + 1] - y0;
    const dz = pData[o + 2] - z0;
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (Number.isFinite(d)) {
      sumDist += d;
      validCount++;
    }
  }
  if (validCount === 0) return { meanSpread: 0, logRatio: 0 };
  const meanSpread = sumDist / validCount;
  const safeDelta = Number.isFinite(initialDelta) && initialDelta > 0 ? initialDelta : 1e-4;
  const ratio = Math.max(1, meanSpread / Math.max(1e-9, safeDelta));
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
  if (
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    !Number.isFinite(z) ||
    !Number.isFinite(yaw) ||
    !Number.isFinite(pitch) ||
    !Number.isFinite(fovScale) ||
    !Number.isFinite(cameraDist)
  ) {
    return { sx: 0, sy: 0, depth: 0, visible: false };
  }
  const cx = Math.max(-1e6, Math.min(1e6, x));
  const cy = Math.max(-1e6, Math.min(1e6, y));
  const cz = Math.max(-1e6, Math.min(1e6, z));
  const tau = Math.PI * 2;
  const wyaw = ((yaw % tau) + tau) % tau;
  const wpitch = ((pitch % tau) + tau) % tau;
  const safeFov = Math.max(0, Math.min(1e6, fovScale));
  const safeCamDist = Math.max(-1e6, Math.min(1e6, cameraDist));

  const cosY = Math.cos(wyaw);
  const sinY = Math.sin(wyaw);
  const cosP = Math.cos(wpitch);
  const sinP = Math.sin(wpitch);

  // Rotation around Y-axis (yaw)
  const x1 = cx * cosY - cz * sinY;
  const z1 = cx * sinY + cz * cosY;

  // Rotation around X-axis (pitch)
  const y2 = cy * cosP - z1 * sinP;
  const z2 = cy * sinP + z1 * cosP;

  const depth = z2 + safeCamDist;
  const visible = depth > 15 && z2 > -550;

  if (!visible || depth <= 0) {
    return { sx: 0, sy: 0, depth, visible: false };
  }

  const sx = (x1 / depth) * safeFov;
  const sy = (-y2 / depth) * safeFov;

  return { sx, sy, depth, visible: true };
}
