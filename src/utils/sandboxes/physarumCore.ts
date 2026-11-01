/**
 * Pure Functional Core for Physarum Polycephalum (Slime Mold Chemotaxis).
 * - Implements Jeff Jones (2010) multi-agent chemo-attractant simulation:
 *   3-sensor sensory phase -> motor phase -> trail deposition -> 3x3 diffusion & decay.
 * - Zero DOM / zero window dependencies. Pure Node-erasable TypeScript.
 */

export interface PhysarumState {
  width: number;
  height: number;
  agentCount: number;
  ax: Float32Array;
  ay: Float32Array;
  angle: Float32Array;
  trail: Float32Array;
  nextTrail: Float32Array;
}

/**
 * Creates and initializes a Physarum simulation environment.
 */
export function createPhysarumWorld(
  width: number,
  height: number,
  agentCount: number,
  seedMode: 'ring' | 'center' | 'random' = 'ring'
): PhysarumState {
  const w = Math.max(16, width);
  const h = Math.max(16, height);
  const count = Math.max(1, agentCount);

  const ax = new Float32Array(count);
  const ay = new Float32Array(count);
  const angle = new Float32Array(count);
  const trail = new Float32Array(w * h);
  const nextTrail = new Float32Array(w * h);

  const centerX = w / 2;
  const centerY = h / 2;

  if (seedMode === 'center') {
    for (let i = 0; i < count; i++) {
      const r = Math.random() * (Math.min(w, h) * 0.1);
      const theta = Math.random() * Math.PI * 2;
      ax[i] = centerX + r * Math.cos(theta);
      ay[i] = centerY + r * Math.sin(theta);
      angle[i] = Math.random() * Math.PI * 2;
    }
  } else if (seedMode === 'random') {
    for (let i = 0; i < count; i++) {
      ax[i] = Math.random() * w;
      ay[i] = Math.random() * h;
      angle[i] = Math.random() * Math.PI * 2;
    }
  } else {
    // Default 'ring': agents arranged along an annular boundary facing inward
    const radius = Math.min(w, h) * 0.35;
    for (let i = 0; i < count; i++) {
      const r = Math.random() * radius;
      const theta = Math.random() * Math.PI * 2;
      ax[i] = centerX + r * Math.cos(theta);
      ay[i] = centerY + r * Math.sin(theta);
      angle[i] = theta + Math.PI; // Face inward toward center
    }
  }

  return {
    width: w,
    height: h,
    agentCount: count,
    ax,
    ay,
    angle,
    trail,
    nextTrail
  };
}

/**
 * Samples trail pheromone intensity at an offset relative to agent heading.
 * Returns -1 if the sample location falls out of world bounds (repelling boundaries).
 */
function sampleSensor(
  trail: Float32Array,
  w: number,
  h: number,
  x: number,
  y: number,
  agentAngle: number,
  sensorDist: number,
  sensorOffsetAngle: number
): number {
  const theta = agentAngle + sensorOffsetAngle;
  const sx = Math.floor(x + Math.cos(theta) * sensorDist);
  const sy = Math.floor(y + Math.sin(theta) * sensorDist);

  if (sx < 0 || sx >= w || sy < 0 || sy >= h) {
    return -1.0;
  }
  return trail[sy * w + sx];
}

/**
 * Executes agent sensory evaluation, motor steering, boundary reflections,
 * and chemo-attractant trail deposition.
 */
