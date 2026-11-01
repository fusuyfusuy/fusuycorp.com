/**
 * L-System (Lindenmayer System) Fractal Flora Pure Functional Core.
 * - Parallel deterministic 0L-system (D0L) string rewriter with safety ceiling
 * - Flat-TypedArray stack turtle geometry compiler (zero recursion)
 * - Auto-centering bounding box computation
 */

export const MAX_SENTENCE = 250000;

/**
 * Expands an L-System axiom string using production rules across N iterations.
 */
export function expandLSystem(
  axiom: string,
  rules: Record<string, string>,
  iterations: number,
  maxLength = MAX_SENTENCE,
): string {
  let sentence = axiom;

  for (let it = 0; it < iterations; it++) {
    let next = '';
    const len = sentence.length;
    for (let i = 0; i < len; i++) {
      const ch = sentence[i];
      next += rules[ch] !== undefined ? rules[ch] : ch;
      if (next.length >= maxLength) {
        return next.slice(0, maxLength);
      }
    }
    sentence = next;
  }

  return sentence;
}

export interface TurtleSegmentsResult {
  segments: Float32Array; // [x1, y1, x2, y2, depth] tuples
  count: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

/**
 * Compiles a turtle graphics string into flat [x1, y1, x2, y2, depth] segment coordinates.
 */
export function computeTurtleSegments(
  sentence: string,
  angleDeg: number,
  stepLength: number,
  maxSegments = 100000,
): TurtleSegmentsResult {
  const segments = new Float32Array(maxSegments * 5);
  let count = 0;

  let x = 0;
  let y = 0;
  let angle = -Math.PI / 2; // Face upwards
  let depth = 0;

  let minX = 0;
  let maxX = 0;
  let minY = 0;
  let maxY = 0;

  const angleRad = (angleDeg * Math.PI) / 180;

  // Pre-allocated flat stack: [x, y, angle, depth] per frame
  const STACK_MAX = 2048;
  const stack = new Float32Array(STACK_MAX * 4);
  let sp = 0;

  const len = sentence.length;
  for (let i = 0; i < len; i++) {
    const ch = sentence[i];
    if (ch === 'F' || ch === 'G') {
      const nx = x + stepLength * Math.cos(angle);
      const ny = y + stepLength * Math.sin(angle);

      if (count < maxSegments) {
        const offset = count * 5;
        segments[offset] = x;
        segments[offset + 1] = y;
        segments[offset + 2] = nx;
        segments[offset + 3] = ny;
        segments[offset + 4] = depth;
        count++;
      }

      x = nx;
      y = ny;

      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;

      if (count >= maxSegments) break;
    } else if (ch === '+') {
      angle += angleRad;
    } else if (ch === '-') {
      angle -= angleRad;
    } else if (ch === '[') {
      if (sp < STACK_MAX) {
        const o = sp * 4;
        stack[o] = x;
        stack[o + 1] = y;
        stack[o + 2] = angle;
        stack[o + 3] = depth;
        sp++;
      }
      depth++;
    } else if (ch === ']') {
      if (sp > 0) {
        sp--;
        const o = sp * 4;
        x = stack[o];
        y = stack[o + 1];
        angle = stack[o + 2];
        depth = stack[o + 3];
      }
    }
  }

  return { segments, count, minX, maxX, minY, maxY };
}
