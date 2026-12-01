/**
 * Greenroom Automata Lab — SmoothLife Continuous-Domain Game of Life (Stephan Rafler 2011).
 * Ground-up pure TypedArray 2D Radix-2 FFT Convolution implementation:
 * - Exact circular inner disk (M) & outer annulus (N) convolution on a 128x128 toroidal grid
 * - Zero-allocation in-place Cooley-Tukey 2D FFT with precomputed bit-reversal & twiddle tables
 * - Stephan Rafler's smooth sigmoid transition functions sigma_1, sigma_2, sigma_m (SmoothLifeL)
 * - Curated organic presets: Amoeba Colony, Glider Nuclei, Mitosis Rings, Coral Membranes
 * - Interactive membrane / ring / void brush + 4 scientific palettes
 */

import { clampFinite } from '../engine/diagnostics.ts';
import type {
  AuxCanvasHandle,
  ControlSpec,
  PointerInput,
  SandboxHostApi,
  SandboxPlugin,
} from '../engine/types.ts';

type BrushTool = 'ring' | 'blob' | 'erase';
type PaletteId = 'bio' | 'plasma' | 'microscope' | 'thermal';

const N = 128; // Must remain power-of-2 for Radix-2 FFT
const LOG2_N = 7;
const CELLS = N * N;

function packRGBA(r: number, g: number, b: number, a = 255): number {
  return ((a & 255) << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255);
}

// Precompute bit-reversal table for length-128 FFT
const BIT_REV = new Uint16Array(N);
for (let i = 0; i < N; i++) {
  let x = i;
  let rev = 0;
  for (let b = 0; b < LOG2_N; b++) {
    rev = (rev << 1) | (x & 1);
    x >>= 1;
  }
  BIT_REV[i] = rev;
}

// Precompute twiddle factors per stage for forward (-1) and inverse (+1) FFT
const TWIDDLE_COS = new Float32Array(N);
const TWIDDLE_SIN_FWD = new Float32Array(N);
const TWIDDLE_SIN_INV = new Float32Array(N);
for (let stage = 0; stage < LOG2_N; stage++) {
  const half = 1 << stage;
  const full = half << 1;
  for (let k = 0; k < half; k++) {
    const theta = (Math.PI * 2 * k) / full;
    TWIDDLE_COS[half + k] = Math.cos(theta);
    TWIDDLE_SIN_FWD[half + k] = -Math.sin(theta);
    TWIDDLE_SIN_INV[half + k] = Math.sin(theta);
  }
}

/** In-place 1D Radix-2 Cooley-Tukey FFT on length-N buffers. */
function fft1d(re: Float32Array, im: Float32Array, inverse: boolean): void {
  for (let i = 0; i < N; i++) {
    const j = BIT_REV[i];
    if (j > i) {
      const tr = re[i];
      re[i] = re[j];
      re[j] = tr;
      const ti = im[i];
      im[i] = im[j];
      im[j] = ti;
    }
  }

  const sinTbl = inverse ? TWIDDLE_SIN_INV : TWIDDLE_SIN_FWD;
  for (let half = 1; half < N; half <<= 1) {
    const full = half << 1;
    for (let base = 0; base < N; base += full) {
      for (let k = 0; k < half; k++) {
        const wr = TWIDDLE_COS[half + k];
        const wi = sinTbl[half + k];
        const i1 = base + k;
        const i2 = i1 + half;
        const r2 = re[i2];
        const im2 = im[i2];
        const tr = wr * r2 - wi * im2;
        const ti = wr * im2 + wi * r2;
        re[i2] = re[i1] - tr;
        im[i2] = im[i1] - ti;
        re[i1] += tr;
        im[i1] += ti;
      }
    }
  }

  if (inverse) {
    const invN = 1 / N;
    for (let i = 0; i < N; i++) {
      re[i] *= invN;
      im[i] *= invN;
    }
  }
}

