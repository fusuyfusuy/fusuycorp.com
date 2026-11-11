/**
 * Pure Functional Core for the Chladni Resonant Plates 2D Acoustic Sandbox.
 * - Evaluates analytical 2D plate eigenmode functions and spatial gradients across
 *   Square, Circular (Bessel), Stadium (Bunimovich), and Triangular plate geometries
 * - Steps sand grain particles along nodal gradients with stochastic acoustic agitation
 *   and interactive pointer scattering
 * - Computes harmonic plate resonant frequencies for WebAudio synthesis
 *
 * Zero DOM dependencies; 100% pure TypeScript operating on typed buffers.
 */

export type PlateGeometry = 'square' | 'circular' | 'stadium' | 'triangle';

export interface ChladniEigenmodeResult {
  z: number;
  gx: number;
  gy: number;
}

export interface ChladniPreset {
  id: string;
  name: string;
  n: number;
  m: number;
  a: number;
  b: number;
  geometry?: PlateGeometry;
  desc: string;
}

export const CHLADNI_PRESETS: readonly ChladniPreset[] = [
  { id: 'rose', name: '01. 🌸 N=3, M=5 (Rose)', n: 3, m: 5, a: 1.0, b: -1.0, geometry: 'square', desc: 'Petal rosette pattern' },
  { id: 'cross', name: '02. ⚔️ N=2, M=6 (Cross)', n: 2, m: 6, a: 1.0, b: 1.0, geometry: 'square', desc: 'Cruciform nodal symmetry' },
  { id: 'lattice', name: '03. 🎴 N=4, M=4 (Lattice)', n: 4, m: 4, a: 1.0, b: 1.0, geometry: 'square', desc: 'Orthogonal matrix lattice' },
  { id: 'star', name: '04. 💎 N=1, M=7 (Star)', n: 1, m: 7, a: 1.0, b: -1.0, geometry: 'square', desc: 'Stellar crystalline mandala' },
  { id: 'clover', name: '05. 🍀 N=2, M=4 (Clover)', n: 2, m: 4, a: 1.0, b: -1.0, geometry: 'square', desc: 'Four-leaf quad symmetry' },
  { id: 'mandala', name: '06. ☸️ N=5, M=7 (Mandala)', n: 5, m: 7, a: 1.0, b: -1.0, geometry: 'circular', desc: 'High-order Bessel nodal rings' },
];

/**
 * Polynomial/asymptotic approximation of Bessel function J_n(x) for radial circular plates.
 */
export function besselJ(n: number, x: number): number {
  if (!Number.isFinite(n) || !Number.isFinite(x)) return 0;
  const order = Math.max(0, Math.min(12, Math.round(Math.abs(n))));
  const ax = Math.abs(x);
  if (ax < 1e-6) return order === 0 ? 1 : 0;

  let val: number;
  if (ax <= Math.max(18.0, order * 2.2)) {
    // Convergent alternating power series in double precision before cancellation onset
    let term = Math.pow(0.5 * ax, order);
    for (let k = 2; k <= order; k++) term /= k;
    let sum = term;
    const x2 = -0.25 * ax * ax;
    for (let k = 1; k <= 80; k++) {
      term *= x2 / (k * (order + k));
      sum += term;
      if (Math.abs(term) < 1e-13 * Math.max(1e-12, Math.abs(sum))) break;
    }
    val = sum;
  } else {
    // Hankel asymptotic expansion (Abramowitz & Stegun 9.2.5) for large arguments
    const mu = 4.0 * order * order;
    const z8 = 8.0 * ax;
    const a1 = (mu - 1.0) / z8;
    const a2 = (a1 * (mu - 9.0)) / (2.0 * z8);
    const a3 = (a2 * (mu - 25.0)) / (3.0 * z8);
    const a4 = (a3 * (mu - 49.0)) / (4.0 * z8);
    const p = 1.0 - a2 + a4;
    const q = a1 - a3;
    const chi = ax - (0.5 * order + 0.25) * Math.PI;
    val = Math.sqrt(2.0 / (Math.PI * ax)) * (p * Math.cos(chi) - q * Math.sin(chi));
  }

  const signed = x < 0 && order % 2 === 1 ? -val : val;
  return n < 0 && order % 2 === 1 ? -signed : signed;
}

