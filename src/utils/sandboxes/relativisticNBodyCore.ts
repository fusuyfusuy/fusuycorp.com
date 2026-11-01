/**
 * Pure Functional Core for Relativistic N-Body Gravitational Dynamics.
 * Implements:
 * - Contiguous Float32Array buffers for orbital state and circular trail ring-buffers
 * - Symplectic Velocity-Verlet orbital integration
 * - Einstein-Infeld-Hoffmann 1PN Post-Newtonian relativistic perihelion precession:
 *   a_1PN = (G * M / (c^2 * r^3)) * [ ((4*G*M / r) - v^2) * r + 4*(r . v)*v ]
 * - Mass Quadrupole Tensor second time derivative & Gravitational Wave strain (h_+, h_x)
 * - Inelastic Schwarzschild/Roche horizon coalescences conserving linear momentum & mass
 * - Relativistic velocity clamping, asteroid eviction, and escape-radius culling
 *
 * Zero DOM / Zero Window dependencies. Fully Node-erasable TypeScript.
 */

export type NBodyPreset =
  | 'solar'
  | 'figure8'
  | 'blackhole'
  | 'binary'
  | 'lagrange'
  | 'rosetta';

export interface NBodyState {
  maxBodies: number;
  activeCount: number;
  trailLen: number;
  maxTrailLength: number;
  x: Float32Array;
  y: Float32Array;
  vx: Float32Array;
  vy: Float32Array;
  ax: Float32Array;
  ay: Float32Array;
  mass: Float32Array;
  radius: Float32Array;
  colorIdx: Uint8Array;
  isBlackHole: Uint8Array;
  trailX: Float32Array;
  trailY: Float32Array;
  trailHead: Int32Array;
  trailCount: Int32Array;
  gwStrainHistory: Float32Array;
  gwStrainHead: number;
  lastStrainHPlus: number;
  lastStrainHCross: number;
  precessionAngleRad: number;
}

export interface StepOptions {
  enable1PN?: boolean;
  enableHorizonMergers?: boolean;
  maxSpeed?: number;
  recordTrail?: boolean;
}

export function createNBodySystem(maxBodies = 150, trailLen = 300): NBodyState {
  return {
    maxBodies,
    activeCount: 0,
    trailLen,
    maxTrailLength: Math.min(120, trailLen),
    x: new Float32Array(maxBodies),
    y: new Float32Array(maxBodies),
    vx: new Float32Array(maxBodies),
    vy: new Float32Array(maxBodies),
    ax: new Float32Array(maxBodies),
    ay: new Float32Array(maxBodies),
    mass: new Float32Array(maxBodies),
    radius: new Float32Array(maxBodies),
    colorIdx: new Uint8Array(maxBodies),
    isBlackHole: new Uint8Array(maxBodies),
    trailX: new Float32Array(maxBodies * trailLen),
    trailY: new Float32Array(maxBodies * trailLen),
    trailHead: new Int32Array(maxBodies),
    trailCount: new Int32Array(maxBodies),
    gwStrainHistory: new Float32Array(128),
    gwStrainHead: 0,
    lastStrainHPlus: 0,
    lastStrainHCross: 0,
    precessionAngleRad: 0
  };
}

function removeBodyAt(state: NBodyState, idx: number): void {
  const {
    x,
    y,
    vx,
    vy,
    ax,
    ay,
    mass,
    radius,
    colorIdx,
    isBlackHole,
    trailLen,
    trailX,
    trailY,
    trailHead,
    trailCount
  } = state;
  const last = state.activeCount - 1;
  if (idx < 0 || idx > last) return;
  if (idx !== last) {
    x[idx] = x[last];
    y[idx] = y[last];
    vx[idx] = vx[last];
    vy[idx] = vy[last];
    ax[idx] = ax[last];
    ay[idx] = ay[last];
    mass[idx] = mass[last];
    radius[idx] = radius[last];
    colorIdx[idx] = colorIdx[last];
    isBlackHole[idx] = isBlackHole[last];
    trailHead[idx] = trailHead[last];
    trailCount[idx] = trailCount[last];
    const dstBase = idx * trailLen;
    const srcBase = last * trailLen;
    for (let k = 0; k < trailLen; k++) {
      trailX[dstBase + k] = trailX[srcBase + k];
      trailY[dstBase + k] = trailY[srcBase + k];
    }
  }
  state.activeCount--;
}

