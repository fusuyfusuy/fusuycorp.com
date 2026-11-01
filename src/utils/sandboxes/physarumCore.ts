/**
 * Pure Functional Core for Physarum Polycephalum (Slime Mold Chemotaxis).
 * - Implements Jeff Jones (2010) multi-agent chemo-attractant simulation:
 *   3-sensor sensory phase -> motor phase -> trail deposition -> 3x3 diffusion & decay
 *   -> persistent nutrient node attraction -> multi-species mutual repulsion.
 * - Zero DOM / zero window dependencies. Pure Node-erasable TypeScript.
 */

export type PhysarumPalette = 'lime' | 'cyan' | 'thermal' | 'neon';
export type PhysarumPresetId = 'vein' | 'mitosis' | 'labyrinth' | 'starburst';

export interface PhysarumPreset {
  id: PhysarumPresetId;
  sensorAngleDeg: number;
  sensorDist: number;
  turnSpeedRad: number;
  moveSpeed: number;
  decayFactor: number;
  seedMode: 'ring' | 'center' | 'random' | 'clusters';
}

export const PHYSARUM_PRESETS: Record<PhysarumPresetId, PhysarumPreset> = {
  vein: {
    id: 'vein',
    sensorAngleDeg: 45,
    sensorDist: 9,
    turnSpeedRad: 0.4,
    moveSpeed: 1.2,
    decayFactor: 0.94,
    seedMode: 'ring'
  },
  mitosis: {
    id: 'mitosis',
    sensorAngleDeg: 65,
    sensorDist: 6,
    turnSpeedRad: 0.52,
    moveSpeed: 0.95,
    decayFactor: 0.92,
    seedMode: 'clusters'
  },
  labyrinth: {
    id: 'labyrinth',
    sensorAngleDeg: 22,
    sensorDist: 14,
    turnSpeedRad: 0.28,
    moveSpeed: 1.1,
    decayFactor: 0.96,
    seedMode: 'random'
  },
  starburst: {
    id: 'starburst',
    sensorAngleDeg: 35,
    sensorDist: 18,
    turnSpeedRad: 0.45,
    moveSpeed: 1.4,
    decayFactor: 0.95,
    seedMode: 'center'
  }
};

export interface NutrientNode {
  x: number;
  y: number;
  radius: number;
  strength: number;
  label?: string;
}

export interface PhysarumState {
  width: number;
  height: number;
  agentCount: number;
  speciesCount: number;
  ax: Float32Array;
  ay: Float32Array;
  angle: Float32Array;
  species: Uint8Array;
  trail: Float32Array;
  nextTrail: Float32Array;
  speciesTrails: Float32Array[];
  nextSpeciesTrails: Float32Array[];
  nutrients: NutrientNode[];
}

/**
 * Generates normalized [0..1] coordinates for a Tokyo Rail / Steiner network oat-flake topology.
 */
export function getTokyoRailNutrients(width: number, height: number): NutrientNode[] {
  const cx = width * 0.5;
  const cy = height * 0.5;
  const rx = width * 0.36;
  const ry = height * 0.34;

  // Central Tokyo hub + Yamanote inner ring + suburban radial terminals (Tero et al., Science 2010)
  const relCoords: Array<[number, number, number, string]> = [
    [0.0, 0.0, 5, 'TOKYO'],
    [-0.38, -0.32, 4, 'IKEBUKURO'],
    [-0.45, 0.08, 4, 'SHINJUKU'],
    [-0.32, 0.42, 4, 'SHIBUYA'],
    [0.12, 0.48, 4, 'SHINAGAWA'],
    [0.42, 0.15, 4, 'CHIBA'],
    [0.32, -0.38, 4, 'UENO'],
    [-0.82, -0.58, 3.5, 'OMIYA'],
    [-0.88, 0.18, 3.5, 'TACHIKAWA'],
    [-0.62, 0.78, 3.5, 'YOKOHAMA'],
    [0.78, 0.52, 3.5, 'KISARAZU'],
    [0.82, -0.22, 3.5, 'NARITA'],
    [0.48, -0.78, 3.5, 'TSUKUBA'],
    [-0.18, -0.78, 3.5, 'UTSUNOMIYA']
  ];

  return relCoords.map(([nx, ny, radius, label]) => ({
    x: Math.max(6, Math.min(width - 7, Math.round(cx + nx * rx))),
    y: Math.max(6, Math.min(height - 7, Math.round(cy + ny * ry))),
    radius,
    strength: 7.5,
    label
  }));
}

