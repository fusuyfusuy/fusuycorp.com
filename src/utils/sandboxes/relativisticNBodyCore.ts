/**
 * Pure Functional Core for Relativistic N-Body Gravitational Dynamics.
 * Implements:
 * - Contiguous Float32Array arrays for orbital state and circular trail ring-buffers
 * - Symplectic Velocity-Verlet orbital integration
 * - Einstein-Infeld-Hoffmann 1PN Post-Newtonian relativistic perihelion precession:
 *   a_1PN = (G * M / (c^2 * r^3)) * [ ((4*G*M / r) - v^2) * r + 4*(r . v)*v ]
 * - Inelastic Roche/horizon coalescences conserving linear momentum & mass
 * - Relativistic escape culling
 *
 * Zero DOM / Zero Window dependencies. Fully Node-erasable TypeScript.
 */

export interface NBodyState {
  maxBodies: number;
  activeCount: number;
  trailLen: number;
  x: Float32Array;
  y: Float32Array;
  vx: Float32Array;
  vy: Float32Array;
  ax: Float32Array;
  ay: Float32Array;
  mass: Float32Array;
  radius: Float32Array;
  colorIdx: Uint8Array;
  trailX: Float32Array;
  trailY: Float32Array;
  trailHead: Int32Array;
  trailCount: Int32Array;
}

export function createNBodySystem(maxBodies: number, trailLen = 32): NBodyState {
  return {
    maxBodies,
    activeCount: 0,
    trailLen,
    x: new Float32Array(maxBodies),
    y: new Float32Array(maxBodies),
    vx: new Float32Array(maxBodies),
    vy: new Float32Array(maxBodies),
    ax: new Float32Array(maxBodies),
    ay: new Float32Array(maxBodies),
    mass: new Float32Array(maxBodies),
    radius: new Float32Array(maxBodies),
    colorIdx: new Uint8Array(maxBodies),
    trailX: new Float32Array(maxBodies * trailLen),
    trailY: new Float32Array(maxBodies * trailLen),
    trailHead: new Int32Array(maxBodies),
    trailCount: new Int32Array(maxBodies)
  };
}

export function spawnNBody(
  state: NBodyState,
  x: number,
  y: number,
  vx: number,
  vy: number,
  mass: number,
  radius: number,
  colorIdx = 0
): number {
  if (state.activeCount >= state.maxBodies) return -1;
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
  state.trailHead[idx] = 0;
  state.trailCount[idx] = 0;
  return idx;
}

export function computeNBodyAccelerations(
  state: NBodyState,
  G: number,
  cSpeed: number,
  softeningSq: number
): void {
  const { activeCount, x, y, vx, vy, ax, ay, mass } = state;
  const c2 = Math.max(1.0, cSpeed * cSpeed);

  for (let i = 0; i < activeCount; i++) {
    ax[i] = 0;
    ay[i] = 0;
  }

  for (let i = 0; i < activeCount; i++) {
    const xi = x[i], yi = y[i];
    const vxi = vx[i], vyi = vy[i];
    const vi2 = vxi * vxi + vyi * vyi;

    for (let j = i + 1; j < activeCount; j++) {
      const xj = x[j], yj = y[j];
      const rx = xj - xi;
      const ry = yj - yi;
      const r2 = rx * rx + ry * ry + softeningSq;
      const r = Math.sqrt(r2);
      const r3 = r2 * r;

      // Newtonian gravitational acceleration
      const fNewtI = (G * mass[j]) / r3;
      const fNewtJ = (G * mass[i]) / r3;

      // 1PN Einstein-Infeld-Hoffmann relativistic correction for body i attracted to body j
      const rDotVi = rx * vxi + ry * vyi;
      const term1I = (4 * G * mass[j]) / r - vi2;
      const pnFactorI = (G * mass[j]) / (c2 * r3);
      const a1pnX_i = pnFactorI * (term1I * rx + 4 * rDotVi * vxi);
      const a1pnY_i = pnFactorI * (term1I * ry + 4 * rDotVi * vyi);

      // 1PN correction for body j attracted to body i (r_ji = -r)
      const vxj = vx[j], vyj = vy[j];
      const vj2 = vxj * vxj + vyj * vyj;
      const rDotVj = -rx * vxj - ry * vyj;
      const term1J = (4 * G * mass[i]) / r - vj2;
      const pnFactorJ = (G * mass[i]) / (c2 * r3);
      const a1pnX_j = pnFactorJ * (term1J * (-rx) + 4 * rDotVj * vxj);
      const a1pnY_j = pnFactorJ * (term1J * (-ry) + 4 * rDotVj * vyj);

      ax[i] += fNewtI * rx + a1pnX_i;
      ay[i] += fNewtI * ry + a1pnY_i;

      ax[j] -= fNewtJ * rx - a1pnX_j;
      ay[j] -= fNewtJ * ry - a1pnY_j;
    }
  }
}