export function evictOldestAsteroids(state: NBodyState, cap = state.maxBodies): void {
  while (state.activeCount > cap) {
    let victim = -1;
    let minMass = Infinity;
    for (let i = 0; i < state.activeCount; i++) {
      if (state.isBlackHole[i] === 0 && state.mass[i] < minMass) {
        minMass = state.mass[i];
        victim = i;
      }
    }
    if (victim < 0) break;
    removeBodyAt(state, victim);
  }
}

export function spawnNBody(
  state: NBodyState,
  x: number,
  y: number,
  vx: number,
  vy: number,
  mass: number,
  radius: number,
  colorIdx = 0,
  isBlackHole = false
): number {
  if (state.activeCount >= state.maxBodies) {
    evictOldestAsteroids(state, state.maxBodies - 1);
    if (state.activeCount >= state.maxBodies) return -1;
  }
  const idx = state.activeCount++;
  state.x[idx] = x;
  state.y[idx] = y;
  state.vx[idx] = vx;
  state.vy[idx] = vy;
  state.ax[idx] = 0;
  state.ay[idx] = 0;
  state.mass[idx] = mass;
  state.radius[idx] = radius;
  state.colorIdx[idx] = colorIdx;
  state.isBlackHole[idx] = isBlackHole ? 1 : 0;
  state.trailHead[idx] = 0;
  state.trailCount[idx] = 0;
  return idx;
}

export function computeNBodyAccelerations(
  state: NBodyState,
  G: number,
  cSpeed: number,
  softeningSq: number,
  enable1PN = true
): void {
  const { activeCount, x, y, vx, vy, ax, ay, mass } = state;
  const c2 = Math.max(100.0, cSpeed * cSpeed);

  for (let i = 0; i < activeCount; i++) {
    ax[i] = 0;
    ay[i] = 0;
  }

  for (let i = 0; i < activeCount; i++) {
    const xi = x[i];
    const yi = y[i];
    const vxi = vx[i];
    const vyi = vy[i];
    const vi2 = vxi * vxi + vyi * vyi;

    for (let j = i + 1; j < activeCount; j++) {
      const xj = x[j];
      const yj = y[j];
      const rx = xj - xi;
      const ry = yj - yi;
      const r2 = rx * rx + ry * ry + softeningSq;
      const r = Math.sqrt(r2);
      const r3 = r2 * r;

      // Newtonian gravitational acceleration
      const fNewtI = (G * mass[j]) / r3;
      const fNewtJ = (G * mass[i]) / r3;

      let a1pnX_i = 0;
      let a1pnY_i = 0;
      let a1pnX_j = 0;
      let a1pnY_j = 0;

      if (enable1PN) {
        // 1PN Einstein-Infeld-Hoffmann relativistic correction for body i attracted to body j
        const rDotVi = rx * vxi + ry * vyi;
        const term1I = (4 * G * mass[j]) / r - vi2;
        const pnFactorI = (G * mass[j]) / (c2 * r3);
        a1pnX_i = pnFactorI * (term1I * rx + 4 * rDotVi * vxi);
        a1pnY_i = pnFactorI * (term1I * ry + 4 * rDotVi * vyi);

        // 1PN correction for body j attracted to body i (r_ji = -r)
        const vxj = vx[j];
        const vyj = vy[j];
        const vj2 = vxj * vxj + vyj * vyj;
        const rDotVj = -rx * vxj - ry * vyj;
        const term1J = (4 * G * mass[i]) / r - vj2;
        const pnFactorJ = (G * mass[i]) / (c2 * r3);
        a1pnX_j = pnFactorJ * (term1J * -rx + 4 * rDotVj * vxj);
        a1pnY_j = pnFactorJ * (term1J * -ry + 4 * rDotVj * vyj);
      }

      ax[i] += fNewtI * rx + a1pnX_i;
      ay[i] += fNewtI * ry + a1pnY_i;

      ax[j] -= fNewtJ * rx - a1pnX_j;
      ay[j] -= fNewtJ * ry - a1pnY_j;
    }
  }
}