/**
 * Evaluates the analytical 2D plate eigenfunction and spatial gradient on [0, 1]^2.
 * Supports 'square', 'circular' (Bessel drum/plate), 'stadium', and 'triangle' geometries.
 */
export function computeChladniEigenmode(
  x: number,
  y: number,
  n: number,
  m: number,
  a: number = 1.0,
  b: number = -1.0,
  geometry: PlateGeometry = 'square'
): ChladniEigenmodeResult {
  if (
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    !Number.isFinite(n) ||
    !Number.isFinite(m) ||
    !Number.isFinite(a) ||
    !Number.isFinite(b)
  ) {
    return { z: 0, gx: 0, gy: 0 };
  }
  x = Math.max(-10, Math.min(10, x));
  y = Math.max(-10, Math.min(10, y));
  n = Math.max(-64, Math.min(64, n));
  m = Math.max(-64, Math.min(64, m));
  a = Math.max(-100, Math.min(100, a));
  b = Math.max(-100, Math.min(100, b));
  // Prevent degenerate identically-zero cancellation when n == m and a == -b
  let effB = b;
  if (Math.abs(n - m) < 0.08 && Math.abs(a + b) < 0.15) {
    effB = Math.abs(a) || 1.0;
  }

  if (geometry === 'circular') {
    const dx = (x - 0.5) * 2;
    const dy = (y - 0.5) * 2;
    const r = Math.hypot(dx, dy);
    const theta = Math.atan2(dy, dx);
    const kRadial = Math.PI * (m + 0.5 * n);
    const h = 0.004;

    const evalCirc = (px: number, py: number): number => {
      const rx = (px - 0.5) * 2;
      const ry = (py - 0.5) * 2;
      const rad = Math.hypot(rx, ry);
      const ang = Math.atan2(ry, rx);
      return (
        a * besselJ(n, kRadial * rad) * Math.cos(n * ang) +
        effB * besselJ(m, Math.PI * (n + 0.5) * rad) * Math.sin(m * ang)
      );
    };

    const z =
      a * besselJ(n, kRadial * r) * Math.cos(n * theta) +
      effB * besselJ(m, Math.PI * (n + 0.5) * r) * Math.sin(m * theta);
    const gx = (evalCirc(x + h, y) - evalCirc(x - h, y)) / (2 * h);
    const gy = (evalCirc(x, y + h) - evalCirc(x, y - h)) / (2 * h);
    return { z, gx, gy };
  }

  if (geometry === 'stadium') {
    const h = 0.004;
    const evalStad = (px: number, py: number): number => {
      const u = (px - 0.5) * 2;
      const v = (py - 0.5) * 2;
      const r2 = u * u + v * v;
      const pin = Math.PI * n;
      const pim = Math.PI * m;
      return (
        a * Math.cos(pin * u * 0.85) * Math.cos(pim * v) +
        effB * Math.cos(pim * (u + 0.25 * v * v)) * Math.cos(pin * (v - 0.15 * r2))
      );
    };
    const z = evalStad(x, y);
    const gx = (evalStad(x + h, y) - evalStad(x - h, y)) / (2 * h);
    const gy = (evalStad(x, y + h) - evalStad(x, y - h)) / (2 * h);
    return { z, gx, gy };
  }

  if (geometry === 'triangle') {
    const h = 0.004;
    const evalTri = (px: number, py: number): number => {
      const u = px;
      const v = py;
      const w = 1 - 0.5 * u - 0.866 * v;
      const pin = Math.PI * n;
      const pim = Math.PI * m;
      return (
        a * Math.sin(pin * u) * Math.sin(pim * v) +
        effB * Math.sin(pim * (u + v) * 0.7) * Math.cos(pin * w)
      );
    };
    const z = evalTri(x, y);
    const gx = (evalTri(x + h, y) - evalTri(x - h, y)) / (2 * h);
    const gy = (evalTri(x, y + h) - evalTri(x, y - h)) / (2 * h);
    return { z, gx, gy };
  }

  // Default: Square plate eigenfunction on [0, 1]^2
  // When n == m and a == +effB, shift second term to cosine so nodal grid is rich inside [0,1]^2
  const pin = Math.PI * n;
  const pim = Math.PI * m;

  if (Math.abs(n - m) < 0.08) {
    const cosNx = Math.cos(pin * x);
    const sinNx = Math.sin(pin * x);
    const cosMy = Math.cos(pim * y);
    const sinMy = Math.sin(pim * y);
    const z = a * sinNx * sinMy + effB * cosNx * cosMy;
    const gx = a * pin * cosNx * sinMy - effB * pin * sinNx * cosMy;
    const gy = a * pim * sinNx * cosMy - effB * pim * cosNx * sinMy;
    return { z, gx, gy };
  }

  const sinNx = Math.sin(pin * x);
  const cosNx = Math.cos(pin * x);
  const sinMy = Math.sin(pim * y);
  const cosMy = Math.cos(pim * y);

  const sinMx = Math.sin(pim * x);
  const cosMx = Math.cos(pim * x);
  const sinNy = Math.sin(pin * y);
  const cosNy = Math.cos(pin * y);

  const z = a * sinNx * sinMy + effB * sinMx * sinNy;
  const gx = a * pin * cosNx * sinMy + effB * pim * cosMx * sinNy;
  const gy = a * pim * sinNx * cosMy + effB * pin * sinMx * cosNy;

  return { z, gx, gy };
}

