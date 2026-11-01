/**
 * Iterated Function Systems (IFS) Barnsley Fern Pure Functional Core.
 * - Contractive affine linear maps
 * - Monte Carlo Chaos Game stepper
 * - Presets: Fern, Cyclosorus, Culcita, Maple Leaf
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

export type IfsPresetName = 'fern' | 'cyclosorus' | 'culcita' | 'maple';

export const IFS_PRESETS: Record<IfsPresetName, readonly IfsAffineMap[]> = {
  fern: [
    { a: 0.0, b: 0.0, c: 0.0, d: 0.16, e: 0.0, f: 0.0, p: 0.01 },
    { a: 0.85, b: 0.04, c: -0.04, d: 0.85, e: 0.0, f: 1.6, p: 0.85 },
    { a: 0.20, b: -0.26, c: 0.23, d: 0.22, e: 0.0, f: 1.6, p: 0.07 },
    { a: -0.15, b: 0.28, c: 0.26, d: 0.24, e: 0.0, f: 0.44, p: 0.07 },
  ],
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
  maple: [
    { a: 0.14, b: 0.01, c: 0.0, d: 0.51, e: -0.08, f: -1.31, p: 0.10 },
    { a: 0.43, b: 0.52, c: -0.45, d: 0.50, e: 1.49, f: -0.75, p: 0.35 },
    { a: 0.45, b: -0.49, c: 0.47, d: 0.47, e: -1.62, f: -0.74, p: 0.35 },
    { a: 0.49, b: 0.00, c: 0.00, d: 0.51, e: 0.02, f: 1.62, p: 0.20 },
  ],
};

/**
 * Executes a single step of the Monte Carlo Chaos Game for the given IFS preset.
 */
export function stepIfsChaosGame(
  preset: IfsPresetName,
  x: number,
  y: number,
  rand01: number,
): { x: number; y: number; mapIndex: number } {
  const maps = IFS_PRESETS[preset] || IFS_PRESETS.fern;
  let accum = 0;
  let mapIndex = 0;

  for (let i = 0; i < maps.length; i++) {
    accum += maps[i].p;
    if (rand01 <= accum || i === maps.length - 1) {
      mapIndex = i;
      break;
    }
  }

  const m = maps[mapIndex];
  const nextX = m.a * x + m.b * y + m.e;
  const nextY = m.c * x + m.d * y + m.f;

  return { x: nextX, y: nextY, mapIndex };
}