function buildPaletteLUT(palette: PaletteId): Uint32Array {
  const lut = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    if (palette === 'bio') {
      const r = Math.round(4 + 235 * Math.pow(t, 2.6));
      const g = Math.round(10 + 245 * Math.pow(t, 0.9));
      const b = Math.round(18 + 237 * Math.pow(t, 0.62));
      lut[i] = packRGBA(Math.min(255, r), Math.min(255, g), Math.min(255, b));
    } else if (palette === 'plasma') {
      const r = Math.round(8 + 247 * Math.pow(t, 0.85));
      const g = Math.round(6 + 225 * Math.pow(t, 2.2));
      const b = Math.round(24 + 215 * Math.sin(t * Math.PI * 0.92));
      lut[i] = packRGBA(Math.min(255, r), Math.min(255, g), Math.min(255, b));
    } else if (palette === 'microscope') {
      const r = Math.round(6 + 210 * Math.pow(t, 1.8));
      const g = Math.round(14 + 241 * Math.pow(t, 0.72));
      const b = Math.round(10 + 135 * Math.pow(t, 1.4));
      lut[i] = packRGBA(Math.min(255, r), Math.min(255, g), Math.min(255, b));
    } else {
      // thermal
      const r = Math.round(Math.min(255, t * 440));
      const g = Math.round(Math.max(0, Math.min(255, (t - 0.32) * 380)));
      const b = Math.round(Math.max(0, Math.min(255, (t - 0.7) * 850 + (1 - t) * 45)));
      lut[i] = packRGBA(r, g, b);
    }
  }
  return lut;
}

function sigma1(x: number, a: number, alpha: number): number {
  const safeAlpha = alpha > 0.0005 ? alpha : 0.0005;
  const z = -((x - a) * 4) / safeAlpha;
  if (z > 30) return 0;
  if (z < -30) return 1;
  return 1 / (1 + Math.exp(z));
}

function sigma2(x: number, a: number, b: number, alpha: number): number {
  return sigma1(x, a, alpha) * (1 - sigma1(x, b, alpha));
}

function sigmaM(x: number, y: number, m: number, alphaM: number): number {
  const s = sigma1(m, 0.5, alphaM);
  return x * (1 - s) + y * s;
}

