/**
 * Iterated Function Systems (IFS) Barnsley Fern Pure Functional Core.
 * - Contractive 2D affine linear transformations: f_i(x, y) = [a b; c d][x; y] + [e; f]
 * - Monte Carlo Chaos Game stepper with stem-bend & affine coefficient mutation
 * - Presets: Barnsley Fern, Cyclosorus, Culcita, Fractal Tree, Maple Leaf,
 *   Sierpinski Triangle, Heighway Dragon Curve, Golden Spiral
 * - Color LUTs: Botanical Phosphor Palettes, Transformation Color Map, Thermal Density LUT
 */

export interface IfsAffineMap {
  readonly a: number;
  readonly b: number;
  readonly c: number;
  readonly d: number;
  readonly e: number;
  readonly f: number;
  readonly p: number;
}

export type IfsPresetName =
  | 'barnsley'
  | 'fern'
  | 'cyclosorus'
  | 'culcita'
  | 'tree'
  | 'maple'
  | 'sierpinski'
  | 'dragon'
  | 'spiral';

export type IfsColorMode = 'emerald' | 'gold' | 'cyber' | 'transform' | 'thermal';

export interface IfsViewportConfig {
  readonly scaleRatio: number;
  readonly centerX: number;
  readonly centerY: number;
}

const BARNSLEY_MAPS: readonly IfsAffineMap[] = [
  { a: 0.0, b: 0.0, c: 0.0, d: 0.16, e: 0.0, f: 0.0, p: 0.01 },
  { a: 0.85, b: 0.04, c: -0.04, d: 0.85, e: 0.0, f: 1.6, p: 0.85 },
  { a: 0.2, b: -0.26, c: 0.23, d: 0.22, e: 0.0, f: 1.6, p: 0.07 },
  { a: -0.15, b: 0.28, c: 0.26, d: 0.24, e: 0.0, f: 0.44, p: 0.07 },
];

export const IFS_PRESETS: Record<IfsPresetName, readonly IfsAffineMap[]> = {
  barnsley: BARNSLEY_MAPS,
  fern: BARNSLEY_MAPS,
  cyclosorus: [
    { a: 0.0, b: 0.0, c: 0.0, d: 0.25, e: 0.0, f: -0.4, p: 0.02 },
    { a: 0.95, b: 0.005, c: -0.005, d: 0.93, e: -0.002, f: 0.5, p: 0.84 },
    { a: 0.035, b: -0.2, c: 0.16, d: 0.04, e: -0.09, f: 0.02, p: 0.07 },
    { a: -0.04, b: 0.2, c: 0.16, d: 0.04, e: 0.083, f: 0.12, p: 0.07 },
  ],
  culcita: [
    { a: 0.0, b: 0.0, c: 0.0, d: 0.25, e: 0.0, f: -0.14, p: 0.02 },
    { a: 0.85, b: 0.02, c: -0.02, d: 0.83, e: 0.0, f: 1.0, p: 0.84 },
    { a: 0.09, b: -0.28, c: 0.3, d: 0.11, e: 0.0, f: 0.6, p: 0.07 },
    { a: -0.09, b: 0.28, c: 0.3, d: 0.09, e: 0.0, f: 0.7, p: 0.07 },
  ],
  tree: [
    { a: 0.05, b: 0.0, c: 0.0, d: 0.6, e: 0.0, f: 0.0, p: 0.1 },
    { a: 0.05, b: 0.0, c: 0.0, d: -0.5, e: 0.0, f: 1.0, p: 0.1 },
    { a: 0.46, b: -0.32, c: 0.39, d: 0.38, e: 0.0, f: 0.6, p: 0.4 },
    { a: 0.47, b: -0.14, c: 0.17, d: 0.42, e: 0.0, f: 1.1, p: 0.4 },
  ],
  maple: [
    { a: 0.14, b: 0.01, c: 0.0, d: 0.51, e: -0.08, f: -1.31, p: 0.1 },
    { a: 0.43, b: 0.52, c: -0.45, d: 0.5, e: 1.49, f: -0.75, p: 0.35 },
    { a: 0.45, b: -0.49, c: 0.47, d: 0.47, e: -1.62, f: -0.74, p: 0.35 },
    { a: 0.49, b: 0.0, c: 0.0, d: 0.51, e: 0.02, f: 1.62, p: 0.2 },
  ],
  sierpinski: [
    { a: 0.5, b: 0.0, c: 0.0, d: 0.5, e: -2.2, f: 0.4, p: 0.3333 },
    { a: 0.5, b: 0.0, c: 0.0, d: 0.5, e: 2.2, f: 0.4, p: 0.3333 },
    { a: 0.5, b: 0.0, c: 0.0, d: 0.5, e: 0.0, f: 4.4, p: 0.3334 },
    { a: 0.5, b: 0.0, c: 0.0, d: 0.5, e: 0.0, f: 0.4, p: 0.0 },
  ],
  dragon: [
    { a: 0.5, b: -0.5, c: 0.5, d: 0.5, e: 0.0, f: 0.0, p: 0.5 },
    { a: -0.5, b: -0.5, c: 0.5, d: -0.5, e: 1.0, f: 0.0, p: 0.5 },
    { a: 0.5, b: -0.5, c: 0.5, d: 0.5, e: 0.0, f: 0.0, p: 0.0 },
    { a: -0.5, b: -0.5, c: 0.5, d: -0.5, e: 1.0, f: 0.0, p: 0.0 },
  ],
  spiral: [
    { a: 0.787879, b: -0.424242, c: 0.242424, d: 0.859848, e: 1.758647, f: 1.408065, p: 0.895652 },
    { a: -0.121212, b: 0.257576, c: 0.151515, d: 0.05303, e: -6.721654, f: 1.377236, p: 0.052174 },
    { a: 0.181818, b: -0.136364, c: 0.090909, d: 0.181818, e: 6.086107, f: 1.568035, p: 0.052174 },
    { a: 0.0, b: 0.0, c: 0.0, d: 0.16, e: 0.0, f: 0.0, p: 0.0 },
  ],
};

