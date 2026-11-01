/**
 * Pure Functional Core for Boids Flocking Dynamics & Swarm Intelligence.
 * Implements:
 * - Contiguous Float32Array arrays for boids position and velocity
 * - O(N) Spatial-hash acceleration grid (cellHead, particleNext)
 * - Classical Reynolds flocking rules (Separation, Alignment, Cohesion)
 * - Predator evasion force vector
 * - Vicsek polarization order parameter: Phi = |sum(v)| / sum(|v|) in [0, 1]
 *
 * Zero DOM / Zero Window dependencies. Fully Node-erasable TypeScript.
 */

export interface BoidsFlockState {
  maxCount: number;
  x: Float32Array;
  y: Float32Array;
  vx: Float32Array;
  vy: Float32Array;
  cellSize: number;
  gridCols: number;
  gridRows: number;
  cellHead: Int32Array;
  particleNext: Int32Array;
}

export function createBoidsFlock(
  maxCount: number,
  width: number,
  height: number,
  cellSize = 48
): BoidsFlockState {
  const safeW = Math.max(100, width);
  const safeH = Math.max(100, height);
  const gridCols = Math.max(1, Math.ceil(safeW / cellSize));
  const gridRows = Math.max(1, Math.ceil(safeH / cellSize));
  const numCells = gridCols * gridRows;

  const x = new Float32Array(maxCount);
  const y = new Float32Array(maxCount);
  const vx = new Float32Array(maxCount);
  const vy = new Float32Array(maxCount);

  for (let i = 0; i < maxCount; i++) {
    x[i] = Math.random() * safeW;
    y[i] = Math.random() * safeH;
    const angle = Math.random() * Math.PI * 2;
    const speed = 2.5 + Math.random() * 2;
    vx[i] = Math.cos(angle) * speed;
    vy[i] = Math.sin(angle) * speed;
  }

  return {
    maxCount,
    x,
    y,
    vx,
    vy,
    cellSize,
    gridCols,
    gridRows,
    cellHead: new Int32Array(numCells),
    particleNext: new Int32Array(maxCount)
  };
}