/**
 * Checks whether normalized coordinate (x, y) in [0, 1]^2 lies inside the active plate geometry.
 */
export function isInsidePlateGeometry(
  x: number,
  y: number,
  geometry: PlateGeometry = 'square'
): boolean {
  if (geometry === 'circular') {
    const dx = x - 0.5;
    const dy = y - 0.5;
    return dx * dx + dy * dy <= 0.48 * 0.48;
  }
  if (geometry === 'stadium') {
    const dx = Math.max(0, Math.abs(x - 0.5) - 0.16);
    const dy = y - 0.5;
    return dx * dx + dy * dy <= 0.32 * 0.32;
  }
  if (geometry === 'triangle') {
    // Equilateral-like triangle with apex at (0.5, 0.06) and base at y = 0.94
    if (y < 0.06 || y > 0.94) return false;
    const halfSpan = ((y - 0.06) / 0.88) * 0.46;
    return Math.abs(x - 0.5) <= halfSpan;
  }
  return x >= 0.01 && x <= 0.99 && y >= 0.01 && y <= 0.99;
}

let rngState = 0x9e3779b9;
function nextRandSigned(): number {
  rngState ^= rngState << 13;
  rngState ^= rngState >>> 17;
  rngState ^= rngState << 5;
  return ((rngState >>> 0) / 4294967296) * 2 - 1;
}

/**
 * Steps sand grains along the analytical nodal gradient (-z * grad(z))
 * plus stochastic acoustic agitation proportional to |z|.
 * Returns the fraction of particles settled on nodal lines (|z| < 0.06).
 */