export const IFS_VIEWPORTS: Record<IfsPresetName, IfsViewportConfig> = {
  barnsley: { scaleRatio: 0.088, centerX: 0.0, centerY: 5.0 },
  fern: { scaleRatio: 0.088, centerX: 0.0, centerY: 5.0 },
  cyclosorus: { scaleRatio: 0.115, centerX: 0.0, centerY: 3.2 },
  culcita: { scaleRatio: 0.135, centerX: 0.0, centerY: 2.7 },
  tree: { scaleRatio: 0.36, centerX: 0.0, centerY: 1.0 },
  maple: { scaleRatio: 0.13, centerX: 0.0, centerY: 0.2 },
  sierpinski: { scaleRatio: 0.1, centerX: 0.0, centerY: 4.5 },
  dragon: { scaleRatio: 0.52, centerX: 0.25, centerY: 0.2 },
  spiral: { scaleRatio: 0.055, centerX: 0.0, centerY: 5.4 },
};

/**
 * Distinct per-transformation RGB colors [R, G, B] for the 4 affine maps (f1..f4).
 */
export const TRANSFORM_COLOR_MAP: readonly [number, number, number][] = [
  [255, 230, 0],   // f1 (Stem / Primary base): Brutal Yellow
  [163, 230, 53],  // f2 (Successive Fronds / Main body): Botanical Emerald
  [0, 240, 255],   // f3 (Left Leaflet / Branch A): Cyber Cyan
  [255, 42, 133],  // f4 (Right Leaflet / Branch B): Neon Magenta
];

/**
 * Deep copies the 4 affine transformation rows for live coefficient editing.
 */
export function clonePresetMaps(preset: IfsPresetName): IfsAffineMap[] {
  const source = Object.prototype.hasOwnProperty.call(IFS_PRESETS, preset)
    ? IFS_PRESETS[preset]
    : IFS_PRESETS.barnsley;
  return source.map((m) => ({ ...m }));
}

/**
 * Samples a Thermal Density LUT (Black -> Indigo -> Crimson -> Amber -> White) for normalized hit density [0, 1].
 */
export function sampleThermalLut(t01: number): [number, number, number] {
  const t = Number.isFinite(t01) ? Math.max(0, Math.min(1, t01)) : 0;
  if (t < 0.25) {
    const u = t / 0.25;
    return [(u * 110) | 0, (u * 12) | 0, (30 + u * 150) | 0];
  }
  if (t < 0.55) {
    const u = (t - 0.25) / 0.3;
    return [(110 + u * 135) | 0, (12 + u * 48) | 0, (180 - u * 130) | 0];
  }
  if (t < 0.85) {
    const u = (t - 0.55) / 0.3;
    return [245 + ((u * 10) | 0), (60 + u * 170) | 0, (50 - u * 30) | 0];
  }
  const u = (t - 0.85) / 0.15;
  return [255, (230 + u * 25) | 0, (20 + u * 235) | 0];
}

/**
 * Executes a single step of the Monte Carlo Chaos Game for a preset name or custom affine map table.
 */
export function stepIfsChaosGame(
  presetOrMaps: IfsPresetName | readonly IfsAffineMap[],
  x: number,
  y: number,
  rand01: number,
  stemBend = 0,
): { x: number; y: number; mapIndex: number } {
  const maps =
    typeof presetOrMaps === 'string'
      ? Object.prototype.hasOwnProperty.call(IFS_PRESETS, presetOrMaps)
        ? IFS_PRESETS[presetOrMaps]
        : IFS_PRESETS.barnsley
      : Array.isArray(presetOrMaps)
        ? presetOrMaps
        : [];

  if (maps.length === 0) {
    return { x: Number.isFinite(x) ? x : 0, y: Number.isFinite(y) ? y : 0, mapIndex: 0 };
  }

  let totalP = 0;
  for (let i = 0; i < maps.length; i++) {
    const p = maps[i].p;
    if (Number.isFinite(p) && p > 0) totalP += p;
  }

  const r = Number.isFinite(rand01) ? Math.max(0, Math.min(0.9999999, rand01)) : 0;
  let mapIndex = 0;

  if (totalP > 0) {
    const target = r * totalP;
    let accum = 0;
    for (let i = 0; i < maps.length; i++) {
      const p = maps[i].p;
      if (Number.isFinite(p) && p > 0) accum += p;
      if (target <= accum || i === maps.length - 1) {
        mapIndex = i;
        break;
      }
    }
  } else {
    mapIndex = Math.min(maps.length - 1, Math.floor(r * maps.length));
  }

  const m = maps[mapIndex] || maps[0];
  const safeX = Number.isFinite(x) ? x : 0;
  const safeY = Number.isFinite(y) ? y : 0;
  const safeBend = Number.isFinite(stemBend) ? stemBend : 0;
  const nextX = m.a * safeX + (m.b + safeBend) * safeY + m.e;
  const nextY = m.c * safeX + m.d * safeY + m.f;

  if (!Number.isFinite(nextX) || !Number.isFinite(nextY) || Math.abs(nextX) > 1e6 || Math.abs(nextY) > 1e6) {
    return { x: 0, y: 0, mapIndex };
  }

  return { x: nextX, y: nextY, mapIndex };
}
