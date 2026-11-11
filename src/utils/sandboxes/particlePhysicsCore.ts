/**
 * Pure Functional Core for High-Density Particle Physics Playground.
 * Implements:
 * - Contiguous Float32Array state arrays (x, y, vx, vy, ax, ay, mass, radius, color)
 * - Uniform spatial-hash acceleration grid (cellHead, particleNext) for O(N) neighbor lookups
 * - Short-range elastic Hookean repulsion between particles
 * - Force fields: Attractor, Repulsor, Kerr vortex, uniform gravity
 * - 2D Discrete Pilot-Wave PDE stepper (Float32Array / Uint8Array)
 * - Symplectic Velocity-Verlet integrator with boundary restitution
 *
 * Zero DOM / Zero Window dependencies. Fully Node-erasable TypeScript.
 */

export interface ParticleSwarmState {
  count: number;
  x: Float32Array;
  y: Float32Array;
  vx: Float32Array;
  vy: Float32Array;
  ax: Float32Array;
  ay: Float32Array;
  prevAx: Float32Array;
  prevAy: Float32Array;
  mass: Float32Array;
  radius: Float32Array;
  color: Uint8Array;
  cellSize: number;
  gridCols: number;
  gridRows: number;
  cellHead: Int32Array;
  particleNext: Int32Array;
}

export function stepPilotWaveField(
  waveU0: Float32Array,
  waveU1: Float32Array,
  waveU2: Float32Array,
  waveObstacles: Uint8Array,
  wg: number,
  hg: number
): void {
  if (!Number.isFinite(wg) || !Number.isFinite(hg)) return;
  const safeWg = Math.floor(wg);
  const safeHg = Math.floor(hg);
  if (safeWg < 3 || safeHg < 3 || safeWg > 2048 || safeHg > 2048) return;
  const total = safeWg * safeHg;
  if (
    waveU0.length < total ||
    waveU1.length < total ||
    waveU2.length < total ||
    waveObstacles.length < total
  ) {
    return;
  }
  for (let i = 0; i < total; i++) {
    if (!Number.isFinite(waveU0[i])) waveU0[i] = 0;
    if (!Number.isFinite(waveU1[i])) waveU1[i] = 0;
    if (!Number.isFinite(waveU2[i])) waveU2[i] = 0;
  }
  const c2 = 0.38;
  const damp = 0.982;
  for (let y = 1; y < safeHg - 1; y++) {
    const row = y * safeWg;
    for (let x = 1; x < safeWg - 1; x++) {
      const idx = row + x;
      if (waveObstacles[idx]) {
        waveU2[idx] = 0;
        continue;
      }
      const laplacian =
        waveU0[idx - 1] +
        waveU0[idx + 1] +
        waveU0[idx - safeWg] +
        waveU0[idx + safeWg] -
        4 * waveU0[idx];
      const nextVal = (2 * waveU0[idx] - waveU1[idx] + c2 * laplacian) * damp;
      waveU2[idx] = Number.isFinite(nextVal) ? Math.max(-50, Math.min(50, nextVal)) : 0;
    }
  }
  waveU1.set(waveU0.subarray(0, total));
  waveU0.set(waveU2.subarray(0, total));
}

export function computeParticleForce(
  mode: string,
  p: { x: number; y: number },
  mouse: { x: number; y: number; isDown: boolean },
  triggerMode: 'hold' | 'always',
  gravityForce: number,
  effectiveRadius: number,
  out?: { fx: number; fy: number }
): { fx: number; fy: number } {
  const res = out !== undefined ? out : { fx: 0, fy: 0 };
  res.fx = 0;
  res.fy = 0;

  if (
    !p ||
    !mouse ||
    !Number.isFinite(p.x) ||
    !Number.isFinite(p.y) ||
    !Number.isFinite(mouse.x) ||
    !Number.isFinite(mouse.y) ||
    !Number.isFinite(gravityForce) ||
    !Number.isFinite(effectiveRadius) ||
    effectiveRadius <= 1
  ) {
    return res;
  }

  const mx = Math.max(-1e6, Math.min(1e6, mouse.x));
  const my = Math.max(-1e6, Math.min(1e6, mouse.y));
  const px = Math.max(-1e6, Math.min(1e6, p.x));
  const py = Math.max(-1e6, Math.min(1e6, p.y));
  const safeGrav = Math.max(-1e5, Math.min(1e5, gravityForce));
  const safeRadius = Math.max(1, Math.min(1e5, effectiveRadius));

  const isForceActive =
    (triggerMode === 'always' && mx > 0 && my > 0) ||
    (mouse.isDown && mx > 0 && my > 0);
  if (!isForceActive) return res;

  const dx = mx - px;
  const dy = my - py;
  const dist = Math.hypot(dx, dy);

  if (dist >= safeRadius || dist <= 1) return res;

  const boost = triggerMode === 'always' && mouse.isDown ? 1.35 : 1.0;
  const force = (1 - dist / safeRadius) * safeGrav * boost;
  const nx = dx / dist;
  const ny = dy / dist;

  if (mode === 'attract') {
    res.fx = nx * force * 0.8;
    res.fy = ny * force * 0.8;
  } else if (mode === 'repel') {
    res.fx = -nx * force * 1.5;
    res.fy = -ny * force * 1.5;
  } else if (mode === 'vortex') {
    res.fx = -ny * force * 1.2 + nx * force * 0.3;
    res.fy = nx * force * 1.2 + ny * force * 0.3;
  }
  if (!Number.isFinite(res.fx) || !Number.isFinite(res.fy)) {
    res.fx = 0;
    res.fy = 0;
  }
  return res;
}