export function stepChladniParticles(
  px: Float32Array,
  py: Float32Array,
  vx: Float32Array,
  vy: Float32Array,
  count: number,
  n: number,
  m: number,
  a: number,
  b: number,
  driveAmp: number,
  damping: number,
  geometry: PlateGeometry = 'square',
  pointerX: number = -1,
  pointerY: number = -1,
  pointerActive: boolean = false
): number {
  const safeCount = Number.isFinite(count) ? Math.max(0, Math.trunc(count)) : 0;
  const nLimit = Math.min(safeCount, px.length, py.length, vx.length, vy.length);
  if (nLimit <= 0) return 0;

  const safeDrive = Number.isFinite(driveAmp) ? Math.max(0, Math.min(0.25, driveAmp)) : 0.012;
  const safeDamping = Number.isFinite(damping) ? Math.max(0, Math.min(0.999, damping)) : 0.85;

  let settled = 0;
  const forceCoeff = 0.0042 * Math.max(0.25, safeDrive / 0.012);

  for (let i = 0; i < nLimit; i++) {
    const rawX = px[i];
    const rawY = py[i];
    const x = Number.isFinite(rawX) ? Math.max(-2, Math.min(2, rawX)) : 0.5;
    const y = Number.isFinite(rawY) ? Math.max(-2, Math.min(2, rawY)) : 0.5;
    const { z, gx, gy } = computeChladniEigenmode(x, y, n, m, a, b, geometry);
    const absZ = Math.abs(z);

    if (absZ < 0.06) {
      settled++;
    }

    // Normalize gradient magnitude so shallow troughs still pull grains cleanly onto nodal curves
    const gradNorm = Math.hypot(gx, gy) + 0.35;
    const dirX = (-z * gx) / gradNorm;
    const dirY = (-z * gy) / gradNorm;

    // Stochastic acoustic agitation proportional to |z| (zero at nodal lines, strong at antinodes)
    const kick = safeDrive * (absZ * 0.65 + 0.015);
    const noiseX = nextRandSigned() * kick;
    const noiseY = nextRandSigned() * kick;

    let fx = forceCoeff * dirX + noiseX;
    let fy = forceCoeff * dirY + noiseY;

    // Interactive pointer bow/scatter force when clicking or dragging on the plate
    if (
      pointerActive &&
      Number.isFinite(pointerX) &&
      Number.isFinite(pointerY) &&
      pointerX >= 0 &&
      pointerX <= 2 &&
      pointerY >= 0 &&
      pointerY <= 2
    ) {
      const pdx = x - pointerX;
      const pdy = y - pointerY;
      const dist2 = pdx * pdx + pdy * pdy;
      if (dist2 < 0.025 && dist2 > 1e-7) {
        const dist = Math.sqrt(dist2);
        const repulse = ((0.158 - dist) / 0.158) * 0.012;
        fx += (pdx / dist) * repulse + nextRandSigned() * 0.004;
        fy += (pdy / dist) * repulse + nextRandSigned() * 0.004;
      }
    }

    const curVx = Number.isFinite(vx[i]) ? Math.max(-1, Math.min(1, vx[i])) : 0;
    const curVy = Number.isFinite(vy[i]) ? Math.max(-1, Math.min(1, vy[i])) : 0;
    vx[i] = (curVx + fx) * safeDamping;
    vy[i] = (curVy + fy) * safeDamping;

    let nx = x + vx[i];
    let ny = y + vy[i];

    // Enforce plate geometry boundary constraints
    if (geometry === 'circular') {
      const dx = nx - 0.5;
      const dy = ny - 0.5;
      const r = Math.hypot(dx, dy);
      const maxR = 0.475;
      if (r > maxR) {
        const invR = maxR / r;
        nx = 0.5 + dx * invR;
        ny = 0.5 + dy * invR;
        vx[i] *= -0.45;
        vy[i] *= -0.45;
      }
    } else if (geometry === 'stadium') {
      const cx = Math.max(0.34, Math.min(0.66, nx));
      const dx = nx - cx;
      const dy = ny - 0.5;
      const r = Math.hypot(dx, dy);
      const maxR = 0.315;
      if (r > maxR) {
        const invR = maxR / r;
        nx = cx + dx * invR;
        ny = 0.5 + dy * invR;
        vx[i] *= -0.45;
        vy[i] *= -0.45;
      }
    } else if (geometry === 'triangle') {
      if (ny < 0.07) {
        ny = 0.07 + (0.07 - ny) * 0.5;
        vy[i] = Math.abs(vy[i]) * 0.45;
      } else if (ny > 0.93) {
        ny = 0.93 - (ny - 0.93) * 0.5;
        vy[i] = -Math.abs(vy[i]) * 0.45;
      }
      const halfSpan = Math.max(0.02, ((ny - 0.06) / 0.88) * 0.45);
      const dx = nx - 0.5;
      if (Math.abs(dx) > halfSpan) {
        nx = 0.5 + Math.sign(dx) * halfSpan * 0.96;
        vx[i] *= -0.45;
      }
    } else {
      // Square plate bounds [0.015, 0.985] so outer walls don't trap grains on sin(0)=0
      if (nx < 0.015) {
        nx = 0.015 + (0.015 - nx) * 0.5;
        vx[i] = Math.abs(vx[i]) * 0.5;
      } else if (nx > 0.985) {
        nx = 0.985 - (nx - 0.985) * 0.5;
        vx[i] = -Math.abs(vx[i]) * 0.5;
      }

      if (ny < 0.015) {
        ny = 0.015 + (0.015 - ny) * 0.5;
        vy[i] = Math.abs(vy[i]) * 0.5;
      } else if (ny > 0.985) {
        ny = 0.985 - (ny - 0.985) * 0.5;
        vy[i] = -Math.abs(vy[i]) * 0.5;
      }
    }

    px[i] = Math.max(0, Math.min(1, nx));
    py[i] = Math.max(0, Math.min(1, ny));
  }

  return settled / nLimit;
}