/**
 * Generates 4 canonical Steiner square oat-flake nodes around the colony center.
 */
export function getSteinerQuadNutrients(width: number, height: number): NutrientNode[] {
  const cx = width * 0.5;
  const cy = height * 0.5;
  const dx = width * 0.25;
  const dy = height * 0.25;
  return [
    { x: Math.round(cx - dx), y: Math.round(cy - dy), radius: 5, strength: 8.0, label: 'N1' },
    { x: Math.round(cx + dx), y: Math.round(cy - dy), radius: 5, strength: 8.0, label: 'N2' },
    { x: Math.round(cx + dx), y: Math.round(cy + dy), radius: 5, strength: 8.0, label: 'N3' },
    { x: Math.round(cx - dx), y: Math.round(cy + dy), radius: 5, strength: 8.0, label: 'N4' }
  ];
}

/**
 * Creates and initializes a Physarum simulation environment.
 */
export function createPhysarumWorld(
  width: number,
  height: number,
  agentCount: number,
  seedMode: 'ring' | 'center' | 'random' | 'clusters' = 'ring',
  speciesCount = 1
): PhysarumState {
  const w = Math.max(16, width);
  const h = Math.max(16, height);
  const count = Math.max(1, agentCount);
  const numSpecies = Math.max(1, Math.min(3, speciesCount));

  const ax = new Float32Array(count);
  const ay = new Float32Array(count);
  const angle = new Float32Array(count);
  const species = new Uint8Array(count);
  const trail = new Float32Array(w * h);
  const nextTrail = new Float32Array(w * h);

  const speciesTrails: Float32Array[] = [
    trail,
    new Float32Array(w * h),
    new Float32Array(w * h)
  ];
  const nextSpeciesTrails: Float32Array[] = [
    nextTrail,
    new Float32Array(w * h),
    new Float32Array(w * h)
  ];

  const centerX = w / 2;
  const centerY = h / 2;

  for (let i = 0; i < count; i++) {
    const sp = i % numSpecies;
    species[i] = sp;

    if (seedMode === 'center') {
      const r = Math.random() * (Math.min(w, h) * 0.08);
      const theta = Math.random() * Math.PI * 2;
      ax[i] = centerX + r * Math.cos(theta);
      ay[i] = centerY + r * Math.sin(theta);
      angle[i] = theta;
    } else if (seedMode === 'random') {
      ax[i] = Math.random() * w;
      ay[i] = Math.random() * h;
      angle[i] = Math.random() * Math.PI * 2;
    } else if (seedMode === 'clusters') {
      const clusterCount = numSpecies > 1 ? numSpecies : 5;
      const cIdx = i % clusterCount;
      const cTheta = (cIdx / clusterCount) * Math.PI * 2;
      const cDist = Math.min(w, h) * 0.26;
      const cx = centerX + Math.cos(cTheta) * cDist;
      const cy = centerY + Math.sin(cTheta) * cDist;
      const r = Math.random() * (Math.min(w, h) * 0.09);
      const theta = Math.random() * Math.PI * 2;
      ax[i] = Math.max(1, Math.min(w - 2, cx + r * Math.cos(theta)));
      ay[i] = Math.max(1, Math.min(h - 2, cy + r * Math.sin(theta)));
      angle[i] = cTheta + Math.PI + (Math.random() - 0.5) * 0.6;
    } else {
      // Default 'ring': agents arranged along an annular boundary facing inward
      const radius = Math.min(w, h) * 0.35;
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
    speciesCount: numSpecies,
    ax,
    ay,
    angle,
    species,
    trail,
    nextTrail,
    speciesTrails,
    nextSpeciesTrails,
    nutrients: []
  };
}

/**
 * Injects persistent chemo-attractant pheromone from active nutrient nodes (oat flakes).
 */
export function injectNutrientNodes(state: PhysarumState): void {
  const { width, height, speciesCount, speciesTrails, nutrients } = state;
  if (!nutrients || nutrients.length === 0) return;

  for (let n = 0; n < nutrients.length; n++) {
    const node = nutrients[n];
    const r = Math.max(1, Math.round(node.radius));
    const r2 = r * r;
    const cx = Math.round(node.x);
    const cy = Math.round(node.y);
    const strength = node.strength;

    for (let dy = -r; dy <= r; dy++) {
      const gy = cy + dy;
      if (gy < 0 || gy >= height) continue;
      const rowOffset = gy * width;
      for (let dx = -r; dx <= r; dx++) {
        const d2 = dx * dx + dy * dy;
        if (d2 > r2) continue;
        const gx = cx + dx;
        if (gx < 0 || gx >= width) continue;
        const falloff = 1.0 - Math.sqrt(d2) / (r + 1);
        const val = strength * falloff;
        const idx = rowOffset + gx;
        for (let s = 0; s < speciesCount; s++) {
          const map = speciesTrails[s];
          if (val > map[idx]) {
            map[idx] = val;
          }
        }
      }
    }
  }
}

/**
 * Samples trail pheromone intensity at an offset relative to agent heading.
 * Supports single-species and multi-species mutual repulsion sensing.
 * Returns -10 if the sample location falls out of world bounds (repelling boundaries).
 */
function sampleSensor(
  state: PhysarumState,
  speciesIdx: number,
  x: number,
  y: number,
  agentAngle: number,
  sensorDist: number,
  sensorOffsetAngle: number,
  repulsionWeight: number
): number {
  const { width, height, speciesCount, speciesTrails } = state;
  const theta = agentAngle + sensorOffsetAngle;
  const sx = Math.floor(x + Math.cos(theta) * sensorDist);
  const sy = Math.floor(y + Math.sin(theta) * sensorDist);

  if (sx < 0 || sx >= width || sy < 0 || sy >= height) {
    return -10.0;
  }

  const idx = sy * width + sx;
  if (speciesCount <= 1) {
    return speciesTrails[0][idx];
  }

  let own = speciesTrails[speciesIdx][idx];
  let foreign = 0;
  for (let s = 0; s < speciesCount; s++) {
    if (s !== speciesIdx) {
      foreign += speciesTrails[s][idx];
    }
  }
  return own - foreign * repulsionWeight;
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
  rngState?: { seed: number },
  repulsionWeight = 0.85
): void {
  const { width, height, agentCount, speciesCount, ax, ay, angle, species, speciesTrails } = state;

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
    const sp = speciesCount > 1 ? species[i] : 0;

    // Sample 3 forward-facing receptors (Forward, Left, Right)
    const weightFwd = sampleSensor(state, sp, curX, curY, curAngle, sensorDist, 0, repulsionWeight);
    const weightLeft = sampleSensor(state, sp, curX, curY, curAngle, sensorDist, -sensorAngleRad, repulsionWeight);
    const weightRight = sampleSensor(state, sp, curX, curY, curAngle, sensorDist, sensorAngleRad, repulsionWeight);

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

    // Deposit chemo-attractant pheromone onto species trail buffer
    const cx = Math.floor(nextX);
    const cy = Math.floor(nextY);
    const idx = cy * width + cx;
    const targetTrail = speciesTrails[sp];
    targetTrail[idx] = Math.min(targetTrail[idx] + depositAmount, 5.0);
  }
}

