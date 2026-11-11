/**
 * Pure Functional Core for Boids Flocking Dynamics & Swarm Intelligence.
 * Implements:
 * - Contiguous Float32Array / Uint8Array / Int32Array Struct-of-Arrays buffers
 * - O(N) Spatial-hash acceleration grid (gridHead, gridNext, CELL_SIZE = 60 >= perceptionRadius)
 * - Classical Reynolds flocking rules (Separation, Alignment, Cohesion)
 * - 5 Plus Mode Regimes:
 *   1. Starlings (Topological k=7 nearest neighbors, Cavagna et al. PNAS 2010 STARFLAG)
 *   2. Hawk Hunt (3-species Apex Predator, Prey flash expansion, Guardian Falcon interceptors)
 *   3. Abyssal (Viscous fluid drag + angular acceleration bioluminescent flare)
 *   4. Thermal (Atmospheric convective updraft chimneys + sinusoidal wind field)
 *   5. Multi-Biome (3-species ecological niche competition & inter-species repulsion)
 * - Obstacle wall repulsion & interactive cursor forces (food, predator, scatter)
 * - Vicsek polarization / flock coherence order parameter: C = |sum(v)| / sum(|v|) in [0, 1]
 *
 * Zero DOM / Zero Window dependencies. Fully Node-erasable TypeScript.
 */

export const CELL_SIZE = 60;
export const MAX_BOIDS = 800;

export type BoidRegime =
  | 'standard'
  | 'starlings'
  | 'hawkhunt'
  | 'abyssal'
  | 'thermal'
  | 'multibiome';

export type BoidCursorMode = 'food' | 'predator' | 'scatter' | 'obstacle' | 'none';

export interface BoidObstacle {
  x: number;
  y: number;
  r: number;
}

export interface BoidsFlockState {
  maxCount: number;
  posX: Float32Array;
  posY: Float32Array;
  velX: Float32Array;
  velY: Float32Array;
  accX: Float32Array;
  accY: Float32Array;
  species: Uint8Array;
  energy: Float32Array;
  trailX: Float32Array;
  trailY: Float32Array;
  kDist: Float32Array;
  kIdx: Int32Array;
  cellSize: number;
  gridCols: number;
  gridRows: number;
  gridHead: Int32Array;
  gridNext: Int32Array;
  // Aliases for legacy callers
  x: Float32Array;
  y: Float32Array;
  vx: Float32Array;
  vy: Float32Array;
  cellHead: Int32Array;
  particleNext: Int32Array;
}

export interface BoidsStepParams {
  boidCount: number;
  width: number;
  height: number;
  regime: BoidRegime;
  mode: BoidCursorMode;
  separationWeight: number;
  alignmentWeight: number;
  cohesionWeight: number;
  maxSpeed: number;
  maxForce: number;
  perceptionRadius: number;
  desiredSeparation: number;
  mouseX: number;
  mouseY: number;
  frameNow: number;
  obstacles: BoidObstacle[];
}

