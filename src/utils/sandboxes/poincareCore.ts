/**
 * Poincaré Hyperbolic Disk Tessellation Pure Functional Core.
 * - Complex Möbius disk automorphisms T_a(z) = (z - a) / (1 - ā z)
 * - Hyperbolic {p, q} Schläfli tessellation validity checks
 * - Exact non-Euclidean fundamental polygon circumradius computation
 */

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
  // Numerator: z - a
  const numRe = zx - ax;
  const numIm = zy - ay;

  // Denominator: 1 - conj(a) * z
  // conj(a) * z = (ax - i*ay) * (zx + i*zy) = (ax*zx + ay*zy) + i*(ax*zy - ay*zx)
  const denRe = 1.0 - (ax * zx + ay * zy);
  const denIm = -(ax * zy - ay * zx);

  const denSq = denRe * denRe + denIm * denIm;
  const safeDenSq = denSq < 1e-12 ? 1e-12 : denSq;

  let wx = (numRe * denRe + numIm * denIm) / safeDenSq;
  let wy = (numIm * denRe - numRe * denIm) / safeDenSq;

  // Strict open unit disk boundary clamp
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