/**
 * Maps Chladni mode (n, m) to a warm, consonant acoustic plate chord in [70, 880] Hz.
 */
export function computeChladniModalFreqs(
  n: number,
  m: number,
  geometry: PlateGeometry = 'square'
): { fundamentalHz: number; overtoneHz: number; fifthHz: number } {
  const safeN = Number.isFinite(n) ? Math.max(0, Math.min(20, Math.abs(n))) : 3;
  const safeM = Number.isFinite(m) ? Math.max(0, Math.min(20, Math.abs(m))) : 5;
  const geomRatio =
    geometry === 'circular' ? 1.08 : geometry === 'stadium' ? 0.94 : geometry === 'triangle' ? 1.15 : 1.0;
  const norm = Math.sqrt(Math.max(1, safeN * safeN + safeM * safeM));
  const base = Math.min(440, Math.max(70, Math.round(55 * norm * 0.75 * geomRatio)));
  const overtone = Math.min(880, Math.max(70, Math.round(base * 1.498)));
  const fifth = Math.min(880, Math.max(70, Math.round(base * 1.25)));

  return { fundamentalHz: base, overtoneHz: overtone, fifthHz: fifth };
}

/**
 * Initializes randomized sand grain particle buffers on [0, 1]^2 inside the target plate geometry.
 */
export function initChladniParticleBuffers(
  count: number,
  geometry: PlateGeometry = 'square'
): {
  px: Float32Array;
  py: Float32Array;
  vx: Float32Array;
  vy: Float32Array;
} {
  const safeCount = Math.max(0, Math.min(200000, Number.isFinite(count) ? Math.trunc(count) : 0));
  const px = new Float32Array(safeCount);
  const py = new Float32Array(safeCount);
  const vx = new Float32Array(safeCount);
  const vy = new Float32Array(safeCount);

  scatterChladniParticles(px, py, vx, vy, safeCount, geometry);
  return { px, py, vx, vy };
}

/**
 * Scatters existing particle buffers uniformly inside the active plate geometry.
 */
export function scatterChladniParticles(
  px: Float32Array,
  py: Float32Array,
  vx: Float32Array,
  vy: Float32Array,
  count: number,
  geometry: PlateGeometry = 'square'
): void {
  const safeCount = Number.isFinite(count) ? Math.max(0, Math.trunc(count)) : 0;
  const nLimit = Math.min(safeCount, px.length, py.length, vx.length, vy.length);
  for (let i = 0; i < nLimit; i++) {
    let x = 0.5;
    let y = 0.5;
    for (let attempt = 0; attempt < 12; attempt++) {
      const rx = 0.02 + Math.random() * 0.96;
      const ry = 0.02 + Math.random() * 0.96;
      if (isInsidePlateGeometry(rx, ry, geometry)) {
        x = rx;
        y = ry;
        break;
      }
    }
    px[i] = x;
    py[i] = y;
    vx[i] = (Math.random() - 0.5) * 0.003;
    vy[i] = (Math.random() - 0.5) * 0.003;
  }
}