export function computeQuadrupoleStrain(
  state: NBodyState,
  G: number,
  cSpeed: number
): { hPlus: number; hCross: number } {
  const { activeCount, x, y, vx, vy, ax, ay, mass } = state;
  let iddotXX = 0;
  let iddotYY = 0;
  let iddotXY = 0;

  for (let i = 0; i < activeCount; i++) {
    const m = mass[i];
    const xi = x[i];
    const yi = y[i];
    const vxi = vx[i];
    const vyi = vy[i];
    const axi = ax[i];
    const ayi = ay[i];

    iddotXX += m * (2 * vxi * vxi + 2 * xi * axi);
    iddotYY += m * (2 * vyi * vyi + 2 * yi * ayi);
    iddotXY += m * (2 * vxi * vyi + xi * ayi + yi * axi);
  }

  const c4 = Math.max(1e4, Math.pow(cSpeed, 4));
  const scale = G / c4;
  const hPlus = Math.max(-1, Math.min(1, scale * (iddotXX - iddotYY) * 0.25));
  const hCross = Math.max(-1, Math.min(1, scale * (2 * iddotXY) * 0.25));
  return { hPlus, hCross };
}

export function stepNBodyVerlet1PN(
  state: NBodyState,
  dt: number,
  G: number,
  cSpeed: number,
  softeningSq: number,
  boundsR: number,
  options: StepOptions = {}
): { mergedCount: number; totalEnergy: number; hPlus: number; hCross: number } {
  const {
    x,
    y,
    vx,
    vy,
    ax,
    ay,
    mass,
    radius,
    isBlackHole,
    trailLen,
    trailX,
    trailY,
    trailHead,
    trailCount
  } = state;

  const enable1PN = options.enable1PN !== false;
  const enableHorizonMergers = options.enableHorizonMergers !== false;
  const maxSpeed = options.maxSpeed ?? 25;
  const recordTrail = options.recordTrail !== false;
  const maxTrailCap = Math.max(2, Math.min(trailLen, state.maxTrailLength || trailLen));

  let mergedCount = 0;

  // 1. Symplectic Velocity-Verlet position update: x(t+dt) = x(t) + v(t)*dt + 0.5*a(t)*dt^2
  for (let i = 0; i < state.activeCount; i++) {
    if (!Number.isFinite(x[i] + y[i] + vx[i] + vy[i] + ax[i] + ay[i])) {
      x[i] = 0;
      y[i] = 0;
      vx[i] = 0;
      vy[i] = 0;
      ax[i] = 0;
      ay[i] = 0;
    }
    x[i] += vx[i] * dt + 0.5 * ax[i] * dt * dt;
    y[i] += vy[i] * dt + 0.5 * ay[i] * dt * dt;

    if (recordTrail) {
      if (trailCount[i] > maxTrailCap) {
        trailHead[i] = (trailHead[i] + (trailCount[i] - maxTrailCap)) % trailLen;
        trailCount[i] = maxTrailCap;
      }
      const writeIdx = (trailHead[i] + trailCount[i]) % trailLen;
      const base = i * trailLen;
      trailX[base + writeIdx] = x[i];
      trailY[base + writeIdx] = y[i];
      if (trailCount[i] < maxTrailCap) {
        trailCount[i]++;
      } else {
        trailHead[i] = (trailHead[i] + 1) % trailLen;
      }
    }
  }

  // 2. Inelastic Schwarzschild / Roche Horizon coalescence
  if (enableHorizonMergers) {
    const c2 = Math.max(100, cSpeed * cSpeed);
    for (let i = 0; i < state.activeCount; i++) {
      for (let j = i + 1; j < state.activeCount; j++) {
        const dx = x[j] - x[i];
        const dy = y[j] - y[i];
        const dist = Math.hypot(dx, dy);
        const rs = (2 * G * (mass[i] + mass[j])) / c2;
        const mergeThreshold = Math.max((radius[i] + radius[j]) * 0.78, Math.min(22, rs * 0.35));

        if (dist < mergeThreshold) {
          const primary =
            isBlackHole[i] !== isBlackHole[j]
              ? isBlackHole[i]
                ? i
                : j
              : mass[i] >= mass[j]
                ? i
                : j;
          const secondary = primary === i ? j : i;
          const m1 = mass[primary];
          const m2 = mass[secondary];
          const mTotal = m1 + m2;

          x[primary] = (x[primary] * m1 + x[secondary] * m2) / mTotal;
          y[primary] = (y[primary] * m1 + y[secondary] * m2) / mTotal;
          vx[primary] = (vx[primary] * m1 + vx[secondary] * m2) / mTotal;
          vy[primary] = (vy[primary] * m1 + vy[secondary] * m2) / mTotal;
          mass[primary] = mTotal;
          radius[primary] = Math.min(28, Math.cbrt(radius[primary] ** 3 + radius[secondary] ** 3));
          isBlackHole[primary] = isBlackHole[primary] || isBlackHole[secondary] || (mTotal >= 25000 ? 1 : 0);

          removeBodyAt(state, secondary);
          mergedCount++;
          j--;
        }
      }
    }
  }

  // 3. Escape-radius culling (exempting central black holes)
  const boundsR2 = boundsR * boundsR;
  for (let i = 0; i < state.activeCount; i++) {
    if (isBlackHole[i] === 0 && x[i] * x[i] + y[i] * y[i] > boundsR2) {
      removeBodyAt(state, i);
      i--;
    }
  }

  // 4. Compute new accelerations at x(t+dt)
  const n = state.activeCount;
  const oldAx = new Float32Array(n);
  const oldAy = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    oldAx[i] = ax[i];
    oldAy[i] = ay[i];
  }
  computeNBodyAccelerations(state, G, cSpeed, softeningSq, enable1PN);

  // 5. Symplectic Velocity-Verlet velocity update + velocity clamp + energy calculation
  let totalEnergy = 0;
  for (let i = 0; i < state.activeCount; i++) {
    vx[i] += 0.5 * (oldAx[i] + ax[i]) * dt;
    vy[i] += 0.5 * (oldAy[i] + ay[i]) * dt;

    const sp = Math.hypot(vx[i], vy[i]);
    if (sp > maxSpeed) {
      vx[i] = (vx[i] / sp) * maxSpeed;
      vy[i] = (vy[i] / sp) * maxSpeed;
    }

    totalEnergy += 0.5 * mass[i] * (vx[i] * vx[i] + vy[i] * vy[i]);
  }

  for (let i = 0; i < state.activeCount; i++) {
    for (let j = i + 1; j < state.activeCount; j++) {
      const dx = x[j] - x[i];
      const dy = y[j] - y[i];
      const r = Math.sqrt(dx * dx + dy * dy + softeningSq);
      totalEnergy -= (G * mass[i] * mass[j]) / r;
    }
  }

  // 6. Gravitational wave quadrupole strain update
  const { hPlus, hCross } = computeQuadrupoleStrain(state, G, cSpeed);
  state.lastStrainHPlus = hPlus;
  state.lastStrainHCross = hCross;
  if (recordTrail) {
    state.gwStrainHistory[state.gwStrainHead] = hPlus;
    state.gwStrainHead = (state.gwStrainHead + 1) % state.gwStrainHistory.length;
  }

  // Track inner planet / binary perihelion angle
  if (state.activeCount >= 2) {
    const dx = x[1] - x[0];
    const dy = y[1] - y[0];
    state.precessionAngleRad = Math.atan2(dy, dx);
  }

  return { mergedCount, totalEnergy, hPlus, hCross };
}

