/**
 * Reaction-Diffusion (Gray-Scott PDE) Pure Functional Core.
 * - 9-point isotropic discrete Laplacian kernel (0.05 corners, 0.20 orthogonal, -1.00 center)
 * - Zero-allocation buffer update
 * - Toroidal boundary conditions
 * - Pearson regime parameters
 */

export interface PearsonRegime {
  readonly f: number;
  readonly k: number;
}

export type PearsonRegimeName = 'mitosis' | 'coral' | 'fingerprint' | 'worms' | 'solitons';

export const PEARSON_REGIMES: Record<PearsonRegimeName, PearsonRegime> = {
  mitosis: { f: 0.0367, k: 0.0649 },
  coral: { f: 0.0545, k: 0.0620 },
  fingerprint: { f: 0.0300, k: 0.0630 },
  worms: { f: 0.0780, k: 0.0610 },
  solitons: { f: 0.0300, k: 0.0620 },
};

/**
 * Executes a single discrete Euler step for the Gray-Scott reaction-diffusion PDE.
 *
 * ∂u/∂t = D_u ∇²u - u v² + F (1 - u)
 * ∂v/∂t = D_v ∇²v + u v² - (F + k) v
 */
export function stepGrayScott(
  u: Float32Array,
  v: Float32Array,
  nextU: Float32Array,
  nextV: Float32Array,
  cols: number,
  rows: number,
  du: number,
  dv: number,
  f: number,
  k: number,
  dt: number,
): void {
  for (let y = 0; y < rows; y++) {
    const ym = y === 0 ? rows - 1 : y - 1;
    const yp = y === rows - 1 ? 0 : y + 1;
    const rowOffset = y * cols;
    const ymOffset = ym * cols;
    const ypOffset = yp * cols;

    for (let x = 0; x < cols; x++) {
      const xm = x === 0 ? cols - 1 : x - 1;
      const xp = x === cols - 1 ? 0 : x + 1;

      const idx = rowOffset + x;
      const uVal = u[idx];
      const vVal = v[idx];

      // 9-point isotropic Laplacian
      const lapU =
        0.20 * (u[rowOffset + xm] + u[rowOffset + xp] + u[ymOffset + x] + u[ypOffset + x]) +
        0.05 * (u[ymOffset + xm] + u[ymOffset + xp] + u[ypOffset + xm] + u[ypOffset + xp]) -
        1.00 * uVal;

      const lapV =
        0.20 * (v[rowOffset + xm] + v[rowOffset + xp] + v[ymOffset + x] + v[ypOffset + x]) +
        0.05 * (v[ymOffset + xm] + v[ymOffset + xp] + v[ypOffset + xm] + v[ypOffset + xp]) -
        1.00 * vVal;

      const uvv = uVal * vVal * vVal;
      const dU = du * lapU - uvv + f * (1.0 - uVal);
      const dV = dv * lapV + uvv - (f + k) * vVal;

      const nu = uVal + dU * dt;
      const nv = vVal + dV * dt;

      nextU[idx] = nu < 0 ? 0 : nu > 1 ? 1 : nu;
      nextV[idx] = nv < 0 ? 0 : nv > 1 ? 1 : nv;
    }
  }
}

/**
 * Seed a disc of chemical reactant V into the grid.
 */
export function seedChemicalReactant(
  u: Float32Array,
  v: Float32Array,
  cols: number,
  rows: number,
  cx: number,
  cy: number,
  radius: number,
): void {
  const r2 = radius * radius;
  const minX = Math.max(0, Math.floor(cx - radius));
  const maxX = Math.min(cols - 1, Math.ceil(cx + radius));
  const minY = Math.max(0, Math.floor(cy - radius));
  const maxY = Math.min(rows - 1, Math.ceil(cy + radius));

  for (let y = minY; y <= maxY; y++) {
    const dy = y - cy;
    const rowOffset = y * cols;
    for (let x = minX; x <= maxX; x++) {
      const dx = x - cx;
      if (dx * dx + dy * dy <= r2) {
        const idx = rowOffset + x;
        v[idx] = 0.95;
        u[idx] = 0.5;
      }
    }
  }
}