export function createParticleSwarm(
  count: number,
  width: number,
  height: number,
  cellSize = 24
): ParticleSwarmState {
  const safeCount = Number.isFinite(count) ? Math.max(0, Math.min(100000, Math.floor(count))) : 0;
  const safeW = Number.isFinite(width) && width > 0 ? Math.max(1, Math.min(16384, width)) : 100;
  const safeH = Number.isFinite(height) && height > 0 ? Math.max(1, Math.min(16384, height)) : 100;
  const safeCell = Number.isFinite(cellSize) && cellSize > 0 ? Math.max(4, Math.min(2048, cellSize)) : 24;
  const gridCols = Math.max(1, Math.ceil(safeW / safeCell));
  const gridRows = Math.max(1, Math.ceil(safeH / safeCell));
  const numCells = gridCols * gridRows;

  const x = new Float32Array(safeCount);
  const y = new Float32Array(safeCount);
  const vx = new Float32Array(safeCount);
  const vy = new Float32Array(safeCount);
  const ax = new Float32Array(safeCount);
  const ay = new Float32Array(safeCount);
  const prevAx = new Float32Array(safeCount);
  const prevAy = new Float32Array(safeCount);
  const mass = new Float32Array(safeCount);
  const radius = new Float32Array(safeCount);
  const color = new Uint8Array(safeCount);

  const padX = Math.min(20, safeW * 0.25);
  const padY = Math.min(20, safeH * 0.25);
  const spanX = Math.max(0, safeW - padX * 2);
  const spanY = Math.max(0, safeH - padY * 2);

  for (let i = 0; i < safeCount; i++) {
    x[i] = Math.random() * spanX + padX;
    y[i] = Math.random() * spanY + padY;
    vx[i] = (Math.random() - 0.5) * 60;
    vy[i] = (Math.random() - 0.5) * 60;
    mass[i] = 1.0;
    radius[i] = 3.2;
    color[i] = i % 4;
  }

  return {
    count: safeCount,
    x,
    y,
    vx,
    vy,
    ax,
    ay,
    prevAx,
    prevAy,
    mass,
    radius,
    color,
    cellSize: safeCell,
    gridCols,
    gridRows,
    cellHead: new Int32Array(numCells),
    particleNext: new Int32Array(safeCount)
  };
}

export function resetParticleSwarmPositions(
  state: ParticleSwarmState,
  width: number,
  height: number
): void {
  const safeW = Number.isFinite(width) && width > 0 ? Math.max(1, Math.min(16384, width)) : 100;
  const safeH = Number.isFinite(height) && height > 0 ? Math.max(1, Math.min(16384, height)) : 100;
  const padX = Math.min(20, safeW * 0.25);
  const padY = Math.min(20, safeH * 0.25);
  const spanX = Math.max(0, safeW - padX * 2);
  const spanY = Math.max(0, safeH - padY * 2);
  const { x, y, vx, vy, ax, ay } = state;
  const safeCount = Number.isFinite(state.count)
    ? Math.max(0, Math.min(Math.floor(state.count), x.length, y.length, vx.length, vy.length, ax.length, ay.length))
    : 0;
  for (let i = 0; i < safeCount; i++) {
    x[i] = Math.random() * spanX + padX;
    y[i] = Math.random() * spanY + padY;
    vx[i] = (Math.random() - 0.5) * 50;
    vy[i] = (Math.random() - 0.5) * 50;
    ax[i] = 0;
    ay[i] = 0;
  }
}

