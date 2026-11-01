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

/**
 * Applies the complex disk automorphism Möbius transformation:
 * T_a(z) = (z - a) / (1 - ā * z)
 * Clamps result strictly inside the open unit disk |z| < 0.9999.
 */
export function mobiusTransform(
  zx: number,
  zy: number,
  ax: number,
  ay: number,
): { x: number; y: number } {
  const numRe = zx - ax;
  const numIm = zy - ay;

  const denRe = 1.0 - (ax * zx + ay * zy);
  const denIm = -(ax * zy - ay * zx);

  const denSq = denRe * denRe + denIm * denIm;
  const safeDenSq = denSq < 1e-12 ? 1e-12 : denSq;

  let wx = (numRe * denRe + numIm * denIm) / safeDenSq;
  let wy = (numIm * denRe - numRe * denIm) / safeDenSq;

  const rSq = wx * wx + wy * wy;
  if (rSq >= 0.9999 * 0.9999) {
    const r = Math.sqrt(rSq);
    const scale = 0.9999 / (r || 1);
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
  const numRe = zRe - wRe;
  const numIm = zIm - wIm;
  const denRe = 1 - (wRe * zRe + wIm * zIm);
  const denIm = -(wRe * zIm - wIm * zRe);
  const denSq = denRe * denRe + denIm * denIm || 1e-12;
  let wx = (numRe * denRe + numIm * denIm) / denSq;
  let wy = (numIm * denRe - numRe * denIm) / denSq;
  const rSq = wx * wx + wy * wy;
  if (rSq >= 0.9999 * 0.9999) {
    const r = Math.sqrt(rSq);
    const scale = 0.9999 / (r || 1);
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
  const sinPiP = Math.sin(Math.PI / pVal);
  const cosPiQ = Math.cos(Math.PI / qVal);

  if (!isHyperbolicTilingValid(pVal, qVal) || cosPiQ <= sinPiP + 1e-9) {
    return 0.45; // Euclidean/Spherical limit fallback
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
  const w = mobiusTransform(x1, y1, x2, y2);
  const norm = Math.min(0.9999, Math.hypot(w.x, w.y));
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
  const cross = x1 * y2 - y1 * x2;
  if (Math.abs(cross) < 1e-4) {
    return { isLine: true, cx: 0, cy: 0, r: 0, angle1: 0, diff: 0 };
  }

  const d1 = x1 * x1 + y1 * y1;
  if (d1 < 1e-8) {
    return { isLine: true, cx: 0, cy: 0, r: 0, angle1: 0, diff: 0 };
  }
  const x3 = x1 / d1;
  const y3 = y1 / d1;

  const A = x1 * (y2 - y3) - y1 * (x2 - x3) + x2 * y3 - x3 * y2;
  if (Math.abs(A) < 1e-4) {
    return { isLine: true, cx: 0, cy: 0, r: 0, angle1: 0, diff: 0 };
  }

  const d2 = x2 * x2 + y2 * y2;
  const d3 = x3 * x3 + y3 * y3;
  const B = d1 * (y3 - y2) + d2 * (y1 - y3) + d3 * (y2 - y1);
  const C = d1 * (x2 - x3) + d2 * (x3 - x1) + d3 * (x1 - x2);

  const arcCx = -B / (2 * A);
  const arcCy = -C / (2 * A);
  const arcR = Math.sqrt(
    (x1 - arcCx) * (x1 - arcCx) + (y1 - arcCy) * (y1 - arcCy),
  );

  const angle1 = Math.atan2(y1 - arcCy, x1 - arcCx);
  const angle2 = Math.atan2(y2 - arcCy, x2 - arcCx);

  let diff = angle2 - angle1;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  while (diff > Math.PI) diff -= 2 * Math.PI;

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
  const rSq = Math.min(0.985, x * x + y * y);
  if (mode === 'klein') {
    const scale = 2 / (1 + rSq);
    return { x: x * scale, y: y * scale, t: 1 };
  }
  if (mode === 'uhp') {
    // Cayley transform w = i * (1 + z) / (1 - z) rotated so center z=0 maps to i (0, 1)
    const den = (1 - y) * (1 - y) + x * x || 1e-6;
    const u = (2 * x) / den;
    const v = (1 - rSq) / den;
    const normX = Math.max(-1.35, Math.min(1.35, u * 0.42));
    const normY = 0.85 - Math.min(1.85, v * 0.58);
    return { x: normX, y: normY, t: v };
  }
  if (mode === 'weierstrass') {
    const inv = 1 / Math.max(0.12, 1 - rSq);
    const X = 2 * x * inv;
    const Y = 2 * y * inv;
    const T = (1 + rSq) * inv;
    // Perspective projection of upper hyperboloid sheet T = sqrt(1 + X^2 + Y^2)
    const scale3D = 1 / (1 + T * 0.28);
    const px = X * scale3D * 0.62;
    const py = (Y * 0.55 - (T - 1) * 0.42) * scale3D + 0.22;
    return { x: px, y: py, t: T };
  }
  return { x, y, t: 1 };
}
