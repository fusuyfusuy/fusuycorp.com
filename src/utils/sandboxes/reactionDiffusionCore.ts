/**
 * Reaction-Diffusion (Gray-Scott PDE) Pure Functional Core.
 * - 9-point isotropic/anisotropic discrete Laplacian kernel (0.05 corners, 0.20 orthogonal, -1.00 center)
 * - Optional spatial Pearson (F, k) 2D phase-space gradient mapping
 * - Precomputed 256-entry Uint32Array ABGR color palette LUTs
 * - Zero-allocation buffer update with toroidal boundary conditions
 */

export interface PearsonRegime {
  readonly f: number;
  readonly k: number;
}

export type PearsonRegimeName =
  | 'spots'
  | 'stripes'
  | 'coral'
  | 'mitosis'
  | 'fingerprint'
  | 'solitons'
  | 'worms'
  | 'chaos';

export const PEARSON_REGIMES: Record<PearsonRegimeName, PearsonRegime> = {
  spots: { f: 0.0350, k: 0.0650 },
  stripes: { f: 0.0420, k: 0.0600 },
  coral: { f: 0.0545, k: 0.0620 },
  mitosis: { f: 0.0367, k: 0.0649 },
  fingerprint: { f: 0.0370, k: 0.0600 },
  solitons: { f: 0.0300, k: 0.0620 },
  worms: { f: 0.0580, k: 0.0630 },
  chaos: { f: 0.0260, k: 0.0510 },
};

export interface GrayScottStepOptions {
  /** Directional diffusion bias in [-0.15, 0.15]; 0 = isotropic 9-point Laplacian */
  readonly anisotropy?: number;
  /** Map (F, k) spatially across (y, x) to render Pearson's 2D phase diagram */
  readonly spatialPhaseMap?: boolean;
  readonly fMin?: number;
  readonly fMax?: number;
  readonly kMin?: number;
  readonly kMax?: number;
}

export type PaletteName = 'acid' | 'cyber' | 'thermal' | 'emerald' | 'monochrome';

export const PALETTE_NAMES: readonly PaletteName[] = [
  'acid',
  'cyber',
  'thermal',
  'emerald',
  'monochrome',
];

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
  options?: GrayScottStepOptions,
): void {
  if (!Number.isFinite(cols) || !Number.isFinite(rows)) return;
  cols = Math.floor(cols);
  rows = Math.floor(rows);
  const total = cols * rows;
  if (
    cols <= 0 ||
    rows <= 0 ||
    u.length < total ||
    v.length < total ||
    nextU.length < total ||
    nextV.length < total
  ) {
    return;
  }

  const safeDu = Number.isFinite(du) ? du : 0;
  const safeDv = Number.isFinite(dv) ? dv : 0;
  const safeF = Number.isFinite(f) ? f : 0.0545;
  const safeK = Number.isFinite(k) ? k : 0.062;
  const safeDt = Number.isFinite(dt) ? Math.max(0, dt) : 1.0;

  const rawAniso = options && typeof options.anisotropy === 'number' ? options.anisotropy : 0;
  const aniso = Number.isFinite(rawAniso) ? Math.max(-0.2, Math.min(0.2, rawAniso)) : 0;
  const wx = 0.20 + aniso;
  const wy = 0.20 - aniso;
  const usePhaseMap = Boolean(options && options.spatialPhaseMap === true);
  const fMin =
    options && typeof options.fMin === 'number' && Number.isFinite(options.fMin)
      ? options.fMin
      : 0.018;
  const fMax =
    options && typeof options.fMax === 'number' && Number.isFinite(options.fMax)
      ? options.fMax
      : 0.082;
  const kMin =
    options && typeof options.kMin === 'number' && Number.isFinite(options.kMin)
      ? options.kMin
      : 0.045;
  const kMax =
    options && typeof options.kMax === 'number' && Number.isFinite(options.kMax)
      ? options.kMax
      : 0.068;
  const invRows = rows > 1 ? 1 / (rows - 1) : 0;
  const invCols = cols > 1 ? 1 / (cols - 1) : 0;

  for (let y = 0; y < rows; y++) {
    const ym = y === 0 ? rows - 1 : y - 1;
    const yp = y === rows - 1 ? 0 : y + 1;
    const rowOffset = y * cols;
    const ymOffset = ym * cols;
    const ypOffset = yp * cols;
    const localF = usePhaseMap ? fMax - y * invRows * (fMax - fMin) : safeF;

    for (let x = 0; x < cols; x++) {
      const xm = x === 0 ? cols - 1 : x - 1;
      const xp = x === cols - 1 ? 0 : x + 1;
      const localK = usePhaseMap ? kMin + x * invCols * (kMax - kMin) : safeK;

      const idx = rowOffset + x;
      const uVal = Number.isFinite(u[idx]) ? u[idx] : 1.0;
      const vVal = Number.isFinite(v[idx]) ? v[idx] : 0.0;

      // 9-point discrete Laplacian (0.20 orthogonal ± anisotropy, 0.05 diagonal, -1.00 center)
      const lapU =
        wx * (u[rowOffset + xm] + u[rowOffset + xp]) +
        wy * (u[ymOffset + x] + u[ypOffset + x]) +
        0.05 * (u[ymOffset + xm] + u[ymOffset + xp] + u[ypOffset + xm] + u[ypOffset + xp]) -
        1.00 * uVal;

      const lapV =
        wx * (v[rowOffset + xm] + v[rowOffset + xp]) +
        wy * (v[ymOffset + x] + v[ypOffset + x]) +
        0.05 * (v[ymOffset + xm] + v[ymOffset + xp] + v[ypOffset + xm] + v[ypOffset + xp]) -
        1.00 * vVal;

      const uvv = uVal * vVal * vVal;
      const dU = safeDu * lapU - uvv + localF * (1.0 - uVal);
      const dV = safeDv * lapV + uvv - (localF + localK) * vVal;

      const nu = uVal + dU * safeDt;
      const nv = vVal + dV * safeDt;

      nextU[idx] = !Number.isFinite(nu) ? 1.0 : nu < 0 ? 0 : nu > 1 ? 1 : nu;
      nextV[idx] = !Number.isFinite(nv) ? 0.0 : nv < 0 ? 0 : nv > 1 ? 1 : nv;
    }
  }
}