export function createBoidsFlock(
  maxCount = MAX_BOIDS,
  width = 800,
  height = 600,
  cellSize = CELL_SIZE
): BoidsFlockState {
  const safeMaxCount = Number.isFinite(maxCount)
    ? Math.max(1, Math.min(50000, Math.floor(maxCount)))
    : MAX_BOIDS;
  const safeW = Number.isFinite(width) && width > 0 ? Math.max(1, Math.min(16384, width)) : 1;
  const safeH = Number.isFinite(height) && height > 0 ? Math.max(1, Math.min(16384, height)) : 1;
  const safeCellSize =
    Number.isFinite(cellSize) && cellSize > 0 ? Math.max(4, Math.min(2048, cellSize)) : CELL_SIZE;
  const gridCols = Math.max(1, Math.ceil(safeW / safeCellSize));
  const gridRows = Math.max(1, Math.ceil(safeH / safeCellSize));
  const numCells = gridCols * gridRows;

  const posX = new Float32Array(safeMaxCount);
  const posY = new Float32Array(safeMaxCount);
  const velX = new Float32Array(safeMaxCount);
  const velY = new Float32Array(safeMaxCount);
  const accX = new Float32Array(safeMaxCount);
  const accY = new Float32Array(safeMaxCount);
  const species = new Uint8Array(safeMaxCount);
  const energy = new Float32Array(safeMaxCount);
  const trailX = new Float32Array(safeMaxCount * 4);
  const trailY = new Float32Array(safeMaxCount * 4);
  const kDist = new Float32Array(7);
  const kIdx = new Int32Array(7);
  const gridHead = new Int32Array(numCells);
  const gridNext = new Int32Array(safeMaxCount);

  const state: BoidsFlockState = {
    maxCount: safeMaxCount,
    posX,
    posY,
    velX,
    velY,
    accX,
    accY,
    species,
    energy,
    trailX,
    trailY,
    kDist,
    kIdx,
    cellSize: safeCellSize,
    gridCols,
    gridRows,
    gridHead,
    gridNext,
    x: posX,
    y: posY,
    vx: velX,
    vy: velY,
    cellHead: gridHead,
    particleNext: gridNext
  };

  initBoidsRegimeFlock(state, safeMaxCount, 'standard', safeW, safeH, 3.6);
  return state;
}

export function updateFlockGridDimensions(
  state: BoidsFlockState,
  width: number,
  height: number
): void {
  const safeW = Number.isFinite(width) && width > 0 ? Math.max(1, Math.min(16384, width)) : 1;
  const safeH = Number.isFinite(height) && height > 0 ? Math.max(1, Math.min(16384, height)) : 1;
  const safeCell = Number.isFinite(state.cellSize) && state.cellSize > 0
    ? Math.max(4, Math.min(2048, state.cellSize))
    : CELL_SIZE;
  state.cellSize = safeCell;
  state.gridCols = Math.max(1, Math.ceil(safeW / safeCell));
  state.gridRows = Math.max(1, Math.ceil(safeH / safeCell));
  const maxCells = state.gridCols * state.gridRows;
  if (state.gridHead.length < maxCells) {
    state.gridHead = new Int32Array(maxCells);
    state.cellHead = state.gridHead;
  }
}

export function spawnBoidInFlock(
  state: BoidsFlockState,
  i: number,
  width: number,
  height: number,
  maxSpeed: number,
  spec = 0,
  x?: number,
  y?: number
): void {
  if (!Number.isFinite(i) || i < 0 || i >= state.maxCount) return;
  const idx = Math.floor(i);
  const safeW = Number.isFinite(width) && width > 0 ? Math.max(1, Math.min(16384, width)) : 1;
  const safeH = Number.isFinite(height) && height > 0 ? Math.max(1, Math.min(16384, height)) : 1;
  const safeMaxSpd = Number.isFinite(maxSpeed) && maxSpeed > 0 ? Math.max(0.1, Math.min(200, maxSpeed)) : 3.6;
  const safeSpec = Number.isFinite(spec) ? Math.max(0, Math.min(255, Math.floor(spec))) : 0;
  const px = x !== undefined && Number.isFinite(x) ? Math.max(-16384, Math.min(32768, x)) : Math.random() * safeW;
  const py = y !== undefined && Number.isFinite(y) ? Math.max(-16384, Math.min(32768, y)) : Math.random() * safeH;
  state.posX[idx] = px;
  state.posY[idx] = py;
  const angle = Math.random() * Math.PI * 2;
  const spd = safeSpec === 1 ? safeMaxSpd * 1.3 : safeMaxSpd * (0.7 + Math.random() * 0.6);
  state.velX[idx] = Math.cos(angle) * spd;
  state.velY[idx] = Math.sin(angle) * spd;
  state.accX[idx] = 0;
  state.accY[idx] = 0;
  state.species[idx] = safeSpec;
  state.energy[idx] = Math.random();

  for (let t = 0; t < 4; t++) {
    state.trailX[idx * 4 + t] = px;
    state.trailY[idx * 4 + t] = py;
  }
}