const SMOOTHLIFE_CONTROLS: readonly ControlSpec[] = [
  {
    kind: 'readout',
    id: 'telemetry',
    columns: 3,
    items: [
      { id: 'step', label: { tr: 'ADIM', en: 'STEP' }, value: '0', tone: 'cyan' },
      { id: 'mass', label: { tr: 'BİYOKÜTLE', en: 'BIOMASS' }, value: '0.0%', tone: 'lime' },
      { id: 'radii', label: { tr: 'HALKA', en: 'ANNULUS' }, value: '3.5/10.5', tone: 'yellow' },
    ],
  },
  {
    kind: 'preset',
    id: 'preset',
    label: { tr: 'ORGANİZMA PRESETLERİ', en: 'ORGANISM PRESETS' },
    activeId: 'amoeba',
    columns: 2,
    options: [
      { id: 'amoeba', label: { tr: 'AMİP KOLONİSİ', en: 'AMOEBA COLONY' } },
      { id: 'gliders', label: { tr: 'YÜZÜCÜ ÇEKİRDEK', en: 'GLIDER NUCLEI' } },
      { id: 'mitosis', label: { tr: 'MİTOZ BÖLÜNME', en: 'MITOSIS RINGS' } },
      { id: 'coral', label: { tr: 'MERCAN ZARI', en: 'CORAL MEMBRANE' } },
    ],
  },
  {
    kind: 'select',
    id: 'brush',
    label: { tr: 'FIRÇA ARACI', en: 'BRUSH TOOL' },
    value: 'ring',
    options: [
      { value: 'ring', label: { tr: '⭕ Amip Halkası Ekle', en: '⭕ Stamp Amoeba Ring' } },
      { value: 'blob', label: { tr: '💧 Yoğun Çekirdek Çiz', en: '💧 Paint Dense Blob' } },
      { value: 'erase', label: { tr: '🧹 Boşluk Oy', en: '🧹 Carve Void' } },
    ],
  },
  {
    kind: 'slider',
    id: 'innerRadius',
    label: { tr: 'İÇ YARIÇAP (r_i)', en: 'INNER RADIUS (r_i)' },
    min: 2.0,
    max: 6.0,
    step: 0.5,
    value: 3.5,
    precision: 1,
  },
  {
    kind: 'slider',
    id: 'dtStep',
    label: { tr: 'ZAMAN ADIMI (dt)', en: 'TIME STEP (dt)' },
    min: 0.04,
    max: 0.3,
    step: 0.01,
    value: 0.14,
    precision: 2,
  },
  {
    kind: 'slider',
    id: 'b1',
    label: { tr: 'DOĞUM ALT (b1)', en: 'BIRTH LOW (b1)' },
    min: 0.15,
    max: 0.4,
    step: 0.005,
    value: 0.278,
    precision: 3,
  },
  {
    kind: 'slider',
    id: 'b2',
    label: { tr: 'DOĞUM ÜST (b2)', en: 'BIRTH HIGH (b2)' },
    min: 0.25,
    max: 0.55,
    step: 0.005,
    value: 0.365,
    precision: 3,
  },
  {
    kind: 'slider',
    id: 'd1',
    label: { tr: 'YAŞAM ALT (d1)', en: 'SURVIVE LOW (d1)' },
    min: 0.15,
    max: 0.45,
    step: 0.005,
    value: 0.267,
    precision: 3,
  },
  {
    kind: 'slider',
    id: 'd2',
    label: { tr: 'YAŞAM ÜST (d2)', en: 'SURVIVE HIGH (d2)' },
    min: 0.3,
    max: 0.65,
    step: 0.005,
    value: 0.445,
    precision: 3,
  },
  {
    kind: 'select',
    id: 'palette',
    label: { tr: 'MİKROSKOP PALETİ', en: 'MICROSCOPE PALETTE' },
    value: 'bio',
    options: [
      { value: 'bio', label: { tr: 'Derin Biyo-Cam', en: 'Deep Bio-Cyan' } },
      { value: 'plasma', label: { tr: 'Plazma Moru', en: 'Plasma Violet' } },
      { value: 'microscope', label: { tr: 'Faz Kontrast', en: 'Phase Contrast' } },
      { value: 'thermal', label: { tr: 'Termal Spektrum', en: 'Thermal Spectrum' } },
    ],
  },
  {
    kind: 'button',
    id: 'injectColony',
    label: { tr: '🧬 YENİ HALKA TOHUMLA', en: '🧬 SEED NEW RINGS' },
    variant: 'primary',
  },
  {
    kind: 'button',
    id: 'clearField',
    label: { tr: '🧹 ALANI TEMİZLE', en: '🧹 CLEAR FIELD' },
    variant: 'danger',
  },
];