export function predictSlingshotTrajectory(
  state: NBodyState,
  startX: number,
  startY: number,
  vx0: number,
  vy0: number,
  G: number,
  cSpeed: number,
  steps = 48,
  dt = 0.25
): Float32Array {
  const path = new Float32Array(steps * 2);
  let px = startX;
  let py = startY;
  let pvx = vx0;
  let pvy = vy0;
  const c2 = Math.max(100, cSpeed * cSpeed);

  for (let s = 0; s < steps; s++) {
    path[s * 2] = px;
    path[s * 2 + 1] = py;

    let ax = 0;
    let ay = 0;
    const v2 = pvx * pvx + pvy * pvy;

    for (let i = 0; i < state.activeCount; i++) {
      const rx = state.x[i] - px;
      const ry = state.y[i] - py;
      const r2 = rx * rx + ry * ry + 100;
      const r = Math.sqrt(r2);
      const r3 = r2 * r;
      const m = state.mass[i];
      const f = (G * m) / r3;
      const rDotV = rx * pvx + ry * pvy;
      const pn = (G * m) / (c2 * r3);
      ax += f * rx + pn * (((4 * G * m) / r - v2) * rx + 4 * rDotV * pvx);
      ay += f * ry + pn * (((4 * G * m) / r - v2) * ry + 4 * rDotV * pvy);
    }

    pvx += ax * dt;
    pvy += ay * dt;
    px += pvx * dt;
    py += pvy * dt;
  }

  return path;
}