export function initBoidsRegimeFlock(
  state: BoidsFlockState,
  count: number,
  regime: BoidRegime,
  width: number,
  height: number,
  maxSpeed: number
): number {
  const safeCount = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
  const boidCount = Math.min(safeCount, state.maxCount);
  for (let i = 0; i < boidCount; i++) {
    let spec = 0;
    if (regime === 'hawkhunt') {
      spec = i % 25 === 0 ? 1 : i % 12 === 0 ? 2 : 0;
    } else if (regime === 'abyssal') {
      spec = 3;
    } else if (regime === 'multibiome') {
      spec = 4 + (i % 3);
    } else {
      spec = 0;
    }
    spawnBoidInFlock(state, i, width, height, maxSpeed, spec);
  }
  return boidCount;
}

export function buildBoidsSpatialGrid(state: BoidsFlockState, count: number): void {
  const safeCount = Number.isFinite(count) ? Math.max(0, Math.min(Math.floor(count), state.maxCount)) : 0;
  const { posX, posY, gridCols, gridRows, gridHead, gridNext } = state;
  const cellSize = Number.isFinite(state.cellSize) && state.cellSize > 0
    ? Math.max(4, Math.min(2048, state.cellSize))
    : CELL_SIZE;
  state.cellSize = cellSize;
  gridHead.fill(-1);
  for (let i = 0; i < safeCount; i++) {
    if (
      !Number.isFinite(posX[i]) ||
      !Number.isFinite(posY[i]) ||
      Math.abs(posX[i]) > 1e6 ||
      Math.abs(posY[i]) > 1e6
    ) {
      posX[i] = 0;
      posY[i] = 0;
      gridNext[i] = -1;
      continue;
    }
    const cx = Math.floor(posX[i] / cellSize);
    const cy = Math.floor(posY[i] / cellSize);
    if (cx >= 0 && cx < gridCols && cy >= 0 && cy < gridRows) {
      const cellIdx = cy * gridCols + cx;
      gridNext[i] = gridHead[cellIdx];
      gridHead[cellIdx] = i;
    } else {
      gridNext[i] = -1;
    }
  }
}