export function stepBoidsFlock(
  state: BoidsFlockState,
  activeCount: number,
  width: number,
  height: number,
  sepWeight: number,
  alignWeight: number,
  cohWeight: number,
  perceptionRadius: number,
  maxSpeed: number,
  predatorX: number,
  predatorY: number,
  predatorActive: boolean
): { orderParameter: number } {
  const count = Math.min(activeCount, state.maxCount);
  const { x, y, vx, vy, cellSize, gridCols, gridRows, cellHead, particleNext } = state;
  const percepSq = perceptionRadius * perceptionRadius;
  const sepDist = perceptionRadius * 0.45;
  const sepDistSq = sepDist * sepDist;

  // 1. Rebuild spatial-hash acceleration grid
  cellHead.fill(-1);
  for (let i = 0; i < count; i++) {
    const c = Math.max(0, Math.min(gridCols - 1, Math.floor(x[i] / cellSize)));
    const r = Math.max(0, Math.min(gridRows - 1, Math.floor(y[i] / cellSize)));
    const cellIdx = r * gridCols + c;
    particleNext[i] = cellHead[cellIdx];
    cellHead[cellIdx] = i;
  }

  const searchRadiusCells = Math.max(1, Math.ceil(perceptionRadius / cellSize));
  const maxSteerForce = 0.25;

  let sumVx = 0;
  let sumVy = 0;
  let sumSpeed = 0;

  for (let i = 0; i < count; i++) {
    let sepX = 0;
    let sepY = 0;
    let alignVx = 0;
    let alignVy = 0;
    let centerPosX = 0;
    let centerPosY = 0;
    let neighborCount = 0;
    let sepCount = 0;

    const c = Math.max(0, Math.min(gridCols - 1, Math.floor(x[i] / cellSize)));
    const r = Math.max(0, Math.min(gridRows - 1, Math.floor(y[i] / cellSize)));

    for (let dr = -searchRadiusCells; dr <= searchRadiusCells; dr++) {
      const nr = r + dr;
      if (nr < 0 || nr >= gridRows) continue;
      for (let dc = -searchRadiusCells; dc <= searchRadiusCells; dc++) {
        const nc = c + dc;
        if (nc < 0 || nc >= gridCols) continue;

        let j = cellHead[nr * gridCols + nc];
        while (j !== -1) {
          if (j !== i && j < count) {
            const dx = x[j] - x[i];
            const dy = y[j] - y[i];
            const d2 = dx * dx + dy * dy;

            if (d2 < percepSq && d2 > 1e-4) {
              neighborCount++;
              alignVx += vx[j];
              alignVy += vy[j];
              centerPosX += x[j];
              centerPosY += y[j];

              if (d2 < sepDistSq) {
                const dist = Math.sqrt(d2);
                sepX -= (dx / dist) / dist;
                sepY -= (dy / dist) / dist;
                sepCount++;
              }
            }
          }
          j = particleNext[j];
        }
      }
    }

    let steerX = 0;
    let steerY = 0;

    if (neighborCount > 0) {
      // Alignment: match average velocity
      alignVx /= neighborCount;
      alignVy /= neighborCount;
      const alignSpeed = Math.hypot(alignVx, alignVy) || 1e-6;
      steerX += ((alignVx / alignSpeed) * maxSpeed - vx[i]) * alignWeight;
      steerY += ((alignVy / alignSpeed) * maxSpeed - vy[i]) * alignWeight;

      // Cohesion: steer toward center of mass
      centerPosX /= neighborCount;
      centerPosY /= neighborCount;
      const toCenterX = centerPosX - x[i];
      const toCenterY = centerPosY - y[i];
      const distToCenter = Math.hypot(toCenterX, toCenterY) || 1e-6;
      steerX += ((toCenterX / distToCenter) * maxSpeed - vx[i]) * cohWeight * 0.5;
      steerY += ((toCenterY / distToCenter) * maxSpeed - vy[i]) * cohWeight * 0.5;
    }

    if (sepCount > 0) {
      const sepMag = Math.hypot(sepX, sepY) || 1e-6;
      steerX += ((sepX / sepMag) * maxSpeed - vx[i]) * sepWeight;
      steerY += ((sepY / sepMag) * maxSpeed - vy[i]) * sepWeight;
    }

    // Predator evasion
    if (predatorActive) {
      const predDx = x[i] - predatorX;
      const predDy = y[i] - predatorY;
      const predDist = Math.hypot(predDx, predDy);
      if (predDist < perceptionRadius * 2.5 && predDist > 1e-3) {
        const factor = (perceptionRadius * 2.5 - predDist) / (perceptionRadius * 2.5);
        steerX += (predDx / predDist) * maxSpeed * 3.2 * factor;
        steerY += (predDy / predDist) * maxSpeed * 3.2 * factor;
      }
    }

    // Clamp steering
    const steerMag = Math.hypot(steerX, steerY);
    if (steerMag > maxSteerForce * 10) {
      steerX = (steerX / steerMag) * maxSteerForce * 10;
      steerY = (steerY / steerMag) * maxSteerForce * 10;
    }

    vx[i] += steerX * 0.2;
    vy[i] += steerY * 0.2;

    // Clamp speed between 20% and 100% of maxSpeed
    const currentSpeed = Math.hypot(vx[i], vy[i]);
    if (currentSpeed > maxSpeed) {
      vx[i] = (vx[i] / currentSpeed) * maxSpeed;
      vy[i] = (vy[i] / currentSpeed) * maxSpeed;
    } else if (currentSpeed < maxSpeed * 0.2 && currentSpeed > 1e-4) {
      const boost = (maxSpeed * 0.2) / currentSpeed;
      vx[i] *= boost;
      vy[i] *= boost;
    }

    // Toroidal wrapping
    x[i] += vx[i];
    y[i] += vy[i];

    if (x[i] < 0) x[i] += width;
    else if (x[i] >= width) x[i] -= width;
    if (y[i] < 0) y[i] += height;
    else if (y[i] >= height) y[i] -= height;

    const spd = Math.hypot(vx[i], vy[i]);
    sumVx += vx[i];
    sumVy += vy[i];
    sumSpeed += spd;
  }

  // Vicsek order parameter Phi = |sum(v)| / sum(|v|)
  const sumVelMag = Math.hypot(sumVx, sumVy);
  const orderParameter = sumSpeed > 1e-6 ? Math.min(1.0, sumVelMag / sumSpeed) : 0;

  return { orderParameter };
}
