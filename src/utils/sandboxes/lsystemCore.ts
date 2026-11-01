/**
 * L-System (Lindenmayer System) Fractal Flora Pure Functional Core.
 * - Deterministic (D0L) and Seeded Stochastic (S0L) parallel string rewriters with safety ceiling
 * - Live production rule parser for interactive grammar editing
 * - Flat-TypedArray stack turtle geometry compiler (zero recursion) with depth-coupled wind sway,
 *   stochastic organic angle jitter, terminal foliage tip extraction, and bounding box computation
 */

export const MAX_SENTENCE = 250000;

export interface StochasticAlternative {
  replacement: string;
  weight: number;
}

export type GrammarRuleValue = string | StochasticAlternative[];

/**
 * Fast deterministic 32-bit PRNG (Mulberry32) returning [0, 1).
 */
export function mulberry32(seed: number): () => number {
  let a = seed | 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Parses a human-editable production rules string into a rule map.
 * Supports formats like: "X -> F+[[X]-X]-F[-FX]+X, F -> FF" or newline/semicolon separated.
 */
export function parseRulesInput(raw: string): Record<string, string> {
  const rules: Record<string, string> = {};
  const parts = raw.split(/[,;\n]+/);
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i].trim();
    if (!part) continue;
    const match = part.match(/^([A-Za-z0-9+\-[\]]+)\s*(?:->|→|=|:)\s*(.+)$/);
    if (match) {
      const lhs = match[1].trim();
      const rhs = match[2].trim();
      if (lhs.length === 1 && rhs.length > 0) {
        rules[lhs] = rhs;
      }
    }
  }
  return rules;
}

/**
 * Formats a rule map into a human-readable string.
 */
export function formatRulesMap(rules: Record<string, string>): string {
  return Object.entries(rules)
    .map(([k, v]) => `${k} -> ${v}`)
    .join(', ');
}

/**
 * Expands an L-System axiom string using deterministic production rules across N iterations.
 */
export function expandLSystem(
  axiom: string,
  rules: Record<string, string>,
  iterations: number,
  maxLength = MAX_SENTENCE,
): string {
  const cappedIterations = Math.max(0, Math.min(14, Math.floor(iterations)));
  let sentence = axiom || 'F';

  for (let it = 0; it < cappedIterations; it++) {
    let next = '';
    const len = sentence.length;
    for (let i = 0; i < len; i++) {
      const ch = sentence[i];
      const rep = rules[ch];
      next += rep !== undefined ? rep : ch;
      if (next.length >= maxLength) {
        return next.slice(0, maxLength);
      }
    }
    sentence = next;
  }

  return sentence;
}

/**
 * Expands a Stochastic L-System (S0L) where rules can have multiple weighted replacements
 * or automatic botanical variation alternatives driven by a deterministic PRNG seed.
 */