export function stepBoidsRegime(
  state: BoidsFlockState,
  params: BoidsStepParams
): { coherence: number; orderParameter: number } {
  const boidCount = Number.isFinite(params.boidCount)
    ? Math.max(0, Math.min(Math.floor(params.boidCount), state.maxCount))
    : 0;
  const {
    width: rawWidth,
    height: rawHeight,
    regime: currentRegime,
    mode,
    mouseX: rawMouseX,
    mouseY: rawMouseY,
    obstacles: rawObstacles
  } = params;

  if (
    boidCount === 0 ||
    !Number.isFinite(rawWidth) ||
    !Number.isFinite(rawHeight) ||
    rawWidth <= 0 ||
    rawHeight <= 0
  ) {
    return { coherence: 0, orderParameter: 0 };
  }

  const width = Math.max(1, Math.min(16384, rawWidth));
  const height = Math.max(1, Math.min(16384, rawHeight));
  const separationWeight = Number.isFinite(params.separationWeight)
    ? Math.max(-50, Math.min(50, params.separationWeight))
    : 1.5;
  const alignmentWeight = Number.isFinite(params.alignmentWeight)
    ? Math.max(-50, Math.min(50, params.alignmentWeight))
    : 1.0;
  const cohesionWeight = Number.isFinite(params.cohesionWeight)
    ? Math.max(-50, Math.min(50, params.cohesionWeight))
    : 1.0;
  const maxSpeed = Number.isFinite(params.maxSpeed) && params.maxSpeed > 0
    ? Math.max(0.1, Math.min(200, params.maxSpeed))
    : 3.6;
  const maxForce = Number.isFinite(params.maxForce) && params.maxForce > 0
    ? Math.max(1e-4, Math.min(50, params.maxForce))
    : 0.12;
  const perceptionRadius = Number.isFinite(params.perceptionRadius) && params.perceptionRadius > 0
    ? Math.max(1, Math.min(2000, params.perceptionRadius))
    : 55;
  const desiredSeparation = Number.isFinite(params.desiredSeparation) && params.desiredSeparation > 0
    ? Math.max(1, Math.min(1000, params.desiredSeparation))
    : 24;
  const frameNow = Number.isFinite(params.frameNow)
    ? (((params.frameNow % 1e6) + 1e6) % 1e6)
    : 0;
  const mouseX = Number.isFinite(rawMouseX) ? Math.max(-1e6, Math.min(1e6, rawMouseX)) : -1;
  const mouseY = Number.isFinite(rawMouseY) ? Math.max(-1e6, Math.min(1e6, rawMouseY)) : -1;
  const obstacles = Array.isArray(rawObstacles) ? rawObstacles : [];

  updateFlockGridDimensions(state, width, height);
  buildBoidsSpatialGrid(state, boidCount);

  const {
    posX,
    posY,
    velX,
    velY,
    accX,
    accY,
    species,
    energy,
    trailX,
    trailY,
    kDist,
    kIdx,
    cellSize,
    gridCols,
    gridRows,
    gridHead,
    gridNext
  } = state;

  const cellSpan = Math.max(1, Math.min(4, Math.ceil(perceptionRadius / cellSize)));
  const starlingSpan = 2;

  let totalVelX = 0;
  let totalVelY = 0;
  let totalSpeed = 0;

  for (let i = 0; i < boidCount; i++) {
    let sepX = 0,
      sepY = 0,
      sepCount = 0;
    let aliX = 0,
      aliY = 0,
      aliCount = 0;
    let cohX = 0,
      cohY = 0,
      cohCount = 0;

    const px = posX[i];
    const py = posY[i];
    const vx = Number.isFinite(velX[i]) ? velX[i] : 0;
    const vy = Number.isFinite(velY[i]) ? velY[i] : 0;
    const sp = species[i];

    const cx = Math.floor(px / cellSize);
    const cy = Math.floor(py / cellSize);

    if (currentRegime === 'starlings') {
      // Andrea Cavagna et al. (PNAS 2010 STARFLAG): Topological k=7 nearest neighbors
      kDist.fill(1e9);
      kIdx.fill(-1);
      let kCount = 0;

      for (let dy = -starlingSpan; dy <= starlingSpan; dy++) {
        for (let dx = -starlingSpan; dx <= starlingSpan; dx++) {
          const ncx = cx + dx;
          const ncy = cy + dy;
          if (ncx < 0 || ncx >= gridCols || ncy < 0 || ncy >= gridRows) continue;
          let neighbor = gridHead[ncy * gridCols + ncx];

          while (neighbor !== -1) {
            if (neighbor !== i) {
              const dxPos = posX[neighbor] - px;
              const dyPos = posY[neighbor] - py;
              const distSq = dxPos * dxPos + dyPos * dyPos;

              if (distSq > 0 && distSq < kDist[6]) {
                let insertPos = 6;
                while (insertPos > 0 && distSq < kDist[insertPos - 1]) {
                  kDist[insertPos] = kDist[insertPos - 1];
                  kIdx[insertPos] = kIdx[insertPos - 1];
                  insertPos--;
                }
                kDist[insertPos] = distSq;
                kIdx[insertPos] = neighbor;
                if (kCount < 7) kCount++;
              }
            }
            neighbor = gridNext[neighbor];
          }
        }
      }

      for (let k = 0; k < kCount; k++) {
        const neighbor = kIdx[k];
        if (neighbor === -1) break;
        const dxPos = posX[neighbor] - px;
        const dyPos = posY[neighbor] - py;
        const d = Math.sqrt(kDist[k]);

        if (d < desiredSeparation && d > 0) {
          sepX -= dxPos / d;
          sepY -= dyPos / d;
          sepCount++;
        }

        aliX += velX[neighbor];
        aliY += velY[neighbor];
        aliCount++;

        cohX += posX[neighbor];
        cohY += posY[neighbor];
        cohCount++;
      }
    } else {
      const percepSq = perceptionRadius * perceptionRadius;
      for (let dy = -cellSpan; dy <= cellSpan; dy++) {
        for (let dx = -cellSpan; dx <= cellSpan; dx++) {
          const ncx = cx + dx;
          const ncy = cy + dy;
          if (ncx < 0 || ncx >= gridCols || ncy < 0 || ncy >= gridRows) continue;
          let neighbor = gridHead[ncy * gridCols + ncx];

          while (neighbor !== -1) {
            if (neighbor !== i) {
              const dxPos = posX[neighbor] - px;
              const dyPos = posY[neighbor] - py;
              const distSq = dxPos * dxPos + dyPos * dyPos;

              if (distSq < percepSq && distSq > 0) {
                const d = Math.sqrt(distSq);
                const otherSp = species[neighbor];

                if (currentRegime === 'hawkhunt') {
                  if (sp === 0) {
                    if (otherSp === 1 && d < desiredSeparation * 2.8) {
                      sepX -= (dxPos / d) * 3.5;
                      sepY -= (dyPos / d) * 3.5;
                      sepCount++;
                    } else if (otherSp === 0) {
                      if (d < desiredSeparation) {
                        sepX -= dxPos / d;
                        sepY -= dyPos / d;
                        sepCount++;
                      }
                      aliX += velX[neighbor];
                      aliY += velY[neighbor];
                      aliCount++;
                      cohX += posX[neighbor];
                      cohY += posY[neighbor];
                      cohCount++;
                    } else if (otherSp === 2) {
                      cohX += posX[neighbor];
                      cohY += posY[neighbor];
                      cohCount++;
                    }
                  } else if (sp === 1) {
                    if (otherSp === 0) {
                      cohX += posX[neighbor] * 1.8;
                      cohY += posY[neighbor] * 1.8;
                      cohCount += 1.8;
                    } else if (otherSp === 2 && d < desiredSeparation * 3.0) {
                      sepX -= (dxPos / d) * 2.5;
                      sepY -= (dyPos / d) * 2.5;
                      sepCount++;
                    }
                  } else if (sp === 2) {
                    if (otherSp === 1) {
                      cohX += posX[neighbor] * 2.0;
                      cohY += posY[neighbor] * 2.0;
                      cohCount += 2.0;
                      aliX += velX[neighbor];
                      aliY += velY[neighbor];
                      aliCount++;
                    } else if (otherSp === 0) {
                      if (d < desiredSeparation * 1.5) {
                        sepX -= dxPos / d;
                        sepY -= dyPos / d;
                        sepCount++;
                      }
                      aliX += velX[neighbor] * 0.8;
                      aliY += velY[neighbor] * 0.8;
                      aliCount += 0.8;
                    }
                  }
                } else if (currentRegime === 'multibiome') {
                  if (sp === otherSp) {
                    if (d < desiredSeparation) {
                      sepX -= dxPos / d;
                      sepY -= dyPos / d;
                      sepCount++;
                    }
                    aliX += velX[neighbor] * 1.3;
                    aliY += velY[neighbor] * 1.3;
                    aliCount += 1.3;
                    cohX += posX[neighbor] * 1.1;
                    cohY += posY[neighbor] * 1.1;
                    cohCount += 1.1;
                  } else {
                    if (d < desiredSeparation * 2.0) {
                      sepX -= (dxPos / d) * 2.2;
                      sepY -= (dyPos / d) * 2.2;
                      sepCount++;
                    }
                  }
                } else {
                  if (d < desiredSeparation) {
                    sepX -= dxPos / d;
                    sepY -= dyPos / d;
                    sepCount++;
                  }
                  aliX += velX[neighbor];
                  aliY += velY[neighbor];
                  aliCount++;
                  cohX += posX[neighbor];
                  cohY += posY[neighbor];
                  cohCount++;
                }
              }
            }
            neighbor = gridNext[neighbor];
          }
        }
      }
    }

    // 1. Separation Steering
    if (sepCount > 0) {
      sepX /= sepCount;
      sepY /= sepCount;
      const mag = Math.hypot(sepX, sepY);
      if (mag > 0) {
        sepX = (sepX / mag) * maxSpeed - vx;
        sepY = (sepY / mag) * maxSpeed - vy;
        const forceMag = Math.hypot(sepX, sepY);
        if (forceMag > maxForce * 1.5) {
          sepX = (sepX / forceMag) * (maxForce * 1.5);
          sepY = (sepY / forceMag) * (maxForce * 1.5);
        }
      } else {
        sepX = 0;
        sepY = 0;
      }
    }

    // 2. Alignment Steering
    if (aliCount > 0) {
      aliX /= aliCount;
      aliY /= aliCount;
      const mag = Math.hypot(aliX, aliY);
      if (mag > 0) {
        aliX = (aliX / mag) * maxSpeed - vx;
        aliY = (aliY / mag) * maxSpeed - vy;
        const forceMag = Math.hypot(aliX, aliY);
        if (forceMag > maxForce) {
          aliX = (aliX / forceMag) * maxForce;
          aliY = (aliY / forceMag) * maxForce;
        }
      } else {
        aliX = 0;
        aliY = 0;
      }
    }

    // 3. Cohesion Steering
    if (cohCount > 0) {
      cohX /= cohCount;
      cohY /= cohCount;
      const desiredX = cohX - px;
      const desiredY = cohY - py;
      const d = Math.hypot(desiredX, desiredY);
      if (d > 0) {
        const steerX = (desiredX / d) * maxSpeed - vx;
        const steerY = (desiredY / d) * maxSpeed - vy;
        const forceMag = Math.hypot(steerX, steerY);
        if (forceMag > maxForce) {
          cohX = (steerX / forceMag) * maxForce;
          cohY = (steerY / forceMag) * maxForce;
        } else {
          cohX = steerX;
          cohY = steerY;
        }
      } else {
        cohX = 0;
        cohY = 0;
      }
    }

    let netAccX = sepX * separationWeight + aliX * alignmentWeight + cohX * cohesionWeight;
    let netAccY = sepY * separationWeight + aliY * alignmentWeight + cohY * cohesionWeight;

    // Obstacle Repulsion
    for (let o = 0; o < obstacles.length; o++) {
      const obs = obstacles[o];
      if (!obs || !Number.isFinite(obs.x) || !Number.isFinite(obs.y) || !Number.isFinite(obs.r)) continue;
      const ox = Math.max(-1e6, Math.min(1e6, obs.x));
      const oy = Math.max(-1e6, Math.min(1e6, obs.y));
      const dxObs = px - ox;
      const dyObs = py - oy;
      const rr = Math.max(1, Math.min(1e5, obs.r) + 40);
      const dSq = dxObs * dxObs + dyObs * dyObs;
      if (dSq < rr * rr && dSq > 0) {
        const distObs = Math.sqrt(dSq);
        const repel = (1 - distObs / rr) * maxForce * 3.0;
        netAccX += (dxObs / distObs) * repel;
        netAccY += (dyObs / distObs) * repel;
      }
    }

    // Thermal Updrafts / Atmospheric Wind Field
    if (currentRegime === 'thermal') {
      const windAngle = Math.sin(px * 0.004 + frameNow * 0.0008) * Math.PI * 0.6;
      netAccX += Math.cos(windAngle) * 0.04;
      netAccY += (Math.sin(windAngle) - 0.12) * 0.04;

      const th1X = width * 0.3,
        th1Y = height * 0.5,
        thRadius = 95;
      const th2X = width * 0.72,
        th2Y = height * 0.42;

      const d1 = Math.hypot(px - th1X, py - th1Y);
      if (d1 < thRadius) {
        const factor = 1 - d1 / thRadius;
        netAccY -= factor * 0.15;
        const thA = Math.atan2(py - th1Y, px - th1X);
        netAccX += -Math.sin(thA) * factor * 0.08;
        netAccY += Math.cos(thA) * factor * 0.08;
      }

      const d2 = Math.hypot(px - th2X, py - th2Y);
      if (d2 < thRadius) {
        const factor = 1 - d2 / thRadius;
        netAccY -= factor * 0.15;
        const thA = Math.atan2(py - th2Y, px - th2X);
        netAccX += -Math.sin(thA) * factor * 0.08;
        netAccY += Math.cos(thA) * factor * 0.08;
      }
    }

    // Mouse Force & Interaction
    if (Number.isFinite(mouseX) && Number.isFinite(mouseY) && mouseX > 0 && mouseY > 0) {
      const dxM = mouseX - px;
      const dyM = mouseY - py;
      const distM = Math.hypot(dxM, dyM);

      if (mode === 'food' && distM < 320 && distM > 0) {
        const seekX = (dxM / distM) * maxSpeed - vx;
        const seekY = (dyM / distM) * maxSpeed - vy;
        netAccX += seekX * 0.35;
        netAccY += seekY * 0.35;
      } else if ((mode === 'predator' || mode === 'scatter') && distM < 220 && distM > 0) {
        const fleeFactor = mode === 'scatter' ? 4.0 : 2.2;
        const fleeX = (-dxM / distM) * maxSpeed * (1 - distM / 220) * fleeFactor;
        const fleeY = (-dyM / distM) * maxSpeed * (1 - distM / 220) * fleeFactor;
        netAccX += fleeX;
        netAccY += fleeY;
      }
    }

    if (Number.isFinite(netAccX) && Number.isFinite(netAccY)) {
      accX[i] += netAccX;
      accY[i] += netAccY;
    }
  }

  for (let i = 0; i < boidCount; i++) {
    velX[i] = (Number.isFinite(velX[i]) ? velX[i] : 0) + (Number.isFinite(accX[i]) ? accX[i] : 0);
    velY[i] = (Number.isFinite(velY[i]) ? velY[i] : 0) + (Number.isFinite(accY[i]) ? accY[i] : 0);

    if (currentRegime === 'abyssal') {
      velX[i] *= 0.982;
      velY[i] *= 0.982;
      const turnAcc = Math.hypot(accX[i], accY[i]);
      if (turnAcc > 0.04) {
        energy[i] = Math.min(1.0, energy[i] + turnAcc * 3.0);
      }
      energy[i] *= 0.96;
    }

    const rawSpeed = Math.hypot(velX[i], velY[i]);
    const spLimit = species[i] === 1 ? maxSpeed * 1.3 : maxSpeed;
    let clampedSpeed = rawSpeed;
    if (rawSpeed > spLimit && rawSpeed > 0) {
      velX[i] = (velX[i] / rawSpeed) * spLimit;
      velY[i] = (velY[i] / rawSpeed) * spLimit;
      clampedSpeed = spLimit;
    }

    trailX[i * 4 + 3] = trailX[i * 4 + 2];
    trailY[i * 4 + 3] = trailY[i * 4 + 2];
    trailX[i * 4 + 2] = trailX[i * 4 + 1];
    trailY[i * 4 + 2] = trailY[i * 4 + 1];
    trailX[i * 4 + 1] = trailX[i * 4 + 0];
    trailY[i * 4 + 1] = trailY[i * 4 + 0];
    trailX[i * 4 + 0] = posX[i];
    trailY[i * 4 + 0] = posY[i];

    posX[i] += velX[i];
    posY[i] += velY[i];

    accX[i] = 0;
    accY[i] = 0;

    if (posX[i] < -15) posX[i] = width + 15;
    if (posY[i] < -15) posY[i] = height + 15;
    if (posX[i] > width + 15) posX[i] = -15;
    if (posY[i] > height + 15) posY[i] = -15;

    totalVelX += velX[i];
    totalVelY += velY[i];
    totalSpeed += clampedSpeed;
  }

  const netVelocityMag = Math.hypot(totalVelX, totalVelY);
  const coherence = totalSpeed > 0 ? Math.min(1.0, netVelocityMag / totalSpeed) : 0;

  return { coherence, orderParameter: coherence };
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
  return stepBoidsRegime(state, {
    boidCount: activeCount,
    width,
    height,
    regime: 'standard',
    mode: predatorActive ? 'predator' : 'none',
    separationWeight: sepWeight,
    alignmentWeight: alignWeight,
    cohesionWeight: cohWeight,
    maxSpeed,
    maxForce: 0.12,
    perceptionRadius,
    desiredSeparation: 24.0,
    mouseX: predatorX,
    mouseY: predatorY,
    frameNow: 0,
    obstacles: []
  });
}
