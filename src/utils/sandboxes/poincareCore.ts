/**
 * Poincaré Hyperbolic Disk Tessellation Pure Functional Core.
 * - Complex Möbius disk automorphisms T_a(z) = (z - a) / (1 - ā z)
 * - Zero-allocation Float32Array scalar Möbius transforms
 * - Hyperbolic {p, q} Schläfli tessellation validity & fundamental radius
 * - Orthogonal Euclidean circle geodesic solver
 * - Hyperbolic metric d(z1, z2) = 2 artanh(|(z1 - z2) / (1 - z̄1 z2)|)
 * - Isometries & projections: Conformal Poincaré, Beltrami-Klein, Upper Half-Plane (Cayley), Weierstrass Hyperboloid, Escher Circle Limit
 */

export type HyperbolicProjectionMode =
  | 'poincare'
  | 'klein'
  | 'uhp'
  | 'weierstrass'
  | 'escher';

export type HyperbolicToolMode = 'pan' | 'ruler' | 'compass';

export interface GeodesicArc {
  isLine: boolean;
  cx: number;
  cy: number;
  r: number;
  angle1: number;
  diff: number;
}

const MAX_DISK_R = 0.9999;
const MAX_DISK_R_SQ = MAX_DISK_R * MAX_DISK_R;

function clampToOpenDisk(
  x: number,
  y: number,
  maxR = MAX_DISK_R,
): { x: number; y: number } {
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    return { x: 0, y: 0 };
  }
  const r = Math.hypot(x, y);
  if (r > maxR) {
    return { x: (x / r) * maxR, y: (y / r) * maxR };
  }
  return { x, y };
}

/**
 * Applies the complex disk automorphism Möbius transformation:
 * T_a(z) = (z - a) / (1 - ā * z)
 * Clamps inputs and result strictly inside the open unit disk |z| <= 0.9999.
 */
export function mobiusTransform(
  zx: number,
  zy: number,
  ax: number,
  ay: number,
): { x: number; y: number } {
  if (!Number.isFinite(zx) || !Number.isFinite(zy)) return { x: 0, y: 0 };
  if (!Number.isFinite(ax) || !Number.isFinite(ay)) {
    return clampToOpenDisk(zx, zy);
  }

  let zRe = zx;
  let zIm = zy;
  const zSq = zRe * zRe + zIm * zIm;
  if (zSq > MAX_DISK_R_SQ) {
    const s = MAX_DISK_R / (Math.sqrt(zSq) || 1);
    zRe *= s;
    zIm *= s;
  }

  let aRe = ax;
  let aIm = ay;
  const aSq = aRe * aRe + aIm * aIm;
  if (aSq > MAX_DISK_R_SQ) {
    const s = MAX_DISK_R / (Math.sqrt(aSq) || 1);
    aRe *= s;
    aIm *= s;
  }

  const numRe = zRe - aRe;
  const numIm = zIm - aIm;

  const denRe = 1.0 - (aRe * zRe + aIm * zIm);
  const denIm = -(aRe * zIm - aIm * zRe);

  const denSq = denRe * denRe + denIm * denIm;
  const safeDenSq = denSq < 1e-12 ? 1e-12 : denSq;

  let wx = (numRe * denRe + numIm * denIm) / safeDenSq;
  let wy = (numIm * denRe - numRe * denIm) / safeDenSq;

  const rSq = wx * wx + wy * wy;
  if (rSq >= MAX_DISK_R_SQ) {
    const r = Math.sqrt(rSq);
    const scale = MAX_DISK_R / (r || 1);
    wx *= scale;
    wy *= scale;
  }

  return { x: wx, y: wy };
}

/**
 * Zero-allocation scalar Möbius transform writing into Float32Array out[offset, offset + 1].
 */
