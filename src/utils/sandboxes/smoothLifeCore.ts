/**
 * Pure Functional Core for SmoothLife Continuous Cellular Automata.
 * - Implements Stephan Rafler's (2011) smooth continuous generalization of Conway's Life.
 * - Integrates dual-annular spatial convolution integrals with non-linear logistic growth.
 * - Supports both Continuous Differential Euler integration and Discrete-Time relaxation,
 *   plus periodic Soliton Glider Gun injection and organic morphological presets.
 * - Zero DOM / zero window dependencies. Pure Node-erasable TypeScript.
 */

export interface SmoothLifeTapGroup {
  dy: number;
  dx: Int32Array;
  inner: Uint8Array;
}

export type SmoothLifePreset =
  | 'glider'
  | 'gliders'
  | 'pulsar'
  | 'pulsars'
  | 'mitosis'
  | 'labyrinth'
  | 'solitons'
  | 'rings'
  | 'chaos'
  | 'soup'
  | 'clear';

export type SmoothLifeStepMode = 'euler' | 'discrete';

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
  stepCount: number;
  stepMode: SmoothLifeStepMode;
  gliderGun: boolean;
}

/**
 * Rafler sigmoidal activation functions.
 */
export function sigma1(x: number, a: number, alpha: number): number {
  if (!Number.isFinite(x) || !Number.isFinite(a)) return 0.0;
  if (!Number.isFinite(alpha) || Math.abs(alpha) < 1e-6) {
    return x >= a ? 1.0 : 0.0;
  }
  const z = (-4.0 * (x - a)) / alpha;
  if (z > 60.0) return 0.0;
  if (z < -60.0) return 1.0;
  return 1.0 / (1.0 + Math.exp(z));
}

export function sigma2(x: number, a: number, b: number, alpha: number): number {
  return sigma1(x, a, alpha) * (1.0 - sigma1(x, b, alpha));
}

/**
 * Rafler transition integral S(n, m).
 * Interpolates smoothly between birth interval [b1, b2] (when inner fullness m -> 0)
 * and survival interval [d1, d2] (when inner fullness m -> 1).
 */
export function transitionS(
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
  const lo = sm * (d1 - b1) + b1;
  const hi = sm * (d2 - b2) + b2;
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
  const w = Math.max(16, Math.min(2048, Number.isFinite(cols) ? Math.floor(cols) : 16));
  const h = Math.max(16, Math.min(2048, Number.isFinite(rows) ? Math.floor(rows) : 16));
  const field = new Float32Array(w * h);
  const nextField = new Float32Array(w * h);

  const safeRa = Number.isFinite(ra) ? Math.min(64.0, ra) : 12.0;
  const safeRi = Number.isFinite(ri) ? ri : 4.0;
  const radiusOuter = Math.max(3.0, safeRa);
  const radiusInner = Math.max(1.0, Math.min(radiusOuter - 1.0, safeRi));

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
    areaOuter: Math.max(1.0, areaOuter),
    stepCount: 0,
    stepMode: 'euler',
    gliderGun: false
  };

  seedSmoothLifePattern(state, 'glider');
  return state;
}

/**
 * Injects an asymmetric SmoothLife soliton kernel at (cx, cy) oriented along (vx, vy).
 */