/**
 * Seed (or erase) a patch of chemical reactant V into the grid.
 * Uses an inscribed Chebyshev square inside the radius disc so corner curvature
 * nucleates symmetry-breaking mitosis and coral instability across all Pearson regimes.
 */
export function seedChemicalReactant(
  u: Float32Array,
  v: Float32Array,
  cols: number,
  rows: number,
  cx: number,
  cy: number,
  radius: number,
  erase = false,
): void {
  if (!Number.isFinite(cols) || !Number.isFinite(rows)) return;
  cols = Math.floor(cols);
  rows = Math.floor(rows);
  const total = cols * rows;
  if (
    cols <= 0 ||
    rows <= 0 ||
    u.length < total ||
    v.length < total ||
    !Number.isFinite(cx) ||
    !Number.isFinite(cy) ||
    !Number.isFinite(radius) ||
    radius <= 0
  ) {
    return;
  }
  const r2 = radius * radius;
  const innerR = Math.max(2, Math.round(radius * 0.7));
  const minX = Math.max(0, Math.floor(cx - radius));
  const maxX = Math.min(cols - 1, Math.ceil(cx + radius));
  const minY = Math.max(0, Math.floor(cy - radius));
  const maxY = Math.min(rows - 1, Math.ceil(cy + radius));

  for (let y = minY; y <= maxY; y++) {
    const dy = y - cy;
    const rowOffset = y * cols;
    for (let x = minX; x <= maxX; x++) {
      const dx = x - cx;
      if (erase) {
        if (dx * dx + dy * dy <= r2) {
          const idx = rowOffset + x;
          v[idx] = 0.0;
          u[idx] = 1.0;
        }
      } else if (Math.abs(dx) <= innerR && Math.abs(dy) <= innerR && dx * dx + dy * dy <= r2) {
        const idx = rowOffset + x;
        v[idx] = 0.95;
        u[idx] = 0.5;
      }
    }
  }
}

/**
 * Builds a 256-entry ABGR (little-endian 0xAABBGGRR) lookup table indexed by
 * `Math.floor(clamp(u - v, 0, 1) * 255)`.
 */
export function buildPaletteLut(palette: PaletteName): Uint32Array {
  const lut = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    const diff = i / 255; // 1.0 = pure background U, 0.0 = high reactant V
    const act = 1.0 - diff;
    let r = 0;
    let g = 0;
    let b = 0;

    switch (palette) {
      case 'acid': {
        // High-contrast brutalist acid magenta & obsidian (5a0cbaf signature)
        r = Math.floor(act * 255);
        g = Math.floor(act * 42);
        b = Math.floor(act * 133);
        break;
      }
      case 'cyber': {
        // Deep navy -> electric cyan -> neon magenta
        r = Math.floor(act * 255);
        g = Math.floor(diff * 220 + act * 30);
        b = Math.floor((1.0 - diff * 0.5) * 255);
        break;
      }
      case 'thermal': {
        // Multiscale Chromatic Turing Spectrum (Plus Mode heat map)
        r = Math.floor(act * 255);
        g = Math.floor(Math.sin(diff * Math.PI) * 230 + act * 65);
        b = Math.floor(diff * 255);
        break;
      }
      case 'emerald': {
        // Bioluminescent abyssal teal -> emerald -> lime
        r = Math.floor(Math.pow(act, 2.0) * 140);
        g = Math.floor(act * 245 + diff * 12);
        b = Math.floor(Math.sin(act * Math.PI) * 190 + diff * 22);
        break;
      }
      case 'monochrome': {
        // Laboratory electron-microscope high-contrast grayscale
        const c = Math.floor(act * 255);
        r = c;
        g = c;
        b = c;
        break;
      }
    }

    const rc = r < 0 ? 0 : r > 255 ? 255 : r;
    const gc = g < 0 ? 0 : g > 255 ? 255 : g;
    const bc = b < 0 ? 0 : b > 255 ? 255 : b;
    lut[i] = 0xff000000 | (bc << 16) | (gc << 8) | rc;
  }
  return lut;
}