export function stepNBodyVerlet1PN(
  state: NBodyState,
  dt: number,
  G: number,
  cSpeed: number,
  softeningSq: number,
  boundsR: number
): { mergedCount: number; totalEnergy: number } {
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
    trailLen,
    trailX,
    trailY,
    trailHead,
    trailCount
  } = state;
  let mergedCount = 0;

  // 1. Verlet position update: x(t+dt) = x(t) + v(t)*dt + 0.5*a(t)*dt^2
  for (let i = 0; i < state.activeCount; i++) {
    x[i] += vx[i] * dt + 0.5 * ax[i] * dt * dt;
    y[i] += vy[i] * dt + 0.5 * ay[i] * dt * dt;

    // Record trail
    const head = trailHead[i];
    const offset = i * trailLen + head;
    trailX[offset] = x[i];
    trailY[offset] = y[i];
    trailHead[i] = (head + 1) % trailLen;
    if (trailCount[i] < trailLen) trailCount[i]++;
  }

  // 2. Inelastic Roche / Horizon coalescence
  for (let i = 0; i < state.activeCount; i++) {
    for (let j = i + 1; j < state.activeCount; j++) {
      const dx = x[j] - x[i];
      const dy = y[j] - y[i];
      const dist = Math.hypot(dx, dy);
      if (dist < (radius[i] + radius[j]) * 0.85) {
        // Coalesce j into i (favoring greater mass)
        const primary = mass[i] >= mass[j] ? i : j;
        const secondary = primary === i ? j : i;
        const m1 = mass[primary];
        const m2 = mass[secondary];
        const mTotal = m1 + m2;

        x[primary] = (x[primary] * m1 + x[secondary] * m2) / mTotal;
        y[primary] = (y[primary] * m1 + y[secondary] * m2) / mTotal;
        vx[primary] = (vx[primary] * m1 + vx[secondary] * m2) / mTotal;
        vy[primary] = (vy[primary] * m1 + vy[secondary] * m2) / mTotal;
        mass[primary] = mTotal;
        radius[primary] = Math.cbrt(radius[primary] ** 3 + radius[secondary] ** 3);

        // Swap secondary with last active to delete in O(1)
        const last = state.activeCount - 1;
        if (secondary !== last) {
          x[secondary] = x[last];
          y[secondary] = y[last];
          vx[secondary] = vx[last];
          vy[secondary] = vy[last];
          ax[secondary] = ax[last];
          ay[secondary] = ay[last];
          mass[secondary] = mass[last];
          radius[secondary] = radius[last];
          colorIdx[secondary] = colorIdx[last];
          trailHead[secondary] = trailHead[last];
          trailCount[secondary] = trailCount[last];
          for (let k = 0; k < trailLen; k++) {
            trailX[secondary * trailLen + k] = trailX[last * trailLen + k];
            trailY[secondary * trailLen + k] = trailY[last * trailLen + k];
          }
        }
        state.activeCount--;
        mergedCount++;
        j--; // re-evaluate current slot
      }
    }
  }

  // 3. Escape culling
  const boundsR2 = boundsR * boundsR;
  for (let i = 0; i < state.activeCount; i++) {
    if (x[i] * x[i] + y[i] * y[i] > boundsR2) {
      const last = state.activeCount - 1;
      if (i !== last) {
        x[i] = x[last];
        y[i] = y[last];
        vx[i] = vx[last];
        vy[i] = vy[last];
        ax[i] = ax[last];
        ay[i] = ay[last];
        mass[i] = mass[last];
        radius[i] = radius[last];
        colorIdx[i] = colorIdx[last];
        trailHead[i] = trailHead[last];
        trailCount[i] = trailCount[last];
        for (let k = 0; k < trailLen; k++) {
          trailX[i * trailLen + k] = trailX[last * trailLen + k];
          trailY[i * trailLen + k] = trailY[last * trailLen + k];
        }
      }
      state.activeCount--;
      i--;
    }
  }

  // 4. Compute new accelerations
  const oldAx = new Float32Array(state.ax);
  const oldAy = new Float32Array(state.ay);
  computeNBodyAccelerations(state, G, cSpeed, softeningSq);

  // 5. Verlet velocity update: v(t+dt) = v(t) + 0.5 * (a(t) + a(t+dt)) * dt
  let totalEnergy = 0;
  for (let i = 0; i < state.activeCount; i++) {
    vx[i] += 0.5 * (oldAx[i] + ax[i]) * dt;
    vy[i] += 0.5 * (oldAy[i] + ay[i]) * dt;
    totalEnergy += 0.5 * mass[i] * (vx[i] * vx[i] + vy[i] * vy[i]);
  }

  // Potential energy
  for (let i = 0; i < state.activeCount; i++) {
    for (let j = i + 1; j < state.activeCount; j++) {
      const dx = x[j] - x[i];
      const dy = y[j] - y[i];
      const r = Math.hypot(dx, dy) + 1e-3;
      totalEnergy -= (G * mass[i] * mass[j]) / r;
    }
  }

  return { mergedCount, totalEnergy };
}