export function injectSolitonKernel(
  state: SmoothLifeState,
  cx: number,
  cy: number,
  vx = 1.0,
  vy = 0.35,
  baseRadius = 9.0
): void {
  const { field } = state;
  if (
    !Number.isFinite(state.cols) ||
    !Number.isFinite(state.rows) ||
    !Number.isFinite(cx) ||
    !Number.isFinite(cy)
  ) {
    return;
  }
  const cols = Math.floor(state.cols);
  const rows = Math.floor(state.rows);
  if (cols <= 0 || rows <= 0 || field.length < cols * rows) {
    return;
  }
  const safeVx = Number.isFinite(vx) ? vx : 1.0;
  const safeVy = Number.isFinite(vy) ? vy : 0.0;
  const safeRadius = Number.isFinite(baseRadius) && baseRadius > 0 ? Math.min(128.0, baseRadius) : 9.0;
  const vLen = Math.hypot(safeVx, safeVy) || 1.0;
  const nx = safeVx / vLen;
  const ny = safeVy / vLen;
  const span = Math.ceil(safeRadius + 6);

  for (let dy = -span; dy <= span; dy++) {
    for (let dx = -span; dx <= span; dx++) {
      const d = Math.sqrt(dx * dx + dy * dy);
      const proj = (dx * nx + dy * ny) / (d + 0.5);
      const effR = safeRadius + 1.2 * proj;
      const val = 1.0 / (1.0 + Math.exp((d - effR) * 1.4));
      if (val > 0.01) {
        const gx = (((Math.round(cx) + dx) % cols) + cols) % cols;
        const gy = (((Math.round(cy) + dy) % rows) + rows) % rows;
        const idx = gy * cols + gx;
        if (!(field[idx] >= val)) field[idx] = val;
      }
    }
  }
}

/**
 * Computes a single SmoothLife update step via Continuous Euler or Discrete-Time integration.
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
  const { field, nextField, tapGroups, rowBase, areaInner, areaOuter, stepMode } = state;
  if (
    !Number.isFinite(state.cols) ||
    !Number.isFinite(state.rows) ||
    !Number.isFinite(areaInner) ||
    !Number.isFinite(areaOuter)
  ) {
    return { meanActivity: 0 };
  }
  const cols = Math.floor(state.cols);
  const rows = Math.floor(state.rows);
  const total = cols * rows;
  const numGroups = tapGroups.length;
  if (
    cols <= 0 ||
    rows <= 0 ||
    field.length < total ||
    nextField.length < total ||
    rowBase.length < numGroups ||
    areaInner <= 0 ||
    areaOuter <= 0
  ) {
    return { meanActivity: 0 };
  }

  const safeDt = Number.isFinite(dt) ? Math.max(0, dt) : 0.15;
  const stepCnt = Number.isFinite(state.stepCount) ? Math.floor(state.stepCount) : 0;
  let totalMass = 0;

  if (state.gliderGun && stepCnt % 75 === 0) {
    const phase = (stepCnt / 75) * 1.1;
    const gx = Math.floor(cols * 0.16);
    const gy = Math.floor(rows * (0.5 + 0.25 * Math.sin(phase)));
    injectSolitonKernel(state, gx, gy, 1.0, 0.25 * Math.cos(phase), 8.9);
  }

  for (let y = 0; y < rows; y++) {
    for (let g = 0; g < numGroups; g++) {
      rowBase[g] = ((((y + tapGroups[g].dy) % rows) + rows) % rows) * cols;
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
          const sample = field[rb + ((((x + dxs[k]) % cols) + cols) % cols)];
          if (sample > 0) {
            if (ins[k] === 1) {
              sumInner += sample;
            } else {
              sumOuter += sample;
            }
          }
        }
      }

      const m = sumInner / areaInner;
      const n = sumOuter / areaOuter;
      const sVal = transitionS(n, m, b1, b2, d1, d2, alphaM, alphaN);
      const rawCur = field[y * cols + x];
      const currentVal = rawCur > 0 ? rawCur : 0;

      let nextVal: number;
      if (stepMode === 'discrete') {
        // Discrete-time SmoothLifeL relaxation toward target state S(n, m)
        const blend = Math.min(1.0, Math.max(0.25, safeDt * 4.5));
        nextVal = currentVal + blend * (sVal - currentVal);
      } else {
        // Continuous-time SmoothLife differential Euler integration dA/dt = 2*S(n,m) - 1
        const delta = 2.0 * sVal - 1.0;
        nextVal = currentVal + safeDt * delta;
      }

      if (!Number.isFinite(nextVal)) nextVal = 0;
      if (nextVal < 0.0) nextVal = 0.0;
      else if (nextVal > 1.0) nextVal = 1.0;

      nextField[y * cols + x] = nextVal;
      totalMass += nextVal;
    }
  }

  field.set(nextField.subarray(0, total));
  state.stepCount = stepCnt + 1;
  const meanActivity = totalMass / total;
  return { meanActivity };
}

/**
 * Seeds organic continuous configurations into the SmoothLife field.
 */
