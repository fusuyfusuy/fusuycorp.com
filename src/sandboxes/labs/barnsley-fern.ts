/**
 * Greenroom Chaos Lab — Barnsley Fern & IFS Fractal Studio.
 * Ground-up pure TypedArray Iterated Function System (IFS) chaos-game engine:
 * - 7 affine IFS presets: Barnsley Fern, Cyclosorus, Culcita, Fishbone,
 *   Sierpinski Gasket, Maple Leaf, and Golden Spiral
 * - Progressive high-density Uint32Array + Float32Array accumulation raster
 * - HDR log-density tone mapping with 256-entry precomputed RGBA LUTs
 * - Direct ImageData / Uint32Array blitting via managed AuxCanvas (zero per-frame GC)
 * - Wheel zoom (cursor-anchored), pointer pan, and live affine perturbation controls
 */

import { clampFinite } from '../engine/diagnostics.ts';
import type {
  CanvasSize,
  ControlSpec,
  PointerInput,
  SandboxHostApi,
  SandboxPlugin,
  WheelInput,
} from '../engine/types.ts';

type FernPresetId =
  | 'barnsley'
  | 'cyclosorus'
  | 'culcita'
  | 'fishbone'
  | 'sierpinski'
  | 'maple'
  | 'spiral';

type PaletteId = 'chlorophyll' | 'cyber' | 'infrared' | 'gold' | 'spectral';

/** Affine map: x' = a*x + b*y + e, y' = c*x + d*y + f, probability weight p. */
interface AffineRule {
  readonly a: number;
  readonly b: number;
  readonly c: number;
  readonly d: number;
  readonly e: number;
  readonly f: number;
  readonly p: number;
  readonly role: 'stem' | 'frond' | 'left' | 'right';
}

interface FernPreset {
  readonly id: FernPresetId;
  readonly cx: number;
  readonly cy: number;
  readonly spanY: number;
  readonly rules: readonly AffineRule[];
}

