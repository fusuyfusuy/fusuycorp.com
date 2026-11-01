/**
 * Pure Functional Core for High-Density Particle Physics Playground.
 * Implements:
 * - Contiguous Float32Array state arrays (x, y, vx, vy, ax, ay, mass, radius, color)
 * - Uniform spatial-hash acceleration grid (cellHead, particleNext) for O(N) neighbor lookups
 * - Short-range elastic Hookean repulsion between particles
 * - Force fields: Attractor, Repulsor, Kerr vortex, uniform gravity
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
  mass: Float32Array;
  radius: Float32Array;
  color: Uint8Array;
  cellSize: number;
  gridCols: number;
  gridRows: number;
  cellHead: Int32Array;
  particleNext: Int32Array;
}

export function createParticleSwarm(
  count: number,
  width: number,
  height: number,
  cellSize = 24
): ParticleSwarmState {
  const safeW = Math.max(100, width);
  const safeH = Math.max(100, height);
  const gridCols = Math.max(1, Math.ceil(safeW / cellSize));
  const gridRows = Math.max(1, Math.ceil(safeH / cellSize));
  const numCells = gridCols * gridRows;

  const x = new Float32Array(count);
  const y = new Float32Array(count);
  const vx = new Float32Array(count);
  const vy = new Float32Array(count);
  const ax = new Float32Array(count);
  const ay = new Float32Array(count);
  const mass = new Float32Array(count);
  const radius = new Float32Array(count);
  const color = new Uint8Array(count);

  for (let i = 0; i < count; i++) {
    x[i] = Math.random() * (safeW - 40) + 20;
    y[i] = Math.random() * (safeH - 40) + 20;
    vx[i] = (Math.random() - 0.5) * 60;
    vy[i] = (Math.random() - 0.5) * 60;
    mass[i] = 1.0;
    radius[i] = 3.2;
    color[i] = i % 4;
  }

  return {
    count,
    x,
    y,
    vx,
    vy,
    ax,
    ay,
    mass,
    radius,
    color,
    cellSize,
    gridCols,
    gridRows,
    cellHead: new Int32Array(numCells),
    particleNext: new Int32Array(count)
  };
}

export function resetParticleSwarmPositions(
  state: ParticleSwarmState,
  width: number,
  height: number
): void {
  const { count, x, y, vx, vy, ax, ay } = state;
  for (let i = 0; i < count; i++) {
    x[i] = Math.random() * (width - 40) + 20;
    y[i] = Math.random() * (height - 40) + 20;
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
  const {
    count,
    x,
    y,
    vx,
    vy,
    ax,
    ay,
    mass,
    radius,
    cellSize,
    gridCols,
    gridRows,
    cellHead,
    particleNext
  } = state;

  // 1. Verlet position update
  for (let i = 0; i < count; i++) {
    x[i] += vx[i] * dt + 0.5 * ax[i] * dt * dt;
    y[i] += vy[i] * dt + 0.5 * ay[i] * dt * dt;

    const r = radius[i];
    if (x[i] < r) {
      x[i] = r;
      vx[i] = -vx[i] * restitution;
    } else if (x[i] > width - r) {
      x[i] = width - r;
      vx[i] = -vx[i] * restitution;
    }

    if (y[i] < r) {
      y[i] = r;
      vy[i] = -vy[i] * restitution;
    } else if (y[i] > height - r) {
      y[i] = height - r;
      vy[i] = -vy[i] * restitution;
    }
  }

  // 2. Spatial-hash grid distribution
  cellHead.fill(-1);
  for (let i = 0; i < count; i++) {
    const c = Math.max(0, Math.min(gridCols - 1, Math.floor(x[i] / cellSize)));
    const r = Math.max(0, Math.min(gridRows - 1, Math.floor(y[i] / cellSize)));
    const cellIdx = r * gridCols + c;
    particleNext[i] = cellHead[cellIdx];
    cellHead[cellIdx] = i;
  }

  // 3. Save old accelerations & compute forces
  const oldAx = new Float32Array(ax);
  const oldAy = new Float32Array(ay);

  for (let i = 0; i < count; i++) {
    ax[i] = 0;
    ay[i] = gravityY;

    if (attractorMode !== 'none') {
      const dx = attractorX - x[i];
      const dy = attractorY - y[i];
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
    const c = Math.max(0, Math.min(gridCols - 1, Math.floor(x[i] / cellSize)));
    const r = Math.max(0, Math.min(gridRows - 1, Math.floor(y[i] / cellSize)));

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

              ax[i] -= (fRepel / mass[i]) * nx;
              ay[i] -= (fRepel / mass[i]) * ny;
              ax[j] += (fRepel / mass[j]) * nx;
              ay[j] += (fRepel / mass[j]) * ny;
            }
          }
          j = particleNext[j];
        }
      }
    }
  }

  // 4. Verlet velocity update
  let maxSpeed = 0;
  let totalSpeed = 0;
  for (let i = 0; i < count; i++) {
    vx[i] += 0.5 * (oldAx[i] + ax[i]) * dt;
    vy[i] += 0.5 * (oldAy[i] + ay[i]) * dt;
    vx[i] *= 0.998;
    vy[i] *= 0.998;

    const speed = Math.hypot(vx[i], vy[i]);
    if (speed > maxSpeed) maxSpeed = speed;
    totalSpeed += speed;
  }

  const avgSpeed = totalSpeed / (count || 1);
  return { maxSpeed, avgSpeed };
}