export function loadNBodyPreset(
  state: NBodyState,
  preset: NBodyPreset,
  G = 1.0,
  cSpeed = 120.0
): void {
  state.activeCount = 0;
  state.gwStrainHistory.fill(0);
  state.gwStrainHead = 0;
  state.lastStrainHPlus = 0;
  state.lastStrainHCross = 0;
  state.precessionAngleRad = 0;

  const softSq = 100;

  if (preset === 'solar') {
    // Central Sun + 5 planets on circular orbits
    const sunMass = 12000;
    spawnNBody(state, 0, 0, 0, 0, sunMass, 14, 0, false);
    const distances = [70, 120, 180, 250, 320];
    const masses = [12, 18, 22, 35, 25];
    const radii = [4.5, 5.0, 5.5, 6.8, 6.0];
    for (let idx = 0; idx < distances.length; idx++) {
      const d = distances[idx];
      const v = Math.sqrt((G * sunMass) / d);
      spawnNBody(state, 0, -d, v, 0, masses[idx], radii[idx], idx + 1, false);
    }
  } else if (preset === 'figure8') {
    // Moore & Chenciner (2000) Exact Stable Figure-8 3-Body Choreography
    const m = 4000;
    const scale = 140;
    const vScale = Math.sqrt((G * m) / scale);
    const p1x = -0.97000436 * scale;
    const p1y = 0.24308753 * scale;
    const vx1 = 0.466203685 * vScale;
    const vy1 = 0.43236573 * vScale;

    spawnNBody(state, p1x, p1y, vx1, vy1, m, 8, 1, false);
    spawnNBody(state, -p1x, -p1y, vx1, vy1, m, 8, 2, false);
    spawnNBody(state, 0, 0, -2 * vx1, -2 * vy1, m, 8, 0, false);
  } else if (preset === 'blackhole') {
    // Supermassive Black Hole Singularity + 40-body relativistic accretion disk swarm
    const bhMass = 35000;
    spawnNBody(state, 0, 0, 0, 0, bhMass, 18, 0, true);
    const count = 40;
    for (let i = 0; i < count; i++) {
      const r = 65 + (i / count) * 235;
      const theta = (i * 2.399963229728653) % (Math.PI * 2); // Golden angle distribution
      const v = Math.sqrt((G * bhMass) / r) * (0.94 + (i % 5) * 0.025);
      spawnNBody(
        state,
        r * Math.cos(theta),
        r * Math.sin(theta),
        -v * Math.sin(theta),
        v * Math.cos(theta),
        5,
        3.2,
        (i % 5) + 1,
        false
      );
    }
  } else if (preset === 'binary') {
    // Hulse-Taylor Relativistic Binary Pulsar + Circumbinary test planets
    const dist = 90;
    const mStar = 6000;
    const v = Math.sqrt((G * mStar) / (dist * 2));
    spawnNBody(state, -dist, 0, 0, -v, mStar, 10, 1, false);
    spawnNBody(state, dist, 0, 0, v, mStar, 10, 2, false);
    // Circumbinary planets
    const rOuter1 = 230;
    const vOuter1 = Math.sqrt((G * mStar * 2) / rOuter1);
    spawnNBody(state, 0, -rOuter1, vOuter1, 0, 10, 4.5, 0, false);
    const rOuter2 = 300;
    const vOuter2 = Math.sqrt((G * mStar * 2) / rOuter2);
    spawnNBody(state, 0, rOuter2, -vOuter2, 0, 14, 5.0, 3, false);
  } else if (preset === 'lagrange') {
    // Restricted 3-Body Lagrange L4 / L5 Trojan Equilibrium Points
    const mSun = 14000;
    const mJup = 280; // mass ratio mu = 0.0196 < 0.03852 (Gascheau stable)
    const mTot = mSun + mJup;
    const R = 200;
    const omega = Math.sqrt((G * mTot) / Math.pow(R * R + softSq, 1.5));
    const xSun = -R * (mJup / mTot);
    const xJup = R * (mSun / mTot);

    spawnNBody(state, xSun, 0, 0, omega * xSun, mSun, 14, 0, false);
    spawnNBody(state, xJup, 0, 0, omega * xJup, mJup, 8.5, 2, false);

    // L4 (+60 deg) and L5 (-60 deg) Trojan swarms
    const lx = xSun + R * 0.5;
    const ly4 = (R * Math.sqrt(3)) / 2;
    const ly5 = -ly4;

    const offsets = [
      [0, 0],
      [8, 5],
      [-7, -6],
      [5, -8],
      [-6, 7]
    ];
    for (let k = 0; k < offsets.length; k++) {
      const [ox, oy] = offsets[k];
      const x4 = lx + ox;
      const y4 = ly4 + oy;
      spawnNBody(state, x4, y4, -omega * y4, omega * x4, 1.5, 3.2, 1, false);

      const x5 = lx + ox;
      const y5 = ly5 - oy;
      spawnNBody(state, x5, y5, -omega * y5, omega * x5, 1.5, 3.2, 3, false);
    }
  } else if (preset === 'rosetta') {
    // 1PN Einstein Perihelion Precession (Eccentric Mercury / Relativistic Star Rosetta Orbit)
    const bhMass = 22000;
    spawnNBody(state, 0, 0, 0, 0, bhMass, 16, 0, true);
    // Eccentric orbits at perihelion (v > v_circular so orbit is elliptical and precesses into a rosetta)
    const rPeri1 = 75;
    const vCirc1 = Math.sqrt((G * bhMass) / rPeri1);
    spawnNBody(state, rPeri1, 0, 0, vCirc1 * 1.24, 18, 5.5, 1, false);

    const rPeri2 = 115;
    const vCirc2 = Math.sqrt((G * bhMass) / rPeri2);
    spawnNBody(state, -rPeri2, 0, 0, -vCirc2 * 1.22, 18, 5.5, 2, false);
  }

  computeNBodyAccelerations(state, G, cSpeed, softSq, true);
}