export function mobiusScalar(
  zRe: number,
  zIm: number,
  wRe: number,
  wIm: number,
  out: Float32Array,
  offset: number,
): void {
  if (!Number.isInteger(offset) || offset < 0 || offset + 1 >= out.length) return;
  if (
    !Number.isFinite(zRe) ||
    !Number.isFinite(zIm) ||
    !Number.isFinite(wRe) ||
    !Number.isFinite(wIm)
  ) {
    out[offset] = 0;
    out[offset + 1] = 0;
    return;
  }

  let zr = zRe;
  let zi = zIm;
  const zNorm = Math.hypot(zr, zi);
  if (zNorm > MAX_DISK_R) {
    zr = (zr / zNorm) * MAX_DISK_R;
    zi = (zi / zNorm) * MAX_DISK_R;
  }

  let wr = wRe;
  let wi = wIm;
  const wNorm = Math.hypot(wr, wi);
  if (wNorm > MAX_DISK_R) {
    wr = (wr / wNorm) * MAX_DISK_R;
    wi = (wi / wNorm) * MAX_DISK_R;
  }

  const numRe = zr - wr;
  const numIm = zi - wi;
  const denRe = 1 - (wr * zr + wi * zi);
  const denIm = -(wr * zi - wi * zr);
  const denSq = denRe * denRe + denIm * denIm || 1e-12;
  let wx = (numRe * denRe + numIm * denIm) / denSq;
  let wy = (numIm * denRe - numRe * denIm) / denSq;
  const rSq = wx * wx + wy * wy;
  if (rSq >= MAX_DISK_R_SQ) {
    const r = Math.sqrt(rSq);
    const scale = MAX_DISK_R / (r || 1);
    wx *= scale;
    wy *= scale;
  }
  out[offset] = wx;
  out[offset + 1] = wy;
}

/**
 * Checks whether a regular {p, q} Schläfli tessellation is hyperbolic:
 * (p - 2) * (q - 2) > 4  <=>  1/p + 1/q < 1/2
 */
export function isHyperbolicTilingValid(p: number, q: number): boolean {
  if (!Number.isFinite(p) || !Number.isFinite(q) || p <= 2 || q <= 2) {
    return false;
  }
  return (p - 2) * (q - 2) > 4;
}

/**
 * Computes exact Poincaré disk circumradius r_0 for regular hyperbolic {p, q} polygon:
 * r_0 = sqrt( cos(π/p + π/q) / cos(π/p - π/q) )
 */
export function computePoincareFundamentalRadius(p: number, q: number): number {
  if (!isHyperbolicTilingValid(p, q)) return 0;

  const sumAngle = Math.PI / p + Math.PI / q;
  const diffAngle = Math.PI / p - Math.PI / q;

  const num = Math.cos(sumAngle);
  const den = Math.cos(diffAngle);

  if (num <= 0 || den <= 0) return 0;
  return Math.sqrt(num / den);
}

/**
 * Computes hyperbolic polygon vertex radius with graceful Euclidean/Spherical fallback (0.45).
 */
export function computePolygonRadius(pVal: number, qVal: number): number {
  if (!isHyperbolicTilingValid(pVal, qVal)) {
    return 0.45; // Euclidean/Spherical limit fallback
  }
  const sinPiP = Math.sin(Math.PI / pVal);
  const cosPiQ = Math.cos(Math.PI / qVal);

  if (cosPiQ <= sinPiP + 1e-9) {
    return 0.45;
  }
  const dist = Math.sqrt((cosPiQ - sinPiP) / (cosPiQ + sinPiP));
  return Math.min(0.92, Math.max(0.08, dist));
}

/**
 * Computes exact Poincaré hyperbolic distance:
 * d(z1, z2) = 2 * artanh( |z1 - z2| / |1 - conj(z1)*z2| )
 */
export function hyperbolicDistance(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): number {
  if (
    !Number.isFinite(x1) ||
    !Number.isFinite(y1) ||
    !Number.isFinite(x2) ||
    !Number.isFinite(y2)
  ) {
    return 0;
  }
  const w = mobiusTransform(x1, y1, x2, y2);
  const norm = Math.min(MAX_DISK_R, Math.hypot(w.x, w.y));
  return 2 * Math.atanh(norm);
}

/**
 * Computes the orthogonal Euclidean circle arc in the unit disk passing through (x1, y1) and (x2, y2).
 */