export function seedSmoothLifePattern(
  state: SmoothLifeState,
  mode: SmoothLifePreset
): void {
  const { field } = state;
  if (!Number.isFinite(state.cols) || !Number.isFinite(state.rows)) return;
  const cols = Math.floor(state.cols);
  const rows = Math.floor(state.rows);
  if (cols <= 0 || rows <= 0 || field.length < cols * rows) return;
  field.fill(0);
  state.stepCount = 0;
  const midX = Math.floor(cols / 2);
  const midY = Math.floor(rows / 2);

  if (mode === 'clear') {
    return;
  }

  if (mode === 'glider' || mode === 'gliders') {
    // Central self-healing glider organism + flanking soliton gliders
    injectSolitonKernel(state, midX, midY, 1.0, -0.35, 9.1);
    injectSolitonKernel(state, Math.floor(cols * 0.25), Math.floor(rows * 0.32), 0.9, 0.45, 8.8);
    injectSolitonKernel(state, Math.floor(cols * 0.74), Math.floor(rows * 0.68), -0.9, -0.4, 8.9);
  } else if (mode === 'pulsar' || mode === 'pulsars') {
    // Pulsating heart: symmetric coupled lobes that oscillate and breathe
    const offsets = [
      [-11, -5, 8.8],
      [11, -5, 8.8],
      [0, 10, 9.0],
      [-38, 0, 8.7],
      [38, 0, 8.7]
    ];
    for (const [ox, oy, rad] of offsets) {
      injectSolitonKernel(state, midX + ox, midY + oy, -ox || 1, -oy || 1, rad);
    }
  } else if (mode === 'mitosis') {
    // Mitosis: elongated dumbbell kernels poised on the fission threshold
    const centers = [
      [Math.floor(cols * 0.35), midY],
      [Math.floor(cols * 0.65), midY]
    ];
    for (const [cx, cy] of centers) {
      for (let dy = -16; dy <= 16; dy++) {
        for (let dx = -20; dx <= 20; dx++) {
          const d1 = Math.hypot(dx + 6, dy);
          const d2 = Math.hypot(dx - 6, dy);
          const v1 = 1.0 / (1.0 + Math.exp((d1 - 8.4) * 1.4));
          const v2 = 1.0 / (1.0 + Math.exp((d2 - 8.4) * 1.4));
          const val = Math.min(1.0, v1 + v2 * 0.85);
          if (val > 0.01) {
            const gx = (((cx + dx) % cols) + cols) % cols;
            const gy = (((cy + dy) % rows) + rows) % rows;
            field[gy * cols + gx] = Math.max(field[gy * cols + gx], val);
          }
        }
      }
    }
  } else if (mode === 'labyrinth') {
    // Labyrinth: interconnected reaction-diffusion-like coral web across domain
    for (let y = 8; y < rows - 8; y++) {
      for (let x = 8; x < cols - 8; x++) {
        const wave =
          Math.sin(x * 0.18) * Math.cos(y * 0.18) +
          0.55 * Math.cos((x + y) * 0.14) +
          0.4 * Math.sin((x - y * 1.2) * 0.16);
        field[y * cols + x] = wave > -0.02 ? 1.0 : 0.0;
      }
    }
  } else if (mode === 'solitons' || mode === 'rings') {
    // Cosmic Rings: concentric annular wave shell + satellite solitons
    for (let dy = -26; dy <= 26; dy++) {
      for (let dx = -26; dx <= 26; dx++) {
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d <= 25) {
          const gx = (((midX + dx) % cols) + cols) % cols;
          const gy = (((midY + dy) % rows) + rows) % rows;
          const core = 1.0 / (1.0 + Math.exp((d - 8.8) * 1.5));
          const ring = Math.exp(-Math.pow((d - 19.0) / 4.2, 2));
          field[gy * cols + gx] = Math.min(1.0, Math.max(core, ring));
        }
      }
    }
  } else if (mode === 'chaos' || mode === 'soup') {
    // Primordial soup of dense organic clusters
    for (let b = 0; b < 6; b++) {
      const cx = Math.floor(cols * (0.2 + 0.15 * b));
      const cy = Math.floor(rows * (0.28 + 0.22 * (b % 3)));
      for (let dy = -11; dy <= 11; dy++) {
        for (let dx = -11; dx <= 11; dx++) {
          const d2 = dx * dx + dy * dy;
          if (d2 <= 121) {
            const gx = (((cx + dx) % cols) + cols) % cols;
            const gy = (((cy + dy) % rows) + rows) % rows;
            const radial = 1.0 - d2 / 140;
            field[gy * cols + gx] = Math.random() * 0.5 + radial * 0.65 > 0.42 ? 1.0 : 0.0;
          }
        }
      }
    }
  }
}