/**
 * Applies 3x3 spatial box convolution and exponential decay to a single trail buffer.
 */
function diffuseSingleBuffer(
  trail: Float32Array,
  nextTrail: Float32Array,
  width: number,
  height: number,
  oneMinusDw: number,
  dw: number,
  df: number
): void {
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

  // Preserve 1px edge rows and columns with pure decay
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
 * Applies 3x3 spatial box convolution and exponential decay to all active species trail maps.
 */
export function diffuseAndDecayTrail(
  state: PhysarumState,
  diffuseWeight: number,
  decayFactor: number
): void {
  const { width, height, speciesCount, speciesTrails, nextSpeciesTrails } = state;
  const dw = Math.max(0, Math.min(1, diffuseWeight));
  const df = Math.max(0, Math.min(1, decayFactor));
  const oneMinusDw = 1.0 - dw;

  for (let s = 0; s < speciesCount; s++) {
    diffuseSingleBuffer(speciesTrails[s], nextSpeciesTrails[s], width, height, oneMinusDw, dw, df);
  }
}

/**
 * Maps continuous trail values (and multi-species channels) to high-contrast bioluminescent RGBA pixels.
 */
export function renderPhysarumToRgba(
  state: PhysarumState,
  rgbaOut: Uint8ClampedArray,
  maxTrailVal = 2.0,
  palette: PhysarumPalette = 'lime'
): void {
  const { width, height, speciesCount, speciesTrails } = state;
  const len = width * height;
  const invMax = 1.0 / Math.max(0.1, maxTrailVal);

  if (speciesCount > 1) {
    const t0 = speciesTrails[0];
    const t1 = speciesTrails[1];
    const t2 = speciesTrails[2];

    for (let i = 0; i < len; i++) {
      const i0 = Math.min(1.0, t0[i] * invMax);
      const i1 = Math.min(1.0, t1[i] * invMax);
      const i2 = speciesCount > 2 ? Math.min(1.0, t2[i] * invMax) : 0;
      const pIdx = i * 4;

      if (i0 <= 0.02 && i1 <= 0.02 && i2 <= 0.02) {
        rgbaOut[pIdx] = 5;
        rgbaOut[pIdx + 1] = 6;
        rgbaOut[pIdx + 2] = 8;
        rgbaOut[pIdx + 3] = 255;
      } else {
        // Species 0: Bioluminescent Lime (#a3e635)
        // Species 1: Electric Cyan (#00f0ff)
        // Species 2: Neon Magenta (#ff2a85)
        const r = Math.min(255, Math.floor(i0 * 163 + i1 * 0 + i2 * 255));
        const g = Math.min(255, Math.floor(i0 * 230 + i1 * 240 + i2 * 42));
        const b = Math.min(255, Math.floor(i0 * 53 + i1 * 255 + i2 * 133));
        rgbaOut[pIdx] = r;
        rgbaOut[pIdx + 1] = g;
        rgbaOut[pIdx + 2] = b;
        rgbaOut[pIdx + 3] = 255;
      }
    }
    return;
  }

  const trail = speciesTrails[0];
  for (let i = 0; i < len; i++) {
    const val = trail[i];
    const pIdx = i * 4;

    if (val <= 0.05) {
      rgbaOut[pIdx] = 5;
      rgbaOut[pIdx + 1] = 6;
      rgbaOut[pIdx + 2] = 8;
      rgbaOut[pIdx + 3] = 255;
      continue;
    }

    const intensity = Math.min(1.0, val * invMax);

    if (palette === 'cyan') {
      // Electric Abyssal Cyan -> White core
      const boost = intensity * intensity;
      rgbaOut[pIdx] = Math.floor(boost * 180);
      rgbaOut[pIdx + 1] = Math.floor(intensity * 240);
      rgbaOut[pIdx + 2] = Math.floor(Math.min(1.0, intensity * 1.15) * 255);
    } else if (palette === 'thermal') {
      // Thermal Gold / Magma heatmap
      rgbaOut[pIdx] = Math.floor(Math.min(1.0, intensity * 1.3) * 255);
      rgbaOut[pIdx + 1] = Math.floor(intensity * intensity * 215);
      rgbaOut[pIdx + 2] = Math.floor(intensity * intensity * intensity * 90);
    } else if (palette === 'neon') {
      // Ultraviolet Magenta -> Cyber Gold
      rgbaOut[pIdx] = Math.floor(Math.min(1.0, intensity * 1.2) * 255);
      rgbaOut[pIdx + 1] = Math.floor(intensity * intensity * 190);
      rgbaOut[pIdx + 2] = Math.floor(intensity * 220);
    } else {
      // Default 'lime': High-contrast neon lime/gold (#a3e635)
      rgbaOut[pIdx] = Math.floor(intensity * 163);
      rgbaOut[pIdx + 1] = Math.floor(intensity * 230);
      rgbaOut[pIdx + 2] = Math.floor(intensity * 53);
    }
    rgbaOut[pIdx + 3] = 255;
  }
}