export function computeGeodesicArc(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): GeodesicArc {
  const p1 = clampToOpenDisk(x1, y1);
  const p2 = clampToOpenDisk(x2, y2);
  const ux1 = p1.x;
  const uy1 = p1.y;
  const ux2 = p2.x;
  const uy2 = p2.y;

  const cross = ux1 * uy2 - uy1 * ux2;
  if (Math.abs(cross) < 1e-4) {
    return { isLine: true, cx: 0, cy: 0, r: 0, angle1: 0, diff: 0 };
  }

  const d1 = ux1 * ux1 + uy1 * uy1;
  if (d1 < 1e-8) {
    return { isLine: true, cx: 0, cy: 0, r: 0, angle1: 0, diff: 0 };
  }
  const x3 = ux1 / d1;
  const y3 = uy1 / d1;

  const A = ux1 * (uy2 - y3) - uy1 * (ux2 - x3) + ux2 * y3 - x3 * uy2;
  if (Math.abs(A) < 1e-4) {
    return { isLine: true, cx: 0, cy: 0, r: 0, angle1: 0, diff: 0 };
  }

  const d2 = ux2 * ux2 + uy2 * uy2;
  const d3 = x3 * x3 + y3 * y3;
  const B = d1 * (y3 - uy2) + d2 * (uy1 - y3) + d3 * (uy2 - uy1);
  const C = d1 * (ux2 - x3) + d2 * (x3 - ux1) + d3 * (ux1 - ux2);

  const arcCx = -B / (2 * A);
  const arcCy = -C / (2 * A);
  const arcR = Math.sqrt(
    (ux1 - arcCx) * (ux1 - arcCx) + (uy1 - arcCy) * (uy1 - arcCy),
  );
  if (!Number.isFinite(arcCx) || !Number.isFinite(arcCy) || !Number.isFinite(arcR)) {
    return { isLine: true, cx: 0, cy: 0, r: 0, angle1: 0, diff: 0 };
  }

  const angle1 = Math.atan2(uy1 - arcCy, ux1 - arcCx);
  const angle2 = Math.atan2(uy2 - arcCy, ux2 - arcCx);

  let diff = angle2 - angle1;
  if (diff < -Math.PI) diff += 2 * Math.PI;
  else if (diff > Math.PI) diff -= 2 * Math.PI;

  return { isLine: false, cx: arcCx, cy: arcCy, r: arcR, angle1, diff };
}

/**
 * Maps a point (x, y) from the Poincaré conformal unit disk into the active model projection.
 * - 'poincare' / 'escher': Conformal disk z = x + iy
 * - 'klein': Beltrami-Klein projective disk w = 2z / (1 + |z|²) (geodesics become straight chords)
 * - 'uhp': Poincaré Upper Half-Plane via Cayley transform w = i(1 + z) / (1 - z)
 * - 'weierstrass': Hyperboloid sheet (X, Y, T) in Minkowski R^(2,1) projected in 3D perspective
 */
export function projectHyperbolicPoint(
  x: number,
  y: number,
  mode: HyperbolicProjectionMode,
): { x: number; y: number; t: number } {
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    return { x: 0, y: 0, t: 1 };
  }
  let pxIn = x;
  let pyIn = y;
  const maxProjR = Math.sqrt(0.985);
  const rNorm = Math.hypot(pxIn, pyIn);
  if (rNorm > maxProjR) {
    pxIn = (pxIn / rNorm) * maxProjR;
    pyIn = (pyIn / rNorm) * maxProjR;
  }
  const rSq = Math.min(0.985, pxIn * pxIn + pyIn * pyIn);
  if (mode === 'klein') {
    const scale = 2 / (1 + rSq);
    return { x: pxIn * scale, y: pyIn * scale, t: 1 };
  }
  if (mode === 'uhp') {
    // Cayley transform w = i * (1 + z) / (1 - z) rotated so center z=0 maps to i (0, 1)
    const den = (1 - pyIn) * (1 - pyIn) + pxIn * pxIn || 1e-6;
    const u = (2 * pxIn) / den;
    const v = (1 - rSq) / den;
    const normX = Math.max(-1.35, Math.min(1.35, u * 0.42));
    const normY = 0.85 - Math.min(1.85, v * 0.58);
    return { x: normX, y: normY, t: v };
  }
  if (mode === 'weierstrass') {
    const inv = 1 / Math.max(0.12, 1 - rSq);
    const X = 2 * pxIn * inv;
    const Y = 2 * pyIn * inv;
    const T = (1 + rSq) * inv;
    // Perspective projection of upper hyperboloid sheet T = sqrt(1 + X^2 + Y^2)
    const scale3D = 1 / (1 + T * 0.28);
    const px = X * scale3D * 0.62;
    const py = (Y * 0.55 - (T - 1) * 0.42) * scale3D + 0.22;
    return { x: px, y: py, t: T };
  }
  return { x: pxIn, y: pyIn, t: 1 };
}