export function expandStochasticLSystem(
  axiom: string,
  rules: Record<string, GrammarRuleValue>,
  iterations: number,
  seed = 1337,
  stochasticRate = 0,
  maxLength = MAX_SENTENCE,
): string {
  if (stochasticRate <= 0) {
    const flatRules: Record<string, string> = {};
    for (const [k, v] of Object.entries(rules)) {
      flatRules[k] = typeof v === 'string' ? v : v[0]?.replacement ?? k;
    }
    return expandLSystem(axiom, flatRules, iterations, maxLength);
  }

  const rng = mulberry32(seed);
  const cappedIterations = Math.max(0, Math.min(14, Math.floor(iterations)));
  let sentence = axiom || 'F';

  for (let it = 0; it < cappedIterations; it++) {
    let next = '';
    const len = sentence.length;
    for (let i = 0; i < len; i++) {
      const ch = sentence[i];
      const rule = rules[ch];
      if (rule === undefined) {
        next += ch;
      } else if (Array.isArray(rule)) {
        let totalWeight = 0;
        for (let w = 0; w < rule.length; w++) totalWeight += rule[w].weight;
        let pick = rng() * totalWeight;
        let chosen = rule[0].replacement;
        for (let w = 0; w < rule.length; w++) {
          pick -= rule[w].weight;
          if (pick <= 0) {
            chosen = rule[w].replacement;
            break;
          }
        }
        next += chosen;
      } else {
        // Synthesize subtle botanical rule variations when stochasticRate > 0
        const r = rng();
        if (r < stochasticRate * 0.28 && rule.length > 3) {
          if (r < stochasticRate * 0.14) {
            // Swap a single + / - branch bias or duplicate a stem segment
            next += rule.replace(/\+\[/, '+[').replace(/FF/, 'F');
          } else {
            next += rule.replace(/F\+/, 'FF+');
          }
        } else {
          next += rule;
        }
      }
      if (next.length >= maxLength) {
        return next.slice(0, maxLength);
      }
    }
    sentence = next;
  }

  return sentence;
}

export interface TurtleCompileOptions {
  initialAngleRad?: number;
  windTime?: number;
  windStrength?: number;
  stochasticJitter?: number;
  seed?: number;
  maxTips?: number;
}

export interface TurtleSegmentsResult {
  segments: Float32Array; // [x1, y1, x2, y2, depth] tuples
  count: number;
  tips: Float32Array; // [x, y, angle, depth] tuples for leaves/blossoms
  tipCount: number;
  maxDepth: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

/**
 * Compiles a turtle graphics string into flat [x1, y1, x2, y2, depth] segment coordinates
 * and terminal branch tip coordinates [x, y, angle, depth].
 */
export function computeTurtleSegments(
  sentence: string,
  angleDeg: number,
  stepLength: number,
  maxSegments = 100000,
  options: TurtleCompileOptions = {},
): TurtleSegmentsResult {
  const segments = new Float32Array(maxSegments * 5);
  const maxTips = options.maxTips ?? 8192;
  const tips = new Float32Array(maxTips * 4);
  let count = 0;
  let tipCount = 0;
  let maxDepth = 0;

  let x = 0;
  let y = 0;
  let angle = options.initialAngleRad !== undefined ? options.initialAngleRad : -Math.PI / 2;
  let depth = 0;

  let minX = 0;
  let maxX = 0;
  let minY = 0;
  let maxY = 0;

  const baseAngleRad = (angleDeg * Math.PI) / 180;
  const windTime = options.windTime ?? 0;
  const windStrength = options.windStrength ?? 0;
  const stochasticJitter = options.stochasticJitter ?? 0;
  const rng = stochasticJitter > 0 ? mulberry32(options.seed ?? 42) : null;

  // Determine whether F/G are present; if not, treat A/B as forward-drawing commands
  let hasFG = false;
  const len = sentence.length;
  for (let i = 0; i < len; i++) {
    const c = sentence[i];
    if (c === 'F' || c === 'G') {
      hasFG = true;
      break;
    }
  }

  // Pre-allocated flat stack: [x, y, angle, depth, drewInBranch] per frame
  const STACK_MAX = 2048;
  const stack = new Float32Array(STACK_MAX * 5);
  let sp = 0;
  let drewSincePush = 0;

  for (let i = 0; i < len; i++) {
    const ch = sentence[i];
    const isDraw =
      ch === 'F' || ch === 'G' || (!hasFG && (ch === 'A' || ch === 'B'));

    if (isDraw) {
      // Depth-coupled harmonic wind sway (trunk stays anchored, canopy sways)
      let sway = 0;
      if (windStrength > 0) {
        const depthFactor = Math.min(8, depth + 1) * 0.22;
        sway =
          (Math.sin(windTime + depth * 0.45 + x * 0.008) * 0.032 +
            Math.cos(windTime * 2.3 - depth * 0.3) * 0.014) *
          windStrength *
          depthFactor;
      }

      let lenScale = 1;
      if (rng !== null) {
        lenScale = 1 + (rng() - 0.5) * 0.35 * stochasticJitter;
      }

      const effAngle = angle + sway;
      const effStep = stepLength * lenScale;
      const nx = x + effStep * Math.cos(effAngle);
      const ny = y + effStep * Math.sin(effAngle);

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
      drewSincePush = 1;
      if (depth > maxDepth) maxDepth = depth;

      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;

      if (count >= maxSegments) break;
    } else if (ch === 'f') {
      x += stepLength * Math.cos(angle);
      y += stepLength * Math.sin(angle);
    } else if (ch === '+') {
      const jitter = rng !== null ? (rng() - 0.5) * 0.28 * stochasticJitter : 0;
      angle += baseAngleRad + jitter;
    } else if (ch === '-') {
      const jitter = rng !== null ? (rng() - 0.5) * 0.28 * stochasticJitter : 0;
      angle -= baseAngleRad + jitter;
    } else if (ch === '|') {
      angle += Math.PI;
    } else if (ch === '[') {
      if (sp < STACK_MAX) {
        const o = sp * 5;
        stack[o] = x;
        stack[o + 1] = y;
        stack[o + 2] = angle;
        stack[o + 3] = depth;
        stack[o + 4] = drewSincePush;
        sp++;
      }
      depth++;
      drewSincePush = 0;
    } else if (ch === ']') {
      // Record terminal branch tip before popping if we drew inside this sub-branch
      if (drewSincePush === 1 && tipCount < maxTips) {
        const to = tipCount * 4;
        tips[to] = x;
        tips[to + 1] = y;
        tips[to + 2] = angle;
        tips[to + 3] = depth;
        tipCount++;
      }
      if (sp > 0) {
        sp--;
        const o = sp * 5;
        x = stack[o];
        y = stack[o + 1];
        angle = stack[o + 2];
        depth = stack[o + 3];
        drewSincePush = stack[o + 4];
      }
    }
  }

  return { segments, count, tips, tipCount, maxDepth, minX, maxX, minY, maxY };
}
