/**
 * Pure Functional Core for the Chladni Resonant Plates 2D Acoustic Sandbox.
 * - Evaluates analytical 2D square plate eigenmode functions and exact spatial gradients
 * - Steps sand grain particles along nodal gradients with stochastic acoustic agitation
 * - Computes harmonic plate resonant frequencies for WebAudio synthesis
 * 
 * Zero DOM dependencies; 100% pure TypeScript operating on typed buffers.
 */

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
  desc: string;
}

export const CHLADNI_PRESETS: readonly ChladniPreset[] = [
  { id: 'rose', name: '01. Rose (N=3, M=5)', n: 3, m: 5, a: 1.0, b: -1.0, desc: 'Petal rosette pattern' },
  { id: 'clover', name: '02. Clover (N=2, M=4)', n: 2, m: 4, a: 1.0, b: -1.0, desc: 'Four-leaf quad symmetry' },
  { id: 'diamond', name: '03. Diamond (N=1, M=3)', n: 1, m: 3, a: 1.0, b: -1.0, desc: 'Geometric lattice center' },
  { id: 'mandala', name: '04. Mandala (N=5, M=7)', n: 5, m: 7, a: 1.0, b: -1.0, desc: 'High-order complex nodal lattice' },
  { id: 'cruciform', name: '05. Cruciform (N=2, M=2)', n: 2, m: 2, a: 1.0, b: 1.0, desc: 'Crossed orthogonal nodal lines' },
  { id: 'hyperbolic', name: '06. Hyperbola (N=3, M=3)', n: 3, m: 3, a: 1.0, b: -1.0, desc: 'Curved hyperbolic diagonals' },
];

/**
 * Evaluates the analytical 2D square plate eigenfunction and exact spatial gradient:
 * z(x,y) = a*sin(pi*n*x)*sin(pi*m*y) + b*sin(pi*m*x)*sin(pi*n*y) on [0,1]^2.
 */
export function computeChladniEigenmode(
  x: number,
  y: number,
  n: number,
  m: number,
  a: number,
  b: number
): ChladniEigenmodeResult {
  const pin = Math.PI * n;
  const pim = Math.PI * m;

  const sinNx = Math.sin(pin * x);
  const cosNx = Math.cos(pin * x);
  const sinMy = Math.sin(pim * y);
  const cosMy = Math.cos(pim * y);

  const sinMx = Math.sin(pim * x);
  const cosMx = Math.cos(pim * x);
  const sinNy = Math.sin(pin * y);
  const cosNy = Math.cos(pin * y);

  const z = a * sinNx * sinMy + b * sinMx * sinNy;
  const gx = a * pin * cosNx * sinMy + b * pim * cosMx * sinNy;
  const gy = a * pim * sinNx * cosMy + b * pin * sinMx * cosNy;

  return { z, gx, gy };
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
  damping: number
): number {
  const nLimit = Math.min(count, px.length, py.length, vx.length, vy.length);
  if (nLimit <= 0) return 0;

  let settled = 0;
  const forceCoeff = 0.0035;

  for (let i = 0; i < nLimit; i++) {
    const x = px[i];
    const y = py[i];
    const { z, gx, gy } = computeChladniEigenmode(x, y, n, m, a, b);

    if (Math.abs(z) < 0.06) {
      settled++;
    }

    // Acoustic radiation force drives sand away from vibration antinodes toward nodal nulls (z = 0)
    // Stochastic agitation kicks particles when plate is vibrating actively
    const kick = driveAmp * Math.abs(z) * 0.5;
    const noiseX = Math.sin(i * 12.9898 + x * 78.233) * kick;
    const noiseY = Math.cos(i * 37.123 + y * 91.456) * kick;

    const fx = -forceCoeff * z * gx + noiseX;
    const fy = -forceCoeff * z * gy + noiseY;

    vx[i] = (vx[i] + fx) * damping;
    vy[i] = (vy[i] + fy) * damping;

    let nx = x + vx[i];
    let ny = y + vy[i];

    // Elastic boundary reflection with energy loss at plate edges [0, 1]
    if (nx < 0) {
      nx = -nx;
      vx[i] = -vx[i] * 0.5;
    } else if (nx > 1) {
      nx = 2 - nx;
      vx[i] = -vx[i] * 0.5;
    }

    if (ny < 0) {
      ny = -ny;
      vy[i] = -vy[i] * 0.5;
    } else if (ny > 1) {
      ny = 2 - ny;
      vy[i] = -vy[i] * 0.5;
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
  m: number
): { fundamentalHz: number; overtoneHz: number; fifthHz: number } {
  const norm = Math.sqrt(Math.max(1, n * n + m * m));
  const base = Math.min(440, Math.max(70, Math.round(55 * norm * 0.75)));
  const overtone = Math.min(880, Math.max(70, Math.round(base * 1.5)));
  const fifth = Math.min(880, Math.max(70, Math.round(base * 1.25)));

  return { fundamentalHz: base, overtoneHz: overtone, fifthHz: fifth };
}

/**
 * Initializes randomized sand grain particle buffers on [0, 1]^2.
 */
export function initChladniParticleBuffers(count: number): {
  px: Float32Array;
  py: Float32Array;
  vx: Float32Array;
  vy: Float32Array;
} {
  const px = new Float32Array(count);
  const py = new Float32Array(count);
  const vx = new Float32Array(count);
  const vy = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    px[i] = Math.random();
    py[i] = Math.random();
    vx[i] = (Math.random() - 0.5) * 0.002;
    vy[i] = (Math.random() - 0.5) * 0.002;
  }

  return { px, py, vx, vy };
}