const PRESETS: Record<FernPresetId, FernPreset> = {
  barnsley: {
    id: 'barnsley',
    cx: 0.0,
    cy: 5.0,
    spanY: 10.6,
    rules: [
      { a: 0.0, b: 0.0, c: 0.0, d: 0.16, e: 0.0, f: 0.0, p: 0.01, role: 'stem' },
      { a: 0.85, b: 0.04, c: -0.04, d: 0.85, e: 0.0, f: 1.6, p: 0.85, role: 'frond' },
      { a: 0.2, b: -0.26, c: 0.23, d: 0.22, e: 0.0, f: 1.6, p: 0.07, role: 'left' },
      { a: -0.15, b: 0.28, c: 0.26, d: 0.24, e: 0.0, f: 0.44, p: 0.07, role: 'right' },
    ],
  },
  cyclosorus: {
    id: 'cyclosorus',
    cx: 0.0,
    cy: 3.6,
    spanY: 7.6,
    rules: [
      { a: 0.0, b: 0.0, c: 0.0, d: 0.25, e: 0.0, f: -0.4, p: 0.02, role: 'stem' },
      { a: 0.95, b: 0.005, c: -0.005, d: 0.93, e: -0.002, f: 0.5, p: 0.84, role: 'frond' },
      { a: 0.035, b: -0.2, c: 0.16, d: 0.04, e: -0.09, f: 0.02, p: 0.07, role: 'left' },
      { a: -0.04, b: 0.2, c: 0.16, d: 0.04, e: 0.083, f: 0.12, p: 0.07, role: 'right' },
    ],
  },
  culcita: {
    id: 'culcita',
    cx: 0.0,
    cy: 4.8,
    spanY: 10.2,
    rules: [
      { a: 0.0, b: 0.0, c: 0.0, d: 0.25, e: 0.0, f: -0.14, p: 0.02, role: 'stem' },
      { a: 0.85, b: 0.02, c: -0.02, d: 0.83, e: 0.0, f: 1.0, p: 0.84, role: 'frond' },
      { a: 0.09, b: -0.28, c: 0.3, d: 0.11, e: 0.0, f: 0.6, p: 0.07, role: 'left' },
      { a: -0.09, b: 0.28, c: 0.3, d: 0.09, e: 0.0, f: 0.7, p: 0.07, role: 'right' },
    ],
  },
  fishbone: {
    id: 'fishbone',
    cx: 0.0,
    cy: 5.0,
    spanY: 10.6,
    rules: [
      { a: 0.0, b: 0.0, c: 0.0, d: 0.25, e: 0.0, f: -0.4, p: 0.02, role: 'stem' },
      { a: 0.95, b: 0.002, c: -0.002, d: 0.93, e: -0.002, f: 0.5, p: 0.84, role: 'frond' },
      { a: 0.035, b: -0.11, c: 0.27, d: 0.01, e: -0.05, f: 0.005, p: 0.07, role: 'left' },
      { a: -0.04, b: 0.11, c: 0.27, d: 0.01, e: 0.047, f: 0.06, p: 0.07, role: 'right' },
    ],
  },
  sierpinski: {
    id: 'sierpinski',
    cx: 0.5,
    cy: 0.44,
    spanY: 1.08,
    rules: [
      { a: 0.5, b: 0.0, c: 0.0, d: 0.5, e: 0.0, f: 0.0, p: 0.3333, role: 'left' },
      { a: 0.5, b: 0.0, c: 0.0, d: 0.5, e: 0.5, f: 0.0, p: 0.3333, role: 'right' },
      { a: 0.5, b: 0.0, c: 0.0, d: 0.5, e: 0.25, f: 0.4330127, p: 0.3334, role: 'frond' },
    ],
  },
  maple: {
    id: 'maple',
    cx: 0.0,
    cy: 0.1,
    spanY: 2.35,
    rules: [
      { a: 0.14, b: 0.01, c: 0.0, d: 0.51, e: -0.08, f: -1.31, p: 0.1, role: 'stem' },
      { a: 0.43, b: 0.52, c: -0.45, d: 0.5, e: 1.49, f: -0.75, p: 0.35, role: 'right' },
      { a: 0.45, b: -0.49, c: 0.47, d: 0.47, e: -1.62, f: -0.74, p: 0.35, role: 'left' },
      { a: 0.49, b: 0.0, c: 0.0, d: 0.51, e: 0.02, f: 1.62, p: 0.2, role: 'frond' },
    ],
  },
  spiral: {
    id: 'spiral',
    cx: 0.0,
    cy: 0.0,
    spanY: 3.1,
    rules: [
      { a: 0.787879, b: -0.424242, c: 0.242424, d: 0.859848, e: 1.758647, f: 1.408065, p: 0.895, role: 'frond' },
      { a: -0.121212, b: 0.257576, c: 0.151515, d: 0.05303, e: -6.721654, f: 1.377236, p: 0.0525, role: 'left' },
      { a: 0.181818, b: -0.136364, c: 0.090909, d: 0.181818, e: 6.086107, f: 1.568035, p: 0.0525, role: 'right' },
    ],
  },
};

const PRESET_ORDER: readonly FernPresetId[] = [
  'barnsley',
  'cyclosorus',
  'culcita',
  'fishbone',
  'sierpinski',
  'maple',
  'spiral',
];

const VALID_PRESETS = new Set<FernPresetId>(PRESET_ORDER);
const VALID_PALETTES = new Set<PaletteId>(['chlorophyll', 'cyber', 'infrared', 'gold', 'spectral']);