export function loadNBodyPreset(
  state: NBodyState,
  preset: 'solar' | 'figure8' | 'blackhole' | 'binary'
): void {
  state.activeCount = 0;

  if (preset === 'solar') {
    // Central Sun
    spawnNBody(state, 0, 0, 0, 0, 4000, 14, 0); // Sun
    // Planets
    spawnNBody(state, 85, 0, 0, 6.8, 4, 3.5, 1);
    spawnNBody(state, 140, 0, 0, 5.3, 8, 4.5, 2);
    spawnNBody(state, 210, 0, 0, 4.3, 12, 5.5, 3);
    spawnNBody(state, 300, 0, 0, 3.6, 25, 7.0, 4);
    spawnNBody(state, 410, 0, 0, 3.1, 18, 6.0, 5);
  } else if (preset === 'figure8') {
    // Stable Moore / Chenciner 3-Body Figure Eight
    const m = 1200;
    const r = 8;
    const p1 = 0.97000436;
    const p2 = -0.24308753;
    const s = 140;
    const vScale = 2.8;
    const vx3 = -2 * (-0.93240737 / 2) * vScale;
    const vy3 = -2 * (-0.86473146 / 2) * vScale;

    spawnNBody(state, -p1 * s, -p2 * s, (0.93240737 / 2) * vScale, (0.86473146 / 2) * vScale, m, r, 1);
    spawnNBody(state, p1 * s, p2 * s, (0.93240737 / 2) * vScale, (0.86473146 / 2) * vScale, m, r, 2);
    spawnNBody(state, 0, 0, -vx3, -vy3, m, r, 3);
  } else if (preset === 'blackhole') {
    // Supermassive Black Hole with orbiting stellar accretion swarm
    spawnNBody(state, 0, 0, 0, 0, 9000, 18, 0);
    const count = 18;
    for (let i = 0; i < count; i++) {
      const radius = 60 + (i / count) * 320;
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      const orbitalSpeed = Math.sqrt((1.0 * 9000) / radius);
      spawnNBody(
        state,
        Math.cos(angle) * radius,
        Math.sin(angle) * radius,
        -Math.sin(angle) * orbitalSpeed,
        Math.cos(angle) * orbitalSpeed,
        2 + Math.random() * 4,
        2.5 + Math.random() * 2,
        (i % 5) + 1
      );
    }
  } else if (preset === 'binary') {
    // Binary Pulsar System
    const d = 110;
    const v = 3.6;
    spawnNBody(state, -d, 0, 0, -v, 2200, 10, 1);
    spawnNBody(state, d, 0, 0, v, 2200, 10, 2);
    // Circumbinary gas / moons
    spawnNBody(state, 0, 260, -3.9, 0, 3, 3, 3);
    spawnNBody(state, 0, -290, 3.7, 0, 4, 3.5, 4);
    spawnNBody(state, 340, 0, 0, 3.4, 2, 2.5, 5);
  }
}
