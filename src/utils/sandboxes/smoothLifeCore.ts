/**
 * Pure Functional Core for SmoothLife Continuous Cellular Automata.
 * - Implements Stephan Rafler's (2011) smooth continuous generalization of Conway's Life.
 * - Integrates dual-annular spatial convolution integrals with non-linear logistic growth.
 * - Zero DOM / zero window dependencies. Pure Node-erasable TypeScript.
 */

export interface SmoothLifeTapGroup {
  dy: number;
  dx: Int32Array;
  inner: Uint8Array;
}

export interface SmoothLifeState {
  cols: number;
  rows: number;
  field: Float32Array;
  nextField: Float32Array;
  ra: number;
  ri: number;
  tapGroups: SmoothLifeTapGroup[];
  rowBase: Int32Array;
  areaInner: number;
  areaOuter: number;
}

/**
 * Rafler sigmoidal activation functions.
 */
function sigma1(x: number, a: number, alpha: number): number {
  return 1.0 / (1.0 + Math.exp(-4.0 * (x - a) / alpha));
}

function sigma2(x: number, a: number, b: number, alpha: number): number {
  return sigma1(x, a, alpha) * (1.0 - sigma1(x, b, alpha));
}

function S(
  n: number,
  m: number,
  b1: number,
  b2: number,
  d1: number,
  d2: number,
  alphaM: number,
  alphaN: number
): number {
  const sm = sigma1(m, 0.5, alphaM);
  const lo = sm * (b1 - d1) + d1;
  const hi = sm * (b2 - d2) + d2;
  return sigma2(n, lo, hi, alphaN);
}

/**
 * Allocates and precomputes continuous convolution geometry for SmoothLife.
 */
export function createSmoothLifeField(
  cols: number,
  rows: number,
  ra = 12.0,
  ri = 4.0
): SmoothLifeState {
  const w = Math.max(16, cols);
  const h = Math.max(16, rows);
  const field = new Float32Array(w * h);
  const nextField = new Float32Array(w * h);

  const radiusOuter = Math.max(3.0, ra);
  const radiusInner = Math.max(1.0, Math.min(radiusOuter - 1.0, ri));

  const rr = Math.floor(radiusOuter);
  const tapGroups: SmoothLifeTapGroup[] = [];

  for (let gdy = -rr; gdy <= rr; gdy++) {
    const dxs: number[] = [];
    const ins: number[] = [];
    for (let gdx = -rr; gdx <= rr; gdx++) {
      const d2 = gdx * gdx + gdy * gdy;
      if (d2 <= radiusOuter * radiusOuter) {
        dxs.push(gdx);
        ins.push(d2 <= radiusInner * radiusInner ? 1 : 0);
      }
    }
    if (dxs.length > 0) {
      tapGroups.push({
        dy: gdy,
        dx: new Int32Array(dxs),
        inner: new Uint8Array(ins)
      });
    }
  }

  const rowBase = new Int32Array(tapGroups.length);
  const areaInner = Math.PI * radiusInner * radiusInner;
  const areaOuter = Math.PI * (radiusOuter * radiusOuter - radiusInner * radiusInner);

  const state: SmoothLifeState = {
    cols: w,
    rows: h,
    field,
    nextField,
    ra: radiusOuter,
    ri: radiusInner,
    tapGroups,
    rowBase,
    areaInner: Math.max(1.0, areaInner),
    areaOuter: Math.max(1.0, areaOuter)
  };

  seedSmoothLifePattern(state, 'gliders');
  return state;
}

/**
 * Computes a single continuous step via Euler integration.
 */