const smoothlifePlugin: SandboxPlugin = {
  slug: 'smoothlife',
  backend: 'canvas2d',
  hudTitle: { tr: 'SMOOTHLIFE SÜREKLİ HUD', en: 'SMOOTHLIFE CONTINUOUS HUD' },
  tip: {
    tr: '💡 İPUCU: Tuvalde sürükleyerek yeni organik amip halkaları ekleyin; Shift+sürükle siler.',
    en: '💡 TIP: Click or drag to paint self-healing amoeba rings; Shift-drag carves voids.',
  },
  accentColor: '#00f0ff',
  controls: SMOOTHLIFE_CONTROLS,
  cursor: 'crosshair',
  maxDpr: 2,
  maxDt: 0.05,
  showTransport: true,
  showAudioToggle: false,

  create(host: SandboxHostApi) {
    // Primary continuous field [0..1]
    const field = new Float32Array(CELLS);

    // Preallocated 2D FFT scratch buffers (zero per-frame heap allocations)
    const stateRe = new Float32Array(CELLS);
    const stateIm = new Float32Array(CELLS);
    const kMRe = new Float32Array(CELLS);
    const kMIm = new Float32Array(CELLS);
    const kNRe = new Float32Array(CELLS);
    const kNIm = new Float32Array(CELLS);
    const convMRe = new Float32Array(CELLS);
    const convMIm = new Float32Array(CELLS);
    const convNRe = new Float32Array(CELLS);
    const convNIm = new Float32Array(CELLS);

    // 1D reusable row/column line scratch buffers
    const lineRe = new Float32Array(N);
    const lineIm = new Float32Array(N);

    const aux: AuxCanvasHandle | null = host.createAuxCanvas(N, N);
    const imgData: ImageData | null = aux ? aux.ctx.createImageData(N, N) : null;
    const pixels: Uint32Array | null = imgData ? new Uint32Array(imgData.data.buffer) : null;

    let width = Math.max(0, host.getSize().width || 0);
    let height = Math.max(0, host.getSize().height || 0);

    // Rafler (2011) SmoothLifeL parameters
    let ri = 3.5;
    let ra = ri * 3.0;
    let b1 = 0.278;
    let b2 = 0.365;
    let d1 = 0.267;
    let d2 = 0.445;
    const alphaN = 0.028;
    const alphaM = 0.147;
    let dtStep = 0.14;

    let brush: BrushTool = 'ring';
    let paletteId: PaletteId = 'bio';
    let lut = buildPaletteLUT(paletteId);
    let stepCount = 0;
    let lastReadoutTime = -1;
    let pointer: PointerInput = { ...host.getPointer() };

    function fft2d(re: Float32Array, im: Float32Array, inverse: boolean): void {
      // Transform all rows
      for (let y = 0; y < N; y++) {
        const off = y * N;
        for (let x = 0; x < N; x++) {
          lineRe[x] = re[off + x];
          lineIm[x] = im[off + x];
        }
        fft1d(lineRe, lineIm, inverse);
        for (let x = 0; x < N; x++) {
          re[off + x] = lineRe[x];
          im[off + x] = lineIm[x];
        }
      }
      // Transform all columns
      for (let x = 0; x < N; x++) {
        for (let y = 0; y < N; y++) {
          const idx = y * N + x;
          lineRe[y] = re[idx];
          lineIm[y] = im[idx];
        }
        fft1d(lineRe, lineIm, inverse);
        for (let y = 0; y < N; y++) {
          const idx = y * N + x;
          re[idx] = lineRe[y];
          im[idx] = lineIm[y];
        }
      }
    }

    function rebuildKernels(): void {
      ra = ri * 3.0;
      kMRe.fill(0);
      kMIm.fill(0);
      kNRe.fill(0);
      kNIm.fill(0);

      let sumM = 0;
      let sumN = 0;

      for (let y = 0; y < N; y++) {
        const dy = y <= N / 2 ? y : y - N;
        const rowOff = y * N;
        for (let x = 0; x < N; x++) {
          const dx = x <= N / 2 ? x : x - N;
          const r = Math.hypot(dx, dy);

          // Anti-aliased inner disk [0 .. ri]
          const wM = Math.max(0, Math.min(1, ri + 0.5 - r));
          // Anti-aliased outer annulus [ri .. ra]
          const wN = Math.max(0, Math.min(1, r - (ri - 0.5))) * Math.max(0, Math.min(1, ra + 0.5 - r));

          kMRe[rowOff + x] = wM;
          kNRe[rowOff + x] = wN;
          sumM += wM;
          sumN += wN;
        }
      }

      const invM = sumM > 0 ? 1 / sumM : 1;
      const invN = sumN > 0 ? 1 / sumN : 1;
      for (let i = 0; i < CELLS; i++) {
        kMRe[i] *= invM;
        kNRe[i] *= invN;
      }

      // Pre-transform kernels into frequency domain
      fft2d(kMRe, kMIm, false);
      fft2d(kNRe, kNIm, false);
      host.setReadout('radii', `${ri.toFixed(1)}/${ra.toFixed(1)}`, 'yellow');
    }

    function paintOrganism(cx: number, cy: number, radius: number, kind: BrushTool): void {
      const rInt = Math.ceil(radius + 3);
      for (let dy = -rInt; dy <= rInt; dy++) {
        const y = ((Math.round(cy + dy) % N) + N) % N;
        const rowOff = y * N;
        for (let dx = -rInt; dx <= rInt; dx++) {
          const x = ((Math.round(cx + dx) % N) + N) % N;
          const d = Math.hypot(dx, dy);
          if (d <= radius + 2) {
            const idx = rowOff + x;
            if (kind === 'erase') {
              const cut = Math.max(0, Math.min(1, (d - (radius - 1)) / 2));
              field[idx] *= cut;
            } else if (kind === 'blob') {
              // Filled colony disc with tapered core so outer annulus stays inside [d1, d2]
              const outer = Math.max(0, Math.min(1, radius + 0.6 - d));
              const coreMod = d < radius * 0.42 ? 0.52 + 0.48 * (d / (radius * 0.42)) : 1.0;
              const val = outer * coreMod;
              field[idx] = Math.max(field[idx], val);
            } else {
              // Annulus-matched SmoothLife organism (outer radius ~ ra, cavity ~ ri)
              // with subtle azimuthal asymmetry to spark motility & division
              const ang = Math.atan2(dy, dx);
              const effR = radius * (1 + 0.05 * Math.cos(ang));
              const innerR = effR * 0.32;
              const outer = Math.max(0, Math.min(1, effR + 0.5 - d));
              const inner = Math.max(0, Math.min(1, d - (innerR - 0.5)));
              const val = outer * inner;
              field[idx] = Math.max(field[idx], val);
            }
          }
        }
      }
    }

    function seedColony(preset: string): void {
      field.fill(0);
      stepCount = 0;

      if (preset === 'gliders') {
        // Seed asymmetric crescent nuclei matched to (ri, ra) that evolve into swimming SmoothLife gliders
        const spots = [
          [32, 36], [90, 34], [60, 80], [100, 94], [28, 96],
        ];
        for (const [cx, cy] of spots) {
          paintOrganism(cx, cy, ri * 3.0, 'blob');
          // Carve off-center notch to break radial symmetry without starving the annulus
          paintOrganism(cx + ri * 2.1, cy - ri * 0.45, ri * 0.9, 'erase');
        }
      } else if (preset === 'mitosis') {
        const count = 6;
        for (let k = 0; k < count; k++) {
          const ang = (k / count) * Math.PI * 2;
          const dist = 34 + (k % 2) * 10;
          paintOrganism(N * 0.5 + Math.cos(ang) * dist, N * 0.5 + Math.sin(ang) * dist, ri * 3.0, 'ring');
        }
      } else if (preset === 'coral') {
        // Seed noisy band in center for Turing/coral filament expansion
        for (let y = 26; y < N - 26; y++) {
          for (let x = 26; x < N - 26; x++) {
            const d = Math.hypot(x - N * 0.5, y - N * 0.5);
            if (d < 36 && Math.random() < 0.28) {
              paintOrganism(x, y, ri * 1.1, 'blob');
            }
          }
        }
      } else {
        // Classic amoeba colony matched to Rafler SmoothLifeL (ri, ra = 3*ri)
        const rings = [
          [34, 36, ri * 3.0],
          [92, 40, ri * 3.05],
          [64, 78, ri * 3.0],
          [32, 96, ri * 2.95],
          [96, 94, ri * 3.0],
        ];
        for (const [cx, cy, r] of rings) {
          paintOrganism(cx, cy, r, 'ring');
        }
      }
      updateTelemetry(true, 0);
    }

    function applyPreset(presetId: string): void {
      if (presetId === 'amoeba') {
        ri = 3.5; b1 = 0.278; b2 = 0.365; d1 = 0.267; d2 = 0.445; dtStep = 0.14;
      } else if (presetId === 'gliders') {
        ri = 4.0; b1 = 0.257; b2 = 0.336; d1 = 0.365; d2 = 0.549; dtStep = 0.12;
      } else if (presetId === 'mitosis') {
        ri = 3.5; b1 = 0.265; b2 = 0.385; d1 = 0.275; d2 = 0.465; dtStep = 0.14;
      } else if (presetId === 'coral') {
        ri = 3.0; b1 = 0.295; b2 = 0.415; d1 = 0.245; d2 = 0.435; dtStep = 0.16;
      } else {
        return;
      }

      host.setParam('innerRadius', ri);
      host.setParam('b1', b1);
      host.setParam('b2', b2);
      host.setParam('d1', d1);
      host.setParam('d2', d2);
      host.setParam('dtStep', dtStep);
      rebuildKernels();
      seedColony(presetId);
    }

    function computeBiomassPct(): number {
      let sum = 0;
      for (let i = 0; i < CELLS; i++) sum += field[i];
      return (sum / CELLS) * 100;
    }

    function updateTelemetry(force = false, elapsed = 0): void {
      if (!force && elapsed - lastReadoutTime < 0.15) return;
      lastReadoutTime = elapsed;
      host.setReadout('step', String(stepCount), 'cyan');
      host.setReadout('mass', `${computeBiomassPct().toFixed(1)}%`, 'lime');
      host.setReadout('radii', `${ri.toFixed(1)}/${ra.toFixed(1)}`, 'yellow');
    }

    function stepSimulation(): void {
      // 1. Copy current real field into complex buffer and run forward 2D FFT
      for (let i = 0; i < CELLS; i++) {
        stateRe[i] = field[i];
        stateIm[i] = 0;
      }
      fft2d(stateRe, stateIm, false);

      // 2. Frequency-domain complex multiplication for inner disk (M) & outer annulus (N)
      for (let i = 0; i < CELLS; i++) {
        const sr = stateRe[i];
        const si = stateIm[i];

        const mr = kMRe[i];
        const mi = kMIm[i];
        convMRe[i] = sr * mr - si * mi;
        convMIm[i] = sr * mi + si * mr;

        const nr = kNRe[i];
        const ni = kNIm[i];
        convNRe[i] = sr * nr - si * ni;
        convNIm[i] = sr * ni + si * nr;
      }

      // 3. Inverse 2D FFT to obtain local fill fractions M(x,y) and N(x,y)
      fft2d(convMRe, convMIm, true);
      fft2d(convNRe, convNIm, true);

      // 4. Apply SmoothLifeL sigmoid transition & Euler time integration
      for (let i = 0; i < CELLS; i++) {
        const m = convMRe[i];
        const n = convNRe[i];
        const lo = sigmaM(b1, d1, m, alphaM);
        const hi = sigmaM(b2, d2, m, alphaM);
        const s = sigma2(n, lo, hi, alphaN);
        let next = field[i] + dtStep * (2 * s - 1);
        if (!Number.isFinite(next) || next < 0) next = 0;
        else if (next > 1) next = 1;
        field[i] = next;
      }

      stepCount++;
    }

    function paintFromPointer(p: PointerInput): void {
      if (width <= 0 || height <= 0) return;
      const gx = clampFinite(p.u, 0, 0.9999, 0.5) * N;
      const gy = clampFinite(p.v, 0, 0.9999, 0.5) * N;
      const effectiveBrush: BrushTool = p.shiftKey ? 'erase' : brush;
      paintOrganism(gx, gy, effectiveBrush === 'erase' ? ri * 2.2 : ri * 3.0, effectiveBrush);
      updateTelemetry(true, 0);
    }

    rebuildKernels();
    seedColony('amoeba');

    return {
      resize(next) {
        const w = clampFinite(next.width, 0, 8192, 0);
        const h = clampFinite(next.height, 0, 8192, 0);
        if (w > 0 && h > 0) {
          width = w;
          height = h;
        }
      },

      onControl(id, value) {
        switch (id) {
          case 'brush': {
            const raw = String(value);
            if (raw === 'ring' || raw === 'blob' || raw === 'erase') {
              brush = raw;
            }
            break;
          }
          case 'innerRadius': {
            const nextRi = clampFinite(value, 2.0, 6.0, 3.5);
            if (Math.abs(nextRi - ri) > 0.01) {
              ri = nextRi;
              rebuildKernels();
            }
            break;
          }
          case 'dtStep':
            dtStep = clampFinite(value, 0.04, 0.3, 0.14);
            break;
          case 'b1':
            b1 = clampFinite(value, 0.15, 0.4, 0.278);
            break;
          case 'b2':
            b2 = clampFinite(value, 0.25, 0.55, 0.365);
            break;
          case 'd1':
            d1 = clampFinite(value, 0.15, 0.45, 0.267);
            break;
          case 'd2':
            d2 = clampFinite(value, 0.3, 0.65, 0.445);
            break;
          case 'palette': {
            const raw = String(value);
            if (raw === 'bio' || raw === 'plasma' || raw === 'microscope' || raw === 'thermal') {
              paletteId = raw;
              lut = buildPaletteLUT(paletteId);
            }
            break;
          }
        }
      },

      onPreset(controlId, presetId) {
        if (controlId === 'preset') {
          applyPreset(presetId);
        }
      },

      onAction(id) {
        if (id === 'injectColony') {
          for (let k = 0; k < 3; k++) {
            paintOrganism(
              18 + Math.random() * (N - 36),
              18 + Math.random() * (N - 36),
              ri * 3.0,
              'ring'
            );
          }
          updateTelemetry(true, 0);
        } else if (id === 'clearField') {
          field.fill(0);
          stepCount = 0;
          updateTelemetry(true, 0);
        }
      },

      onReset() {
        applyPreset('amoeba');
      },

      onPointerDown(p) {
        pointer = p;
        paintFromPointer(p);
      },

      onPointerMove(p) {
        pointer = p;
        if (p.down) {
          paintFromPointer(p);
        }
      },

      onPointerUp(p) {
        pointer = p;
      },

      onPointerLeave(p) {
        pointer = p;
      },

      onKeyDown(k) {
        if (k.code === 'Space') {
          k.preventDefault();
          host.setPaused(!host.isPaused());
        } else if (k.key === 'r' || k.key === 'R') {
          seedColony('amoeba');
        } else if (k.key === 'c' || k.key === 'C') {
          field.fill(0);
          stepCount = 0;
          updateTelemetry(true, 0);
        }
      },

      update(_dt, elapsed) {
        stepSimulation();
        updateTelemetry(host.isPaused(), elapsed);
      },

      render() {
        const ctx = host.ctx2d;
        if (!ctx || width <= 0 || height <= 0) return;

        if (aux && imgData && pixels) {
          for (let i = 0; i < CELLS; i++) {
            const v = Math.max(0, Math.min(255, (field[i] * 255) | 0));
            pixels[i] = lut[v];
          }
          aux.ctx.putImageData(imgData, 0, 0);
          ctx.imageSmoothingEnabled = true;
          ctx.drawImage(aux.canvas, 0, 0, width, height);
        } else {
          ctx.fillStyle = '#040a12';
          ctx.fillRect(0, 0, width, height);
        }

        // Brush cursor ring preview
        if (pointer.inside) {
          const brushGridR = pointer.shiftKey || brush === 'erase' ? ri * 2.2 : ri * 3.0;
          const pxR = (brushGridR / N) * Math.min(width, height);
          ctx.beginPath();
          ctx.arc(pointer.x, pointer.y, Math.max(8, pxR), 0, Math.PI * 2);
          ctx.strokeStyle = pointer.shiftKey || brush === 'erase' ? '#ff2a85' : '#00f0ff';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      },

      dispose() {
        field.fill(0);
      },
    };
  },
};

export default smoothlifePlugin;