export function stepPhysarumAgents(
  state: PhysarumState,
  sensorAngleRad: number,
  sensorDist: number,
  turnSpeedRad: number,
  moveSpeed: number,
  depositAmount: number,
  rngState?: { seed: number }
): void {
  const { width, height, agentCount, ax, ay, angle, trail } = state;

  // LCG pseudo-random generator or fallback to Math.random
  const nextRng = rngState
    ? () => {
        rngState.seed = (rngState.seed * 1664525 + 1013904223) >>> 0;
        return rngState.seed / 4294967296;
      }
    : Math.random;

  for (let i = 0; i < agentCount; i++) {
    const curX = ax[i];
    const curY = ay[i];
    const curAngle = angle[i];

    // Sample 3 forward-facing receptors (Forward, Left, Right)
    const weightFwd = sampleSensor(trail, width, height, curX, curY, curAngle, sensorDist, 0);
    const weightLeft = sampleSensor(trail, width, height, curX, curY, curAngle, sensorDist, -sensorAngleRad);
    const weightRight = sampleSensor(trail, width, height, curX, curY, curAngle, sensorDist, sensorAngleRad);

    let newAngle = curAngle;

    if (weightFwd > weightLeft && weightFwd > weightRight) {
      // Direct forward path has highest attraction; maintain heading
    } else if (weightFwd < weightLeft && weightFwd < weightRight) {
      // Both lateral sensors detect higher chemo-attractant than center; turn randomly
      newAngle += (nextRng() < 0.5 ? 1 : -1) * turnSpeedRad;
    } else if (weightLeft > weightRight) {
      newAngle -= turnSpeedRad;
    } else if (weightRight > weightLeft) {
      newAngle += turnSpeedRad;
    }

    // Advance agent along updated heading
    let nextX = curX + Math.cos(newAngle) * moveSpeed;
    let nextY = curY + Math.sin(newAngle) * moveSpeed;

    // Hard boundary elastic reflections
    if (nextX < 0) {
      nextX = 0;
      newAngle = Math.PI - newAngle;
    } else if (nextX >= width) {
      nextX = width - 1;
      newAngle = Math.PI - newAngle;
    }

    if (nextY < 0) {
      nextY = 0;
      newAngle = -newAngle;
    } else if (nextY >= height) {
      nextY = height - 1;
      newAngle = -newAngle;
    }

    ax[i] = nextX;
    ay[i] = nextY;
    angle[i] = newAngle;

    // Deposit chemo-attractant pheromone onto trail buffer
    const cx = Math.floor(nextX);
    const cy = Math.floor(nextY);
    const idx = cy * width + cx;
    trail[idx] = Math.min(trail[idx] + depositAmount, 10.0);
  }
}

/**
 * Applies 3x3 spatial box convolution and exponential decay to the trail map.
 */
export function diffuseAndDecayTrail(
  state: PhysarumState,
  diffuseWeight: number,
  decayFactor: number
): void {
  const { width, height, trail, nextTrail } = state;
  const dw = Math.max(0, Math.min(1, diffuseWeight));
  const df = Math.max(0, Math.min(1, decayFactor));
  const oneMinusDw = 1.0 - dw;

  for (let y = 1; y < height - 1; y++) {
    const rowPrev = (y - 1) * width;
    const rowCurr = y * width;
    const rowNext = (y + 1) * width;

    for (let x = 1; x < width - 1; x++) {
      const sum =
        trail[rowPrev + (x - 1)] + trail[rowPrev + x] + trail[rowPrev + (x + 1)] +
        trail[rowCurr + (x - 1)] + trail[rowCurr + x] + trail[rowCurr + (x + 1)] +
        trail[rowNext + (x - 1)] + trail[rowNext + x] + trail[rowNext + (x + 1)];

      const boxAvg = sum / 9.0;
      nextTrail[rowCurr + x] = (trail[rowCurr + x] * oneMinusDw + boxAvg * dw) * df;
    }
  }

  // Preserve edge rows and columns with pure decay
  for (let x = 0; x < width; x++) {
    nextTrail[x] = trail[x] * df;
    nextTrail[(height - 1) * width + x] = trail[(height - 1) * width + x] * df;
  }
  for (let y = 0; y < height; y++) {
    nextTrail[y * width] = trail[y * width] * df;
    nextTrail[y * width + (width - 1)] = trail[y * width + (width - 1)] * df;
  }

  trail.set(nextTrail);
}

/**
 * Maps continuous trail values to high-contrast bioluminescent RGBA pixels.
 */
export function renderPhysarumToRgba(
  state: PhysarumState,
  rgbaOut: Uint8ClampedArray,
  maxTrailVal = 3.5
): void {
  const { width, height, trail } = state;
  const len = width * height;
  const invMax = 1.0 / Math.max(0.1, maxTrailVal);

  for (let i = 0; i < len; i++) {
    const val = trail[i];
    const intensity = Math.min(1.0, val * invMax);
    const pIdx = i * 4;

    if (intensity <= 0.01) {
      rgbaOut[pIdx] = 5;
      rgbaOut[pIdx + 1] = 6;
      rgbaOut[pIdx + 2] = 8;
    } else {
      // Bioluminescent lime green to electric cyan gradient
      rgbaOut[pIdx] = Math.floor(intensity * 163);      // #a3e635 Lime
      rgbaOut[pIdx + 1] = Math.floor(intensity * 230);
      rgbaOut[pIdx + 2] = Math.floor(intensity * 53);
    }
    rgbaOut[pIdx + 3] = 255;
  }
}