/**
 * Maps continuous values [0..1] to RGBA buffer.
 * Supports both numeric paletteId (0..3) and string names ('cyan' | 'amber' | 'plasma' | 'emerald').
 */
export function renderSmoothLifeToRgba(
  state: SmoothLifeState,
  rgbaOut: Uint8ClampedArray,
  palette: number | string = 0
): void {
  const { field } = state;
  if (!Number.isFinite(state.cols) || !Number.isFinite(state.rows)) return;
  const cols = Math.floor(state.cols);
  const rows = Math.floor(state.rows);
  if (cols <= 0 || rows <= 0) return;
  const len = Math.min(cols * rows, field.length, rgbaOut.length >>> 2);
  const palId =
    typeof palette === 'string'
      ? palette === 'amber'
        ? 1
        : palette === 'plasma'
          ? 2
          : palette === 'emerald'
            ? 3
            : 0
      : palette;

  for (let i = 0; i < len; i++) {
    const rawVal = field[i];
    const pIdx = i * 4;

    if (!(rawVal > 0.02)) {
      rgbaOut[pIdx] = 5;
      rgbaOut[pIdx + 1] = 6;
      rgbaOut[pIdx + 2] = 8;
    } else {
      const val = rawVal > 1.0 ? 1.0 : rawVal;
      // Subtle membrane edge sheen around val ~ 0.5
      const membrane = 4.0 * val * (1.0 - val);
      if (palId === 1) {
        // Amber phosphor
        rgbaOut[pIdx] = Math.min(255, Math.floor(val * 255));
        rgbaOut[pIdx + 1] = Math.min(255, Math.floor(val * 185 + membrane * 35));
        rgbaOut[pIdx + 2] = Math.min(255, Math.floor(val * 25 + membrane * 40));
      } else if (palId === 2) {
        // Plasma magenta
        rgbaOut[pIdx] = Math.min(255, Math.floor(val * 255));
        rgbaOut[pIdx + 1] = Math.min(255, Math.floor(val * 42 + membrane * 55));
        rgbaOut[pIdx + 2] = Math.min(255, Math.floor(val * 165 + membrane * 70));
      } else if (palId === 3) {
        // Bio-emerald
        rgbaOut[pIdx] = Math.min(255, Math.floor(val * 25 + membrane * 40));
        rgbaOut[pIdx + 1] = Math.min(255, Math.floor(val * 250));
        rgbaOut[pIdx + 2] = Math.min(255, Math.floor(val * 130 + membrane * 60));
      } else {
        // Electric cyan (Default)
        rgbaOut[pIdx] = Math.min(255, Math.floor(val * 18 + membrane * 50));
        rgbaOut[pIdx + 1] = Math.min(255, Math.floor(val * 240));
        rgbaOut[pIdx + 2] = Math.min(255, Math.floor(val * 255));
      }
    }
    rgbaOut[pIdx + 3] = 255;
  }
}