export function stepSmoothLife(
  state: SmoothLifeState,
  dt: number,
  b1 = 0.257,
  b2 = 0.336,
  d1 = 0.365,
  d2 = 0.549,
  alphaM = 0.147,
  alphaN = 0.028
): { meanActivity: number } {
  const { cols, rows, field, nextField, tapGroups, rowBase, areaInner, areaOuter } = state;
  const numGroups = tapGroups.length;
  let totalMass = 0;

  for (let y = 0; y < rows; y++) {
    for (let g = 0; g < numGroups; g++) {
      rowBase[g] = (((y + tapGroups[g].dy) % rows + rows) % rows) * cols;
    }

    for (let x = 0; x < cols; x++) {
      let sumInner = 0;
      let sumOuter = 0;

      for (let g = 0; g < numGroups; g++) {
        const grp = tapGroups[g];
        const rb = rowBase[g];
        const dxs = grp.dx;
        const ins = grp.inner;
        const numTaps = dxs.length;

        for (let k = 0; k < numTaps; k++) {
          const sample = field[rb + (((x + dxs[k]) % cols + cols) % cols)];
          if (ins[k] === 1) {
            sumInner += sample;
          } else {
            sumOuter += sample;
          }
        }
      }

      const m = sumInner / areaInner;
      const n = sumOuter / areaOuter;
      const delta = 2.0 * S(n, m, b1, b2, d1, d2, alphaM, alphaN) - 1.0;

      const currentVal = field[y * cols + x];
      let nextVal = currentVal + dt * delta;
      if (!Number.isFinite(nextVal)) nextVal = 0;
      if (nextVal < 0.0) nextVal = 0.0;
      else if (nextVal > 1.0) nextVal = 1.0;

      nextField[y * cols + x] = nextVal;
      totalMass += nextVal;
    }
  }

  field.set(nextField);
  const meanActivity = totalMass / (cols * rows);
  return { meanActivity };
}

/**
 * Seeds organic continuous configurations into the SmoothLife field.
 */
export function seedSmoothLifePattern(
  state: SmoothLifeState,
  mode: 'gliders' | 'solitons' | 'chaos' | 'clear'
): void {
  const { cols, rows, field } = state;
  field.fill(0);
  const midX = Math.floor(cols / 2);
  const midY = Math.floor(rows / 2);

  if (mode === 'clear') {
    return;
  }

  if (mode === 'gliders') {
    // Soliton glider blob
    for (let dy = -15; dy <= 15; dy++) {
      for (let dx = -15; dx <= 15; dx++) {
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d <= 14) {
          const gx = (midX + dx + cols) % cols;
          const gy = (midY + dy + rows) % rows;
          field[gy * cols + gx] = 1.0 / (1.0 + Math.exp(d - 6));
        }
      }
    }
  } else if (mode === 'solitons') {
    // Concentric ring solitons
    for (let dy = -22; dy <= 22; dy++) {
      for (let dx = -22; dx <= 22; dx++) {
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d >= 4 && d <= 20) {
          const gx = (midX + dx + cols) % cols;
          const gy = (midY + dy + rows) % rows;
          field[gy * cols + gx] = 0.5 + 0.5 * Math.sin(d * 0.8);
        }
      }
    }
  } else if (mode === 'chaos') {
    // Primordial soup of 4 organic dense clusters
    for (let b = 0; b < 4; b++) {
      const cx = Math.floor(cols * (0.2 + 0.2 * b));
      const cy = Math.floor(rows * (0.3 + 0.15 * (b % 2)));
      for (let dy = -10; dy <= 10; dy++) {
        for (let dx = -10; dx <= 10; dx++) {
          if (dx * dx + dy * dy <= 100) {
            const gx = (((cx + dx) % cols) + cols) % cols;
            const gy = (((cy + dy) % rows) + rows) % rows;
            field[gy * cols + gx] = Math.random() > 0.4 ? 1.0 : 0.0;
          }
        }
      }
    }
  }
}

/**
 * Maps continuous values [0..1] to RGBA buffer.
 */
export function renderSmoothLifeToRgba(
  state: SmoothLifeState,
  rgbaOut: Uint8ClampedArray,
  paletteId = 0
): void {
  const { cols, rows, field } = state;
  const len = cols * rows;

  for (let i = 0; i < len; i++) {
    const val = field[i];
    const pIdx = i * 4;

    if (val <= 0.02) {
      rgbaOut[pIdx] = 5;
      rgbaOut[pIdx + 1] = 6;
      rgbaOut[pIdx + 2] = 8;
    } else if (paletteId === 1) {
      // Amber phosphor
      rgbaOut[pIdx] = Math.floor(val * 255);
      rgbaOut[pIdx + 1] = Math.floor(val * 160);
      rgbaOut[pIdx + 2] = Math.floor(val * 20);
    } else if (paletteId === 2) {
      // Plasma magenta
      rgbaOut[pIdx] = Math.floor(val * 255);
      rgbaOut[pIdx + 1] = Math.floor(val * 42);
      rgbaOut[pIdx + 2] = Math.floor(val * 180);
    } else {
      // Electric cyan (Default)
      rgbaOut[pIdx] = Math.floor(val * 20);
      rgbaOut[pIdx + 1] = Math.floor(val * 240);
      rgbaOut[pIdx + 2] = Math.floor(val * 255);
    }
    rgbaOut[pIdx + 3] = 255;
  }
}