function packRgba(r: number, g: number, b: number, a = 255): number {
  return ((a & 255) << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function buildPaletteLut(palette: PaletteId): Uint32Array {
  const lut = new Uint32Array(256);
  const stops: Record<PaletteId, ReadonlyArray<readonly [number, number, number, number]>> = {
    chlorophyll: [
      [0.0, 5, 7, 10],
      [0.14, 10, 44, 24],
      [0.42, 34, 165, 76],
      [0.74, 163, 230, 53],
      [1.0, 242, 255, 210],
    ],
    cyber: [
      [0.0, 5, 6, 12],
      [0.16, 12, 35, 88],
      [0.48, 0, 180, 220],
      [0.8, 0, 240, 255],
      [1.0, 224, 252, 255],
    ],
    infrared: [
      [0.0, 6, 5, 10],
      [0.2, 78, 12, 68],
      [0.5, 255, 42, 133],
      [0.82, 255, 214, 30],
      [1.0, 255, 252, 235],
    ],
    gold: [
      [0.0, 6, 6, 8],
      [0.2, 62, 42, 12],
      [0.52, 198, 134, 22],
      [0.84, 255, 230, 75],
      [1.0, 255, 250, 225],
    ],
    spectral: [
      [0.0, 5, 6, 10],
      [0.22, 0, 195, 220],
      [0.5, 163, 230, 53],
      [0.76, 255, 215, 20],
      [1.0, 255, 85, 165],
    ],
  };

  const ramp = stops[palette];
  lut[0] = packRgba(5, 6, 8, 255);
  for (let i = 1; i < 256; i++) {
    const t = i / 255;
    let lo = ramp[0];
    let hi = ramp[ramp.length - 1];
    for (let s = 0; s < ramp.length - 1; s++) {
      if (t >= ramp[s][0] && t <= ramp[s + 1][0]) {
        lo = ramp[s];
        hi = ramp[s + 1];
        break;
      }
    }
    const span = Math.max(1e-6, hi[0] - lo[0]);
    const f = Math.min(1, Math.max(0, (t - lo[0]) / span));
    const r = Math.round(lerp(lo[1], hi[1], f));
    const g = Math.round(lerp(lo[2], hi[2], f));
    const b = Math.round(lerp(lo[3], hi[3], f));
    lut[i] = packRgba(r, g, b, 255);
  }
  return lut;
}

const PALETTE_LUTS: Record<PaletteId, Uint32Array> = {
  chlorophyll: buildPaletteLut('chlorophyll'),
  cyber: buildPaletteLut('cyber'),
  infrared: buildPaletteLut('infrared'),
  gold: buildPaletteLut('gold'),
  spectral: buildPaletteLut('spectral'),
};

const FERN_CONTROLS: readonly ControlSpec[] = [
  {
    kind: 'readout',
    id: 'telemetry',
    columns: 3,
    items: [
      { id: 'points', label: { tr: 'NOKTA', en: 'POINTS' }, value: '0', tone: 'lime' },
      { id: 'zoom', label: { tr: 'YAKINLAŞMA', en: 'ZOOM' }, value: '1.0x', tone: 'cyan' },
      { id: 'peak', label: { tr: 'PİK YOĞUNLUK', en: 'PEAK DENS' }, value: '0', tone: 'yellow' },
    ],
  },
  {
    kind: 'preset',
    id: 'preset',
    label: { tr: 'IFS FRAKTAL TÜRLERİ', en: 'IFS FRACTAL PRESETS' },
    activeId: 'barnsley',
    columns: 2,
    options: [
      { id: 'barnsley', label: { tr: 'BARNSLEY EĞRELTİ', en: 'BARNSLEY FERN' }, accent: '#a3e635' },
      { id: 'cyclosorus', label: { tr: 'CYCLOSORUS', en: 'CYCLOSORUS' } },
      { id: 'culcita', label: { tr: 'CULCITA', en: 'CULCITA' } },
      { id: 'fishbone', label: { tr: 'BALIK KILÇIĞI', en: 'FISHBONE' } },
      { id: 'sierpinski', label: { tr: 'SIERPINSKI', en: 'SIERPINSKI' } },
      { id: 'maple', label: { tr: 'AKÇAAĞAÇ', en: 'MAPLE LEAF' } },
      { id: 'spiral', label: { tr: 'ALTIN SPİRAL', en: 'SPIRAL VORTEX' } },
    ],
  },
  {
    kind: 'select',
    id: 'palette',
    label: { tr: 'HDR RENK HARİTASI', en: 'HDR COLOR RAMP' },
    value: 'chlorophyll',
    options: [
      { value: 'chlorophyll', label: { tr: 'Klorofil Neon', en: 'Chlorophyll Neon' } },
      { value: 'cyber', label: { tr: 'Siber Siyan', en: 'Cyber Cyan' } },
      { value: 'infrared', label: { tr: 'Kızılötesi Termal', en: 'Infrared Thermal' } },
      { value: 'gold', label: { tr: 'Altın Mürekkep', en: 'Gold Ink' } },
      { value: 'spectral', label: { tr: 'Spektral Dalga', en: 'Spectral Branch' } },
    ],
  },
  {
    kind: 'slider',
    id: 'ptsPerFrame',
    label: { tr: 'NOKTA / KARE', en: 'POINTS / FRAME' },
    min: 5000,
    max: 60000,
    step: 2500,
    value: 25000,
  },
  {
    kind: 'slider',
    id: 'curl',
    label: { tr: 'AFİN KIVRIM (CURL)', en: 'AFFINE CURL' },
    min: -0.22,
    max: 0.22,
    step: 0.005,
    value: 0,
    precision: 3,
  },
  {
    kind: 'slider',
    id: 'spread',
    label: { tr: 'YAPRAK AÇILIMI', en: 'FROND SPREAD' },
    min: 0.65,
    max: 1.35,
    step: 0.01,
    value: 1.0,
    precision: 2,
  },
  {
    kind: 'slider',
    id: 'jitter',
    label: { tr: 'STOKASTİK SAPMA', en: 'AFFINE JITTER' },
    min: 0,
    max: 0.05,
    step: 0.002,
    value: 0,
    precision: 3,
  },
  {
    kind: 'slider',
    id: 'exposure',
    label: { tr: 'HDR POZLAMA', en: 'HDR EXPOSURE' },
    min: 0.4,
    max: 3.0,
    step: 0.05,
    value: 1.35,
    precision: 2,
  },
  {
    kind: 'button',
    id: 'resetView',
    label: { tr: '🎯 KAMERAYI SIFIRLA', en: '🎯 RESET VIEW' },
    variant: 'default',
  },
  {
    kind: 'button',
    id: 'clearBuffer',
    label: { tr: '🧹 TAMPONU TEMİZLE', en: '🧹 CLEAR BUFFER' },
    variant: 'accent',
  },
];

function formatCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(Math.floor(n));
}

const barnsleyFernPlugin: SandboxPlugin = {
  slug: 'barnsley-fern',
  backend: 'canvas2d',
  hudTitle: { tr: 'IFS FRAKTAL STÜDYOSU', en: 'IFS FRACTAL STUDIO' },
  tip: {
    tr: '💡 İPUCU: Tekerlek ile imlece yakınlaşın, sürükleyerek gezinin. 1-7 tuşları tür değiştirir.',
    en: '💡 TIP: Scroll to zoom at cursor, drag to pan. Keys 1-7 switch IFS fractal presets.',
  },
  accentColor: '#a3e635',
  controls: FERN_CONTROLS,
  cursor: 'grab',
  maxDpr: 2,
  maxDt: 0.05,
  showTransport: true,
  showAudioToggle: false,

  create(host: SandboxHostApi) {
    let stageW = Math.max(0, host.getSize().width);
    let stageH = Math.max(0, host.getSize().height);

    let presetId: FernPresetId = 'barnsley';
    let paletteId: PaletteId = 'chlorophyll';
    let ptsPerFrame = 25000;
    let curl = 0;
    let spread = 1.0;
    let jitter = 0;
    let exposure = 1.35;

    // Camera state in IFS world coordinates
    let viewCx = PRESETS.barnsley.cx;
    let viewCy = PRESETS.barnsley.cy;
    let viewZoom = 1.0;

    // Accumulation raster state
    let bufW = 640;
    let bufH = 480;
    let density = new Uint32Array(bufW * bufH);
    let toneAccum = new Float32Array(bufW * bufH);
    let aux = host.createAuxCanvas(bufW, bufH);
    let imgData: ImageData | null = aux ? aux.ctx.createImageData(bufW, bufH) : null;
    let pixels32: Uint32Array | null = imgData ? new Uint32Array(imgData.data.buffer) : null;

    // Working perturbed rule arrays (max 8 rules, zero GC in inner loop)
    let ruleCount = 0;
    const rA = new Float64Array(8);
    const rB = new Float64Array(8);
    const rC = new Float64Array(8);
    const rD = new Float64Array(8);
    const rE = new Float64Array(8);
    const rF = new Float64Array(8);
    const rCumP = new Float64Array(8);
    const rTone = new Float32Array(8);

    // Chaos game cursor + fast xorshift32 PRNG
    let gx = 0;
    let gy = 0;
    let rngState = 0x9e3779b9;
    let totalPoints = 0;
    let maxDensity = 1;
    let rasterDirty = true;
    let lastReadoutTime = -1;

    // Pointer panning state
    let dragging = false;
    let lastPanX = 0;
    let lastPanY = 0;

    function nextRand(): number {
      let x = rngState | 0;
      x ^= x << 13;
      x ^= x >>> 17;
      x ^= x << 5;
      rngState = x;
      return (x >>> 0) * 2.3283064365386963e-10;
    }

    function rebuildRules(): void {
      const preset = PRESETS[presetId];
      const rules = preset.rules;
      ruleCount = Math.min(8, rules.length);
      let pSum = 0;
      for (let i = 0; i < ruleCount; i++) {
        const rule = rules[i];
        let a = rule.a;
        let b = rule.b;
        let c = rule.c;
        let d = rule.d;
        const e = rule.e;
        const f = rule.f;

        if (rule.role === 'frond') {
          b += curl;
          c -= curl;
        } else if (rule.role === 'left' || rule.role === 'right') {
          a *= spread;
          b *= spread;
          c *= spread;
          d *= spread;
        }

        rA[i] = a;
        rB[i] = b;
        rC[i] = c;
        rD[i] = d;
        rE[i] = e;
        rF[i] = f;
        pSum += rule.p;
        rCumP[i] = pSum;
        rTone[i] = ruleCount > 1 ? i / (ruleCount - 1) : 0.5;
      }
      if (ruleCount > 0 && pSum > 0) {
        for (let i = 0; i < ruleCount; i++) {
          rCumP[i] /= pSum;
        }
        rCumP[ruleCount - 1] = 1.000001;
      }
    }

    function clearAccumulation(): void {
      density.fill(0);
      toneAccum.fill(0);
      totalPoints = 0;
      maxDensity = 1;
      gx = 0;
      gy = 0;
      // Warm up chaos orbit so initial transient lands on the attractor
      for (let i = 0; i < 40; i++) {
        const u = nextRand();
        let idx = 0;
        while (idx < ruleCount - 1 && u > rCumP[idx]) idx++;
        const nx = rA[idx] * gx + rB[idx] * gy + rE[idx];
        const ny = rC[idx] * gx + rD[idx] * gy + rF[idx];
        if (Number.isFinite(nx) && Number.isFinite(ny) && Math.abs(nx) < 1e4 && Math.abs(ny) < 1e4) {
          gx = nx;
          gy = ny;
        } else {
          gx = 0;
          gy = 0;
        }
      }
      rasterDirty = true;
    }

    function resetCamera(): void {
      const preset = PRESETS[presetId];
      viewCx = preset.cx;
      viewCy = preset.cy;
      viewZoom = 1.0;
      clearAccumulation();
      host.setReadout('zoom', '1.0x', 'cyan');
    }

    function allocateBuffer(nextW: number, nextH: number): void {
      const targetW = Math.max(160, Math.min(960, Math.round(nextW)));
      const targetH = Math.max(120, Math.min(720, Math.round(nextH)));
      if (targetW === bufW && targetH === bufH && imgData) return;
      bufW = targetW;
      bufH = targetH;
      density = new Uint32Array(bufW * bufH);
      toneAccum = new Float32Array(bufW * bufH);
      if (aux) {
        aux.resize(bufW, bufH);
      } else {
        aux = host.createAuxCanvas(bufW, bufH);
      }
      imgData = aux ? aux.ctx.createImageData(bufW, bufH) : null;
      pixels32 = imgData ? new Uint32Array(imgData.data.buffer) : null;
      clearAccumulation();
    }

    function worldSpanY(): number {
      return PRESETS[presetId].spanY / viewZoom;
    }

    function samplePoints(count: number): void {
      if (ruleCount <= 0 || bufW <= 0 || bufH <= 0) return;
      const spanY = worldSpanY();
      const aspect = bufW / bufH;
      const spanX = spanY * aspect;
      const minX = viewCx - spanX * 0.5;
      const minY = viewCy - spanY * 0.5;
      const invSpanX = bufW / spanX;
      const invSpanY = bufH / spanY;
      const jScale = jitter * PRESETS[presetId].spanY * 0.08;

      let localX = gx;
      let localY = gy;
      let localMax = maxDensity;

      for (let i = 0; i < count; i++) {
        const u = nextRand();
        let k = 0;
        while (k < ruleCount - 1 && u > rCumP[k]) k++;

        let nx = rA[k] * localX + rB[k] * localY + rE[k];
        let ny = rC[k] * localX + rD[k] * localY + rF[k];
        if (jScale > 0) {
          nx += (nextRand() - 0.5) * jScale;
          ny += (nextRand() - 0.5) * jScale;
        }
        if (!Number.isFinite(nx) || !Number.isFinite(ny) || Math.abs(nx) > 1e4 || Math.abs(ny) > 1e4) {
          localX = 0;
          localY = 0;
          continue;
        }
        localX = nx;
        localY = ny;

        const px = Math.floor((localX - minX) * invSpanX);
        const py = bufH - 1 - Math.floor((localY - minY) * invSpanY);
        if (px >= 0 && px < bufW && py >= 0 && py < bufH) {
          const cell = py * bufW + px;
          const nextHit = density[cell] + 1;
          density[cell] = nextHit;
          toneAccum[cell] += rTone[k];
          if (nextHit > localMax) localMax = nextHit;
        }
      }

      gx = localX;
      gy = localY;
      maxDensity = localMax;
      totalPoints += count;
      rasterDirty = true;
    }

    function tonemapToBuffer(): void {
      if (!pixels32 || !imgData || !aux) return;
      const lut = PALETTE_LUTS[paletteId];
      const len = bufW * bufH;
      const bg = lut[0];
      const invLogMax = 1 / Math.log1p(Math.max(4, maxDensity) * 0.35);
      const expGain = exposure;
      const spectralMode = paletteId === 'spectral';

      for (let i = 0; i < len; i++) {
        const hits = density[i];
        if (hits === 0) {
          pixels32[i] = bg;
          continue;
        }
        const norm = Math.log1p(hits * expGain) * invLogMax;
        if (spectralMode) {
          const avgBranch = toneAccum[i] / hits;
          const lum = Math.min(1, Math.pow(Math.max(0, norm), 0.72));
          const mixed = Math.min(1, Math.max(0.08, avgBranch * 0.55 + lum * 0.45));
          const idx = Math.min(255, Math.max(1, Math.floor(mixed * 255)));
          pixels32[i] = lut[idx];
        } else {
          const mapped = Math.min(1, Math.pow(Math.max(0, norm), 0.68));
          const idx = Math.min(255, Math.max(1, Math.floor(mapped * 255)));
          pixels32[i] = lut[idx];
        }
      }
      aux.ctx.putImageData(imgData, 0, 0);
      rasterDirty = false;
    }

    function applyPreset(nextId: string): void {
      if (!VALID_PRESETS.has(nextId as FernPresetId)) return;
      presetId = nextId as FernPresetId;
      curl = 0;
      spread = 1.0;
      jitter = 0;
      host.setParam('curl', 0);
      host.setParam('spread', 1.0);
      host.setParam('jitter', 0);
      host.setActivePreset('preset', presetId);
      rebuildRules();
      resetCamera();
    }

    rebuildRules();
    if (stageW > 0 && stageH > 0) {
      allocateBuffer(stageW, stageH);
    } else {
      clearAccumulation();
    }
    samplePoints(30000);

    return {
      resize(size: CanvasSize) {
        stageW = size.width;
        stageH = size.height;
        if (stageW > 0 && stageH > 0) {
          allocateBuffer(stageW, stageH);
          samplePoints(20000);
        }
      },

      onControl(id, value) {
        switch (id) {
          case 'ptsPerFrame':
            ptsPerFrame = Math.round(clampFinite(value, 5000, 60000, 25000));
            break;
          case 'curl':
            curl = clampFinite(value, -0.22, 0.22, 0);
            rebuildRules();
            clearAccumulation();
            break;
          case 'spread':
            spread = clampFinite(value, 0.65, 1.35, 1.0);
            rebuildRules();
            clearAccumulation();
            break;
          case 'jitter':
            jitter = clampFinite(value, 0, 0.05, 0);
            clearAccumulation();
            break;
          case 'exposure':
            exposure = clampFinite(value, 0.4, 3.0, 1.35);
            rasterDirty = true;
            break;
          case 'palette': {
            const raw = String(value);
            if (VALID_PALETTES.has(raw as PaletteId)) {
              paletteId = raw as PaletteId;
              rasterDirty = true;
            }
            break;
          }
        }
      },

      onPreset(controlId, nextPresetId) {
        if (controlId === 'preset') {
          applyPreset(nextPresetId);
        }
      },

      onAction(id) {
        if (id === 'resetView') {
          resetCamera();
        } else if (id === 'clearBuffer') {
          clearAccumulation();
        }
      },

      onReset() {
        applyPreset(presetId);
      },

      onPointerDown(p: PointerInput) {
        dragging = true;
        lastPanX = p.x;
        lastPanY = p.y;
      },

      onPointerMove(p: PointerInput) {
        if (!dragging || stageW <= 0 || stageH <= 0) return;
        const dx = p.x - lastPanX;
        const dy = p.y - lastPanY;
        lastPanX = p.x;
        lastPanY = p.y;
        if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return;

        const spanY = worldSpanY();
        const spanX = spanY * (stageW / stageH);
        viewCx -= (dx / stageW) * spanX;
        viewCy += (dy / stageH) * spanY;
        clearAccumulation();
      },

      onPointerUp() {
        dragging = false;
      },

      onPointerLeave() {
        dragging = false;
      },

      onWheel(w: WheelInput) {
        if (stageW <= 0 || stageH <= 0) return;
        const factor = w.deltaY < 0 ? 1.18 : 1 / 1.18;
        const nextZoom = clampFinite(viewZoom * factor, 0.25, 25000, viewZoom);
        if (Math.abs(nextZoom - viewZoom) < 1e-6) return;

        const oldSpanY = worldSpanY();
        const aspect = stageW / stageH;
        const oldSpanX = oldSpanY * aspect;
        const worldX = viewCx + (w.u - 0.5) * oldSpanX;
        const worldY = viewCy + (0.5 - w.v) * oldSpanY;

        viewZoom = nextZoom;
        const newSpanY = worldSpanY();
        const newSpanX = newSpanY * aspect;
        viewCx = worldX - (w.u - 0.5) * newSpanX;
        viewCy = worldY - (0.5 - w.v) * newSpanY;

        clearAccumulation();
        host.setReadout('zoom', viewZoom >= 100 ? `${viewZoom.toExponential(1)}x` : `${viewZoom.toFixed(1)}x`, 'cyan');
      },

      onKeyDown(k) {
        if (k.code === 'Space') {
          k.preventDefault();
          host.setPaused(!host.isPaused());
        } else if (k.key === 'r' || k.key === 'R') {
          resetCamera();
        } else if (k.key === '+' || k.key === '=') {
          viewZoom = clampFinite(viewZoom * 1.25, 0.25, 25000, viewZoom);
          clearAccumulation();
        } else if (k.key === '-' || k.key === '_') {
          viewZoom = clampFinite(viewZoom / 1.25, 0.25, 25000, viewZoom);
          clearAccumulation();
        } else {
          const digit = Number(k.key);
          if (Number.isInteger(digit) && digit >= 1 && digit <= PRESET_ORDER.length) {
            applyPreset(PRESET_ORDER[digit - 1]);
          }
        }
      },

      update(_dt, elapsed) {
        if (totalPoints < 40_000_000) {
          samplePoints(ptsPerFrame);
        }
        if (elapsed - lastReadoutTime >= 0.2) {
          lastReadoutTime = elapsed;
          host.setReadout('points', formatCompact(totalPoints), 'lime');
          host.setReadout(
            'zoom',
            viewZoom >= 100 ? `${viewZoom.toExponential(1)}x` : `${viewZoom.toFixed(1)}x`,
            'cyan'
          );
          host.setReadout('peak', String(maxDensity), 'yellow');
        }
      },

      render() {
        const ctx = host.ctx2d;
        if (!ctx || stageW <= 0 || stageH <= 0) return;

        if (rasterDirty) {
          tonemapToBuffer();
        }

        ctx.fillStyle = '#050608';
        ctx.fillRect(0, 0, stageW, stageH);

        if (aux) {
          ctx.imageSmoothingEnabled = true;
          ctx.drawImage(aux.canvas, 0, 0, stageW, stageH);
        }

        // Subtle technical reticle & corner scale markers
        ctx.strokeStyle = 'rgba(163, 230, 53, 0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        const cx = stageW * 0.5;
        const cy = stageH * 0.5;
        ctx.moveTo(cx - 10, cy);
        ctx.lineTo(cx + 10, cy);
        ctx.moveTo(cx, cy - 10);
        ctx.lineTo(cx, cy + 10);
        ctx.stroke();

        // Bottom-left coordinate telemetry stamp
        ctx.fillStyle = 'rgba(5, 6, 8, 0.72)';
        ctx.fillRect(14, stageH - 34, 210, 22);
        ctx.strokeStyle = 'rgba(163, 230, 53, 0.45)';
        ctx.strokeRect(14, stageH - 34, 210, 22);
        ctx.fillStyle = '#a3e635';
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(
          `IFS:${presetId.toUpperCase()}  (${viewCx.toFixed(2)}, ${viewCy.toFixed(2)})`,
          22,
          stageH - 19
        );
      },

      dispose() {
        aux = null;
        imgData = null;
        pixels32 = null;
      },
    };
  },
};

export default barnsleyFernPlugin;