export function stepParticleSwarm(
  state: ParticleSwarmState,
  dt: number,
  width: number,
  height: number,
  attractorX: number,
  attractorY: number,
  attractorMode: 'none' | 'attract' | 'repel' | 'vortex',
  gravityY: number,
  restitution: number
): { maxSpeed: number; avgSpeed: number } {
  const count = Number.isFinite(state.count)
    ? Math.max(
        0,
        Math.min(
          Math.floor(state.count),
          state.x.length,
          state.y.length,
          state.vx.length,
          state.vy.length,
          state.ax.length,
          state.ay.length,
          state.mass.length,
          state.radius.length,
          state.particleNext.length
        )
      )
    : 0;
  if (
    count <= 0 ||
    !Number.isFinite(dt) ||
    dt <= 0 ||
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0
  ) {
    return { maxSpeed: 0, avgSpeed: 0 };
  }

  const safeW = Math.max(1, Math.min(16384, width));
  const safeH = Math.max(1, Math.min(16384, height));
  const safeCell = Number.isFinite(state.cellSize) && state.cellSize > 0
    ? Math.max(4, Math.min(2048, state.cellSize))
    : 24;
  state.cellSize = safeCell;
  state.gridCols = Math.max(1, Math.ceil(safeW / safeCell));
  state.gridRows = Math.max(1, Math.ceil(safeH / safeCell));
  const neededCells = state.gridCols * state.gridRows;
  if (state.cellHead.length < neededCells) {
    state.cellHead = new Int32Array(neededCells);
  }
  if (!state.prevAx || state.prevAx.length < count) {
    state.prevAx = new Float32Array(count);
    state.prevAy = new Float32Array(count);
  }

  const clampedDt = Math.min(0.05, dt);
  const substeps = Math.max(1, Math.ceil(clampedDt / 0.02));
  const subDt = clampedDt / substeps;
  const safeGravY = Number.isFinite(gravityY) ? Math.max(-1e5, Math.min(1e5, gravityY)) : 0;
  const safeRest = Number.isFinite(restitution) ? Math.max(0, Math.min(1, restitution)) : 0.8;
  const safeAttrX = Number.isFinite(attractorX) ? Math.max(-1e6, Math.min(1e6, attractorX)) : 0;
  const safeAttrY = Number.isFinite(attractorY) ? Math.max(-1e6, Math.min(1e6, attractorY)) : 0;

  const {
    x,
    y,
    vx,
    vy,
    ax,
    ay,
    prevAx: oldAx,
    prevAy: oldAy,
    mass,
    radius,
    gridCols,
    gridRows,
    cellHead,
    particleNext
  } = state;

  let maxSpeed = 0;
  let totalSpeed = 0;

  for (let step = 0; step < substeps; step++) {
    // 1. Verlet position update
    for (let i = 0; i < count; i++) {
      if (
        !Number.isFinite(x[i]) ||
        !Number.isFinite(y[i]) ||
        !Number.isFinite(vx[i]) ||
        !Number.isFinite(vy[i]) ||
        !Number.isFinite(ax[i]) ||
        !Number.isFinite(ay[i]) ||
        Math.abs(x[i]) > 1e6 ||
        Math.abs(y[i]) > 1e6
      ) {
        x[i] = safeW * 0.5;
        y[i] = safeH * 0.5;
        vx[i] = 0;
        vy[i] = 0;
        ax[i] = 0;
        ay[i] = 0;
      }
      x[i] += vx[i] * subDt + 0.5 * ax[i] * subDt * subDt;
      y[i] += vy[i] * subDt + 0.5 * ay[i] * subDt * subDt;

      const rawRad = Number.isFinite(radius[i]) && radius[i] > 0 ? Math.min(500, radius[i]) : 3.2;
      radius[i] = rawRad;
      if (!Number.isFinite(mass[i]) || mass[i] <= 0) mass[i] = 1.0;

      const r = Math.min(Math.max(0.5, rawRad), Math.min(safeW, safeH) * 0.45);
      if (x[i] < r) {
        x[i] = r;
        vx[i] = -vx[i] * safeRest;
      } else if (x[i] > safeW - r) {
        x[i] = safeW - r;
        vx[i] = -vx[i] * safeRest;
      }

      if (y[i] < r) {
        y[i] = r;
        vy[i] = -vy[i] * safeRest;
      } else if (y[i] > safeH - r) {
        y[i] = safeH - r;
        vy[i] = -vy[i] * safeRest;
      }
    }

    // 2. Spatial-hash grid distribution
    cellHead.fill(-1);
    for (let i = 0; i < count; i++) {
      const c = Math.max(0, Math.min(gridCols - 1, Math.floor(x[i] / safeCell)));
      const r = Math.max(0, Math.min(gridRows - 1, Math.floor(y[i] / safeCell)));
      const cellIdx = r * gridCols + c;
      particleNext[i] = cellHead[cellIdx];
      cellHead[cellIdx] = i;
    }

    // 3. Save old accelerations & compute forces (zero per-frame TypedArray allocation)
    oldAx.set(ax.subarray(0, count));
    oldAy.set(ay.subarray(0, count));

    for (let i = 0; i < count; i++) {
      ax[i] = 0;
      ay[i] = safeGravY;

      if (attractorMode !== 'none') {
        const dx = safeAttrX - x[i];
        const dy = safeAttrY - y[i];
        const dist = Math.hypot(dx, dy) + 10.0;

        if (attractorMode === 'attract') {
          const force = 140000 / (dist * dist);
          ax[i] += (dx / dist) * force;
          ay[i] += (dy / dist) * force;
        } else if (attractorMode === 'repel') {
          const force = 220000 / (dist * dist);
          ax[i] -= (dx / dist) * force;
          ay[i] -= (dy / dist) * force;
        } else if (attractorMode === 'vortex') {
          const vortexForce = 60000 / dist;
          const pullForce = 25000 / (dist * dist);
          ax[i] += (-dy / dist) * vortexForce + (dx / dist) * pullForce;
          ay[i] += (dx / dist) * vortexForce + (dy / dist) * pullForce;
        }
      }
    }

    // Elastic contact repulsion via spatial-hash buckets
    const repulsionStiffness = 320.0;
    for (let i = 0; i < count; i++) {
      const c = Math.max(0, Math.min(gridCols - 1, Math.floor(x[i] / safeCell)));
      const r = Math.max(0, Math.min(gridRows - 1, Math.floor(y[i] / safeCell)));
      const mi = Math.max(1e-4, mass[i]);

      for (let dr = -1; dr <= 1; dr++) {
        const nr = r + dr;
        if (nr < 0 || nr >= gridRows) continue;
        for (let dc = -1; dc <= 1; dc++) {
          const nc = c + dc;
          if (nc < 0 || nc >= gridCols) continue;

          const cellIdx = nr * gridCols + nc;
          let j = cellHead[cellIdx];
          while (j !== -1) {
            if (j > i) {
              const dx = x[j] - x[i];
              const dy = y[j] - y[i];
              const minDist = radius[i] + radius[j];
              const distSq = dx * dx + dy * dy;
              if (distSq < minDist * minDist && distSq > 1e-6) {
                const dist = Math.sqrt(distSq);
                const overlap = minDist - dist;
                const nx = dx / dist;
                const ny = dy / dist;
                const fRepel = repulsionStiffness * overlap;
                const mj = Math.max(1e-4, mass[j]);

                ax[i] -= (fRepel / mi) * nx;
                ay[i] -= (fRepel / mi) * ny;
                ax[j] += (fRepel / mj) * nx;
                ay[j] += (fRepel / mj) * ny;
              }
            }
            j = particleNext[j];
          }
        }
      }
    }

    // 4. Verlet velocity update
    maxSpeed = 0;
    totalSpeed = 0;
    for (let i = 0; i < count; i++) {
      vx[i] += 0.5 * (oldAx[i] + ax[i]) * subDt;
      vy[i] += 0.5 * (oldAy[i] + ay[i]) * subDt;
      vx[i] *= 0.998;
      vy[i] *= 0.998;

      if (!Number.isFinite(vx[i]) || !Number.isFinite(vy[i])) {
        vx[i] = 0;
        vy[i] = 0;
      }

      let speed = Math.hypot(vx[i], vy[i]);
      if (speed > 2500) {
        const scale = 2500 / speed;
        vx[i] *= scale;
        vy[i] *= scale;
        speed = 2500;
      }
      if (speed > maxSpeed) maxSpeed = speed;
      totalSpeed += speed;
    }
  }

  const avgSpeed = totalSpeed / (count || 1);
  return { maxSpeed, avgSpeed };
}
