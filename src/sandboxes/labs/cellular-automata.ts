/**
 * Greenroom Automata Lab — Cellular Automata & Multi-Regime Emergence.
 * Ground-up pure TypedArray implementation on the Greenroom Engine:
 * - Standard Mode: 160x100 toroidal discrete CA with custom B/S rule parser,
 *   curated rules (Life, HighLife, Seeds, Day & Night, Diamoeba, Maze),
 *   pattern stamps (Gosper Glider Gun, Pulsar, R-Pentomino, Acorn, LWSS),
 *   and age-spectrum pixel blitting.
 * - Plus Mode (5 Regimes matching registry.ts):
 *   1. Continuous Lenia Solitons (Gaussian ring kernel convolution)
 *   2. Brian's Brain Excitable Neural Spirals
 *   3. Wireworld Digital Logic Gates (clock + diode + XOR circuit)
 *   4. 5-Species Cyclic Ecological Vortex
 *   5. Langton Turmites Multi-Agent Colony
 * - Interactive WebAudio cell-birth harmonic sonification via host.audio
 */

import { clampFinite, warnOnce } from '../engine/diagnostics.ts';
import type {
  AuxCanvasHandle,
  ControlSpec,
  PointerInput,
  SandboxHostApi,
  SandboxPlugin,
} from '../engine/types.ts';

type PlusRegime = 'lenia' | 'brians-brain' | 'wireworld' | 'cyclic' | 'turmites';
type ActiveRegime = 'standard' | PlusRegime;
type StampBrush = 'draw' | 'erase' | 'glider' | 'gun' | 'pulsar' | 'rpentomino' | 'lwss';
type PaletteId = 'cyber' | 'bio' | 'thermal' | 'monolith';

interface ParsedBSRule {
  valid: boolean;
  birthMask: number;
  surviveMask: number;
  canonical: string;
}

const GRID_W = 160;
const GRID_H = 100;
const GRID_N = GRID_W * GRID_H;

const LENIA_W = 96;
const LENIA_H = 64;
const LENIA_N = LENIA_W * LENIA_H;
const LENIA_R = 7;

const MAX_TURMITES = 10;

// Lydian / pentatonic frequencies for harmonic cell-birth chimes
const HARMONIC_SCALE_HZ = [
  220.0, 246.94, 277.18, 329.63, 369.99, 440.0, 493.88, 554.37, 659.25, 739.99, 880.0,
];

function packRGBA(r: number, g: number, b: number, a = 255): number {
  return ((a & 255) << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255);
}

function formatBSRule(birthMask: number, surviveMask: number): string {
  let b = '';
  let s = '';
  for (let d = 0; d <= 8; d++) {
    if (birthMask & (1 << d)) b += String(d);
    if (surviveMask & (1 << d)) s += String(d);
  }
  return `B${b}/S${s}`;
}

/**
 * Strictly validates custom Life-like rule strings:
 * Accepts "B3/S23", "b36/s23", "S23/B3", or classic "23/3" (S/B).
 * Never throws; rejects invalid characters, out-of-range digits (9), or empty inputs.
 */
export function parseBSRule(rawInput: unknown): ParsedBSRule {
  if (typeof rawInput !== 'string') {
    return { valid: false, birthMask: 1 << 3, surviveMask: (1 << 2) | (1 << 3), canonical: 'B3/S23' };
  }
  const trimmed = rawInput.trim().slice(0, 64).toUpperCase().replace(/\s+/g, '');
  if (trimmed.length === 0) {
    return { valid: false, birthMask: 1 << 3, surviveMask: (1 << 2) | (1 << 3), canonical: 'B3/S23' };
  }

  let bPart: string | null = null;
  let sPart: string | null = null;

  const bsMatch = /^B([0-8]*)\/S([0-8]*)$/.exec(trimmed);
  const sbMatch = /^S([0-8]*)\/B([0-8]*)$/.exec(trimmed);
  const plainMatch = /^([0-8]*)\/([0-8]*)$/.exec(trimmed);

  if (bsMatch) {
    bPart = bsMatch[1];
    sPart = bsMatch[2];
  } else if (sbMatch) {
    sPart = sbMatch[1];
    bPart = sbMatch[2];
  } else if (plainMatch) {
    // Classic S/B notation (e.g. 23/3)
    sPart = plainMatch[1];
    bPart = plainMatch[2];
  } else {
    return { valid: false, birthMask: 1 << 3, surviveMask: (1 << 2) | (1 << 3), canonical: 'B3/S23' };
  }

  let birthMask = 0;
  let surviveMask = 0;
  for (let i = 0; i < bPart.length; i++) {
    const d = bPart.charCodeAt(i) - 48;
    if (d >= 0 && d <= 8) birthMask |= 1 << d;
  }
  for (let i = 0; i < sPart.length; i++) {
    const d = sPart.charCodeAt(i) - 48;
    if (d >= 0 && d <= 8) surviveMask |= 1 << d;
  }

  return {
    valid: true,
    birthMask,
    surviveMask,
    canonical: formatBSRule(birthMask, surviveMask),
  };
}

function buildPaletteLUT(palette: PaletteId): Uint32Array {
  const lut = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    if (palette === 'cyber') {
      if (i === 0) {
        lut[i] = packRGBA(6, 8, 14);
      } else {
        const r = Math.round(12 + 243 * Math.pow(t, 1.7));
        const g = Math.round(240 * (1 - Math.abs(t - 0.35) * 1.15));
        const b = Math.round(255 * (1 - t * 0.45));
        lut[i] = packRGBA(Math.max(0, Math.min(255, r)), Math.max(0, Math.min(255, g)), Math.max(0, Math.min(255, b)));
      }
    } else if (palette === 'bio') {
      if (i === 0) {
        lut[i] = packRGBA(4, 10, 10);
      } else {
        const r = Math.round(20 + 180 * Math.pow(t, 1.8));
        const g = Math.round(90 + 165 * Math.sin(t * Math.PI * 0.78));
        const b = Math.round(45 + 170 * Math.pow(1 - t, 1.2));
        lut[i] = packRGBA(Math.max(0, Math.min(255, r)), Math.max(0, Math.min(255, g)), Math.max(0, Math.min(255, b)));
      }
    } else if (palette === 'thermal') {
      if (i === 0) {
        lut[i] = packRGBA(7, 5, 11);
      } else {
        const r = Math.round(Math.min(255, t * 440));
        const g = Math.round(Math.max(0, Math.min(255, (t - 0.32) * 380)));
        const b = Math.round(Math.max(0, Math.min(255, (t - 0.72) * 850 + (1 - t) * 70)));
        lut[i] = packRGBA(r, g, b);
      }
    } else {
      // monolith
      if (i === 0) {
        lut[i] = packRGBA(8, 8, 10);
      } else {
        const v = Math.round(70 + 185 * Math.pow(t, 0.75));
        lut[i] = packRGBA(v, v, Math.min(255, v + 12));
      }
    }
  }
  return lut;
}

const CYCLIC_COLORS = new Uint32Array([
  packRGBA(12, 16, 36),
  packRGBA(0, 240, 255),
  packRGBA(163, 230, 53),
  packRGBA(255, 230, 0),
  packRGBA(255, 42, 133),
]);

const WIREWORLD_COLORS = new Uint32Array([
  packRGBA(7, 9, 14),     // 0 = Empty
  packRGBA(0, 240, 255),  // 1 = Electron head (bright cyan)
  packRGBA(255, 42, 133), // 2 = Electron tail (hot magenta)
  packRGBA(255, 210, 48), // 3 = Conductor (gold)
]);

const BRIAN_COLORS = new Uint32Array([
  packRGBA(6, 8, 15),     // 0 = Off
  packRGBA(0, 245, 255),  // 1 = Firing
  packRGBA(120, 42, 185), // 2 = Refractory
]);

const TURMITE_BG = packRGBA(7, 9, 14);
const TURMITE_COLORS = new Uint32Array([
  packRGBA(7, 9, 14),
  packRGBA(0, 240, 255),
  packRGBA(255, 230, 0),
  packRGBA(255, 42, 133),
  packRGBA(163, 230, 53),
]);

// Pattern stamp coordinate lists (dx, dy)
const STAMPS: Record<Exclude<StampBrush, 'draw' | 'erase'>, ReadonlyArray<readonly [number, number]>> = {
  glider: [
    [1, 0],
    [2, 1],
    [0, 2],
    [1, 2],
    [2, 2],
  ],
  rpentomino: [
    [1, 0],
    [2, 0],
    [0, 1],
    [1, 1],
    [1, 2],
  ],
  lwss: [
    [1, 0],
    [4, 0],
    [0, 1],
    [0, 2],
    [4, 2],
    [0, 3],
    [1, 3],
    [2, 3],
    [3, 3],
  ],
  pulsar: [
    [-4, -6], [-3, -6], [-2, -6], [2, -6], [3, -6], [4, -6],
    [-6, -4], [-1, -4], [1, -4], [6, -4],
    [-6, -3], [-1, -3], [1, -3], [6, -3],
    [-6, -2], [-1, -2], [1, -2], [6, -2],
    [-4, -1], [-3, -1], [-2, -1], [2, -1], [3, -1], [4, -1],
    [-4, 1], [-3, 1], [-2, 1], [2, 1], [3, 1], [4, 1],
    [-6, 2], [-1, 2], [1, 2], [6, 2],
    [-6, 3], [-1, 3], [1, 3], [6, 3],
    [-6, 4], [-1, 4], [1, 4], [6, 4],
    [-4, 6], [-3, 6], [-2, 6], [2, 6], [3, 6], [4, 6],
  ],
  gun: [
    [0, 4], [0, 5], [1, 4], [1, 5],
    [10, 4], [10, 5], [10, 6], [11, 3], [11, 7], [12, 2], [12, 8],
    [13, 2], [13, 8], [14, 5], [15, 3], [15, 7], [16, 4], [16, 5], [16, 6], [17, 5],
    [20, 2], [20, 3], [20, 4], [21, 2], [21, 3], [21, 4], [22, 1], [22, 5],
    [24, 0], [24, 1], [24, 5], [24, 6],
    [34, 2], [34, 3], [35, 2], [35, 3],
  ],
};

// Precomputed Lenia Gaussian ring kernel offsets & normalized weights
interface LeniaKernel {
  dx: Int8Array;
  dy: Int8Array;
  w: Float32Array;
  len: number;
}

function createLeniaKernel(radius: number): LeniaKernel {
  const maxEntries = (radius * 2 + 1) * (radius * 2 + 1);
  const dxArr = new Int8Array(maxEntries);
  const dyArr = new Int8Array(maxEntries);
  const wArr = new Float32Array(maxEntries);
  let len = 0;
  let sum = 0;

  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const r = Math.hypot(dx, dy) / radius;
      if (r <= 1.0 && r > 0.05) {
        // Smooth Gaussian shell peaked at r = 0.5
        const d = (r - 0.5) / 0.15;
        const val = Math.exp(-0.5 * d * d);
        if (val > 0.01) {
          dxArr[len] = dx;
          dyArr[len] = dy;
          wArr[len] = val;
          sum += val;
          len++;
        }
      }
    }
  }
  const inv = sum > 0 ? 1 / sum : 1;
  for (let i = 0; i < len; i++) {
    wArr[i] *= inv;
  }
  return {
    dx: dxArr.subarray(0, len),
    dy: dyArr.subarray(0, len),
    w: wArr.subarray(0, len),
    len,
  };
}

const LENIA_KERNEL = createLeniaKernel(LENIA_R);

const CA_CONTROLS: readonly ControlSpec[] = [
  {
    kind: 'readout',
    id: 'telemetry',
    columns: 3,
    items: [
      { id: 'gen', label: { tr: 'NESİL', en: 'GEN' }, value: '0', tone: 'cyan' },
      { id: 'alive', label: { tr: 'CANLI', en: 'ALIVE' }, value: '0', tone: 'yellow' },
      { id: 'ruleBadge', label: { tr: 'REJİM', en: 'MODE' }, value: 'B3/S23', tone: 'lime' },
    ],
  },
  {
    kind: 'preset',
    id: 'rulePreset',
    label: { tr: 'KURAL KÜTÜPHANESİ', en: 'RULE VAULT' },
    activeId: 'life',
    columns: 2,
    options: [
      { id: 'life', label: { tr: 'CONWAY LIFE', en: 'CONWAY LIFE' } },
      { id: 'highlife', label: { tr: 'HIGHLIFE B36', en: 'HIGHLIFE B36' } },
      { id: 'seeds', label: { tr: 'SEEDS B2/S', en: 'SEEDS B2/S' } },
      { id: 'daynight', label: { tr: 'DAY & NIGHT', en: 'DAY & NIGHT' } },
    ],
  },
  {
    kind: 'text',
    id: 'customRule',
    label: { tr: 'ÖZEL B/S KURALI', en: 'CUSTOM B/S RULE' },
    value: 'B3/S23',
    placeholder: { tr: 'örn. B3/S23 veya B36/S23', en: 'e.g. B3/S23 or B36/S23' },
    monospace: true,
  },
  {
    kind: 'select',
    id: 'plusRegime',
    label: { tr: '⚡ PLUS EVRİM REJİMİ', en: '⚡ PLUS EVOLUTION REGIME' },
    value: 'lenia',
    plusOnly: true,
    options: [
      { value: 'lenia', label: { tr: 'Lenia Sürekli Solitonlar', en: 'Lenia Continuous Solitons' } },
      { value: 'brians-brain', label: { tr: "Brian's Brain Spiral Medya", en: "Brian's Brain Spiral Media" } },
      { value: 'wireworld', label: { tr: 'Wireworld Mantık Kapıları', en: 'Wireworld Logic Gates' } },
      { value: 'cyclic', label: { tr: '5-Türlü Döngüsel Ekoloji', en: '5-Species Cyclic Ecology' } },
      { value: 'turmites', label: { tr: 'Langton Turmite Kolonisi', en: 'Langton Turmite Colony' } },
    ],
  },
  {
    kind: 'select',
    id: 'brush',
    label: { tr: 'FIRÇA / DESEN DAMGASI', en: 'BRUSH / PATTERN STAMP' },
    value: 'draw',
    options: [
      { value: 'draw', label: { tr: '✏️ Hücre Çiz', en: '✏️ Draw Cells' } },
      { value: 'erase', label: { tr: '🧹 Silgi', en: '🧹 Eraser' } },
      { value: 'glider', label: { tr: '🛸 Planör (Glider)', en: '🛸 Glider' } },
      { value: 'gun', label: { tr: '🔫 Gosper Tabancası', en: '🔫 Gosper Glider Gun' } },
      { value: 'pulsar', label: { tr: '✨ Pulsar Osilatör', en: '✨ Pulsar Oscillator' } },
      { value: 'rpentomino', label: { tr: '🔥 R-Pentomino', en: '🔥 R-Pentomino' } },
      { value: 'lwss', label: { tr: '🚀 Uzay Gemisi (LWSS)', en: '🚀 Spaceship (LWSS)' } },
    ],
  },
  {
    kind: 'slider',
    id: 'speed',
    label: { tr: 'ADIM HIZI (HZ)', en: 'STEP RATE (HZ)' },
    min: 1,
    max: 60,
    step: 1,
    value: 18,
    unit: 'Hz',
  },
  {
    kind: 'select',
    id: 'palette',
    label: { tr: 'RENK PALETİ', en: 'COLOR PALETTE' },
    value: 'cyber',
    options: [
      { value: 'cyber', label: { tr: 'Siber Fosfor', en: 'Cyber Phosphor' } },
      { value: 'bio', label: { tr: 'Biyo-Lüminesans', en: 'Bioluminescence' } },
      { value: 'thermal', label: { tr: 'Termal Plazma', en: 'Thermal Plasma' } },
      { value: 'monolith', label: { tr: 'Brütalist Monolit', en: 'Brutalist Monolith' } },
    ],
  },
  {
    kind: 'toggle',
    id: 'gridLines',
    label: { tr: 'IZGARA ÇİZGİLERİ', en: 'GRID OVERLAY' },
    value: true,
  },
  {
    kind: 'button',
    id: 'seedSoup',
    label: { tr: '🎲 RASTGELE ÇORBA', en: '🎲 RANDOM SOUP' },
    variant: 'primary',
  },
  {
    kind: 'button',
    id: 'clearGrid',
    label: { tr: '🧹 TUVALİ TEMİZLE', en: '🧹 CLEAR GRID' },
    variant: 'danger',
  },
];

const cellularAutomataPlugin: SandboxPlugin = {
  slug: 'cellular-automata',
  backend: 'canvas2d',
  hudTitle: { tr: 'HÜCRESEL OTOMAT HUD', en: 'CELLULAR AUTOMATA HUD' },
  tip: {
    tr: '💡 İPUCU: Tuvale tıklayıp çizim yapın veya desen damgalayın; Space duraklatır, R sıfırlar.',
    en: '💡 TIP: Click/drag to draw or stamp patterns; Space pauses, R reseeds.',
  },
  accentColor: '#00f0ff',
  controls: CA_CONTROLS,
  cursor: 'crosshair',
  maxDpr: 2,
  maxDt: 0.05,
  showTransport: true,
  showAudioToggle: true,

  create(host: SandboxHostApi) {
    // Double-buffered discrete grid + cell age buffer
    let gridA = new Uint8Array(GRID_N);
    let gridB = new Uint8Array(GRID_N);
    const age = new Uint8Array(GRID_N);

    // Double-buffered continuous Lenia field
    let leniaA = new Float32Array(LENIA_N);
    let leniaB = new Float32Array(LENIA_N);

    // Turmite agents (SoA)
    const turmX = new Int32Array(MAX_TURMITES);
    const turmY = new Int32Array(MAX_TURMITES);
    const turmDir = new Uint8Array(MAX_TURMITES);
    const turmState = new Uint8Array(MAX_TURMITES);
    const turmRule = new Uint8Array(MAX_TURMITES);
    let turmCount = 6;

    // Offscreen ImageData blitting buffers (null-safe for headless test environments)
    const discreteAux: AuxCanvasHandle | null = host.createAuxCanvas(GRID_W, GRID_H);
    const discreteImg: ImageData | null = discreteAux
      ? discreteAux.ctx.createImageData(GRID_W, GRID_H)
      : null;
    const discretePixels: Uint32Array | null = discreteImg
      ? new Uint32Array(discreteImg.data.buffer)
      : null;

    const leniaAux: AuxCanvasHandle | null = host.createAuxCanvas(LENIA_W, LENIA_H);
    const leniaImg: ImageData | null = leniaAux
      ? leniaAux.ctx.createImageData(LENIA_W, LENIA_H)
      : null;
    const leniaPixels: Uint32Array | null = leniaImg
      ? new Uint32Array(leniaImg.data.buffer)
      : null;

    let width = Math.max(0, host.getSize().width || 0);
    let height = Math.max(0, host.getSize().height || 0);

    let birthMask = 1 << 3;
    let surviveMask = (1 << 2) | (1 << 3);
    let canonicalRule = 'B3/S23';
    let plusRegime: PlusRegime = 'lenia';
    let activeRegime: ActiveRegime = host.isPlus() ? plusRegime : 'standard';
    let brush: StampBrush = 'draw';
    let stepRateHz = 18;
    let paletteId: PaletteId = 'cyber';
    let paletteLUT = buildPaletteLUT(paletteId);
    let gridLines = true;

    let generation = 0;
    let aliveCount = 0;
    let lastBirths = 0;
    let birthCentroidX = 0.5;
    let stepAccum = 0;
    let lastReadoutTime = -1;
    let lastAudioTime = -1;
    let pointer: PointerInput = { ...host.getPointer() };

    function regimeTag(): string {
      if (activeRegime === 'standard') return canonicalRule;
      switch (activeRegime) {
        case 'lenia':
          return 'LENIA';
        case 'brians-brain':
          return 'BRAIN';
        case 'wireworld':
          return 'WIRE';
        case 'cyclic':
          return 'CYCLIC';
        case 'turmites':
          return 'TURMITE';
      }
    }

    function updateTelemetry(force = false, elapsed = 0): void {
      if (!force && elapsed - lastReadoutTime < 0.15) return;
      lastReadoutTime = elapsed;
      host.setReadout('gen', String(generation), 'cyan');
      host.setReadout('alive', String(aliveCount), 'yellow');
      host.setReadout('ruleBadge', regimeTag(), activeRegime === 'standard' ? 'lime' : 'pink');
    }

    function triggerBirthChime(intensity: number, normX: number, boost = false): void {
      if (!host.audio.isUnlocked || host.audio.isMuted || !host.audio.ctx || !host.audio.masterGain) {
        return;
      }
      const ctx = host.audio.ctx;
      const now = ctx.currentTime;
      const minGap = boost ? 0.08 : 0.16;
      if (now - lastAudioTime < minGap) return;
      lastAudioTime = now;

      const scaleIdx = Math.min(
        HARMONIC_SCALE_HZ.length - 1,
        Math.max(0, Math.floor(clampFinite(normX, 0, 0.999, 0.5) * HARMONIC_SCALE_HZ.length))
      );
      const octaveMult = activeRegime === 'lenia' ? 0.5 : activeRegime === 'wireworld' ? 1.5 : 1;
      const freq = host.audio.clampFreq(HARMONIC_SCALE_HZ[scaleIdx] * octaveMult, 60);

      const waveType: OscillatorType =
        activeRegime === 'wireworld'
          ? 'square'
          : activeRegime === 'lenia'
            ? 'sine'
            : 'triangle';

      const osc = host.audio.createOscillator(waveType, freq);
      const filter = host.audio.createFilter('lowpass', host.audio.clampFreq(freq * 3.2, 180), 2.2);
      if (!osc || !filter) return;

      const env = host.audio.trackNode(ctx.createGain());
      const peak = clampFinite(intensity, 0.01, 0.09, 0.04);
      const dur = activeRegime === 'lenia' ? 0.36 : 0.22;

      env.gain.setValueAtTime(0.0001, now);
      env.gain.exponentialRampToValueAtTime(peak, now + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(filter);
      filter.connect(env);
      env.connect(host.audio.masterGain);

      osc.onended = () => {
        try {
          osc.disconnect();
          filter.disconnect();
          env.disconnect();
        } catch (err) {
          warnOnce('ca-audio-onended', 'Failed disconnecting CA one-shot audio nodes', err);
        }
        host.audio.untrackNode(osc);
        host.audio.untrackNode(filter);
        host.audio.untrackNode(env);
      };

      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    function setDiscreteCell(gx: number, gy: number, state: number, cellAge = 40): void {
      const x = ((gx % GRID_W) + GRID_W) % GRID_W;
      const y = ((gy % GRID_H) + GRID_H) % GRID_H;
      const idx = y * GRID_W + x;
      gridA[idx] = state;
      age[idx] = state > 0 ? cellAge : 0;
    }

    function stampPattern(cx: number, cy: number, kind: Exclude<StampBrush, 'draw' | 'erase'>): void {
      const coords = STAMPS[kind];
      for (let i = 0; i < coords.length; i++) {
        const [dx, dy] = coords[i];
        setDiscreteCell(cx + dx, cy + dy, 1, 255);
      }
    }

    function seedLeniaSolitons(): void {
      leniaA.fill(0);
      leniaB.fill(0);
      // Plant 5 asymmetric Orbium-like solitons calibrated to LENIA_KERNEL (R=7, mu=0.26, sigma=0.044)
      const centers: ReadonlyArray<readonly [number, number, number]> = [
        [24, 20, 5.8],
        [64, 24, 6.0],
        [44, 44, 5.8],
        [78, 46, 5.6],
        [18, 48, 5.9],
      ];
      for (const [cx, cy, rad] of centers) {
        paintLeniaBlob(cx, cy, rad, 0.95);
      }
      aliveCount = countLeniaMass();
    }

    function countLeniaMass(): number {
      let mass = 0;
      for (let i = 0; i < LENIA_N; i++) {
        if (leniaA[i] > 0.15) mass++;
      }
      return mass;
    }

    function drawWireLine(x0: number, y0: number, x1: number, y1: number): void {
      let cx = x0;
      let cy = y0;
      const dx = Math.sign(x1 - x0);
      const dy = Math.sign(y1 - y0);
      let guard = 0;
      while ((cx !== x1 || cy !== y1) && guard++ < 400) {
        setDiscreteCell(cx, cy, 3, 200);
        if (cx !== x1) cx += dx;
        if (cy !== y1) cy += dy;
      }
      setDiscreteCell(x1, y1, 3, 200);
    }

    function seedWireworldCircuit(): void {
      gridA.fill(0);
      age.fill(0);

      // Clock 1 (top-left loop, period 12)
      drawWireLine(18, 22, 26, 22);
      drawWireLine(18, 26, 26, 26);
      setDiscreteCell(17, 23, 3); setDiscreteCell(17, 24, 3); setDiscreteCell(17, 25, 3);
      setDiscreteCell(27, 23, 3); setDiscreteCell(27, 24, 3); setDiscreteCell(27, 25, 3);
      // Seed electron head + tail
      setDiscreteCell(21, 22, 1);
      setDiscreteCell(20, 22, 2);
      // Tap output wire from Clock 1 -> XOR gate input A
      drawWireLine(28, 24, 62, 24);
      drawWireLine(62, 24, 62, 42);
      drawWireLine(62, 42, 72, 42);

      // Clock 2 (bottom-left loop, period 16)
      drawWireLine(16, 62, 28, 62);
      drawWireLine(16, 66, 28, 66);
      setDiscreteCell(15, 63, 3); setDiscreteCell(15, 64, 3); setDiscreteCell(15, 65, 3);
      setDiscreteCell(29, 63, 3); setDiscreteCell(29, 64, 3); setDiscreteCell(29, 65, 3);
      setDiscreteCell(22, 62, 1);
      setDiscreteCell(21, 62, 2);
      // Tap output wire from Clock 2 -> Diode -> XOR gate input B
      drawWireLine(30, 64, 48, 64);
      // Forward Diode block at x=49..50
      setDiscreteCell(49, 63, 3); setDiscreteCell(49, 64, 3); setDiscreteCell(49, 65, 3);
      setDiscreteCell(50, 63, 3); setDiscreteCell(50, 65, 3); setDiscreteCell(50, 64, 0);
      setDiscreteCell(51, 64, 3);
      drawWireLine(51, 64, 62, 64);
      drawWireLine(62, 64, 62, 48);
      drawWireLine(62, 48, 72, 48);

      // Classic Wireworld XOR Gate around (73..79, 42..48)
      const xorCoords: ReadonlyArray<readonly [number, number]> = [
        [73, 42], [74, 43], [75, 43], [76, 43],
        [73, 48], [74, 47], [75, 47], [76, 47],
        [74, 44], [74, 45], [74, 46],
        [76, 44], [76, 46],
        [77, 45], [78, 45], [79, 45],
      ];
      for (const [x, y] of xorCoords) setDiscreteCell(x, y, 3);

      // Output bus from XOR gate into a large display ring on the right
      drawWireLine(79, 45, 118, 45);
      drawWireLine(118, 25, 142, 25);
      drawWireLine(118, 65, 142, 65);
      drawWireLine(118, 25, 118, 65);
      drawWireLine(142, 25, 142, 65);

      // Secondary oscillator bus at top-right
      drawWireLine(95, 18, 130, 18);
      drawWireLine(95, 22, 130, 22);
      setDiscreteCell(94, 19, 3); setDiscreteCell(94, 20, 3); setDiscreteCell(94, 21, 3);
      setDiscreteCell(131, 19, 3); setDiscreteCell(131, 20, 3); setDiscreteCell(131, 21, 3);
      setDiscreteCell(104, 18, 1); setDiscreteCell(103, 18, 2);
      setDiscreteCell(120, 22, 1); setDiscreteCell(121, 22, 2);

      aliveCount = countDiscreteNonZero();
    }

    function seedTurmites(): void {
      gridA.fill(0);
      age.fill(0);
      turmCount = 6;
      for (let i = 0; i < turmCount; i++) {
        const angle = (i / turmCount) * Math.PI * 2;
        turmX[i] = Math.floor(GRID_W * 0.5 + Math.cos(angle) * 28);
        turmY[i] = Math.floor(GRID_H * 0.5 + Math.sin(angle) * 18);
        turmDir[i] = i % 4;
        turmState[i] = 0;
        turmRule[i] = i % 3;
      }
      aliveCount = turmCount;
    }

    function countDiscreteNonZero(): number {
      let c = 0;
      for (let i = 0; i < GRID_N; i++) {
        if (gridA[i] > 0) c++;
      }
      return c;
    }

    function seedActiveRegime(randomSoup = false): void {
      generation = 0;
      stepAccum = 0;

      if (activeRegime === 'lenia') {
        seedLeniaSolitons();
        if (randomSoup) {
          for (let k = 0; k < 4; k++) {
            const rx = Math.floor(Math.random() * LENIA_W);
            const ry = Math.floor(Math.random() * LENIA_H);
            paintLeniaBlob(rx, ry, 5.8, 0.95);
          }
          aliveCount = countLeniaMass();
        }
      } else if (activeRegime === 'wireworld') {
        seedWireworldCircuit();
        if (randomSoup) {
          // Inject extra randomized conductor loops + randomized electron sparks on valid conductors
          for (let k = 0; k < 3; k++) {
            const lx = 36 + Math.floor(Math.random() * (GRID_W - 72));
            const ly = 12 + Math.floor(Math.random() * (GRID_H - 28));
            const lw = 10 + Math.floor(Math.random() * 14);
            const lh = 4 + Math.floor(Math.random() * 6);
            drawWireLine(lx, ly, lx + lw, ly);
            drawWireLine(lx, ly + lh, lx + lw, ly + lh);
            drawWireLine(lx, ly, lx, ly + lh);
            drawWireLine(lx + lw, ly, lx + lw, ly + lh);
            setDiscreteCell(lx + 3, ly, 1);
            setDiscreteCell(lx + 2, ly, 2);
          }
          // Randomize additional sparks on the display ring (x=118..142, y=25..65)
          const ringY = 26 + Math.floor(Math.random() * 36);
          setDiscreteCell(142, ringY, 1);
          setDiscreteCell(142, ringY - 1, 2);
          aliveCount = countDiscreteNonZero();
        }
      } else if (activeRegime === 'turmites') {
        seedTurmites();
        if (randomSoup) {
          for (let i = 0; i < turmCount; i++) {
            turmX[i] = Math.floor(Math.random() * GRID_W);
            turmY[i] = Math.floor(Math.random() * GRID_H);
            turmDir[i] = Math.floor(Math.random() * 4);
            turmState[i] = Math.floor(Math.random() * 2);
            turmRule[i] = Math.floor(Math.random() * 3);
          }
          for (let i = 0; i < GRID_N; i++) {
            if (Math.random() < 0.04) {
              gridA[i] = 1 + Math.floor(Math.random() * 4);
              age[i] = 180;
            }
          }
          aliveCount = countDiscreteNonZero();
        }
      } else if (activeRegime === 'cyclic') {
        for (let i = 0; i < GRID_N; i++) {
          gridA[i] = Math.floor(Math.random() * 5);
          age[i] = 200;
        }
        aliveCount = GRID_N;
      } else if (activeRegime === 'brians-brain') {
        gridA.fill(0);
        age.fill(0);
        const cx = Math.floor(GRID_W / 2);
        const cy = Math.floor(GRID_H / 2);
        for (let y = 0; y < GRID_H; y++) {
          for (let x = 0; x < GRID_W; x++) {
            const inCore = randomSoup || (Math.abs(x - cx) < 34 && Math.abs(y - cy) < 22);
            if (inCore && Math.random() < 0.24) {
              const idx = y * GRID_W + x;
              gridA[idx] = Math.random() < 0.65 ? 1 : 2;
              age[idx] = 220;
            }
          }
        }
        aliveCount = countDiscreteNonZero();
      } else {
        // Standard discrete B/S mode
        gridA.fill(0);
        age.fill(0);
        if (randomSoup) {
          for (let i = 0; i < GRID_N; i++) {
            if (Math.random() < 0.26) {
              gridA[i] = 1;
              age[i] = 40 + Math.floor(Math.random() * 140);
            }
          }
        } else {
          // Showcase initial state: Gosper Glider Gun + Pulsar + R-Pentomino
          stampPattern(14, 16, 'gun');
          stampPattern(114, 28, 'pulsar');
          stampPattern(96, 68, 'rpentomino');
          stampPattern(30, 74, 'lwss');
        }
        aliveCount = countDiscreteNonZero();
      }
      updateTelemetry(true, 0);
    }

    function paintLeniaBlob(cx: number, cy: number, radius: number, strength: number): void {
      const rInt = Math.ceil(radius + 3);
      for (let dy = -rInt; dy <= rInt; dy++) {
        for (let dx = -rInt; dx <= rInt; dx++) {
          const d = Math.hypot(dx, dy) / radius;
          if (d <= 1.2) {
            const x = ((Math.round(cx + dx) % LENIA_W) + LENIA_W) % LENIA_W;
            const y = ((Math.round(cy + dy) % LENIA_H) + LENIA_H) % LENIA_H;
            const idx = y * LENIA_W + x;
            if (strength < 0) {
              leniaA[idx] = Math.max(0, leniaA[idx] - 0.5 * (1 - d / 1.2));
            } else {
              // Smooth asymmetric Orbium-like density lobe matched to LENIA_KERNEL (R=7, mu=0.26, sigma=0.044)
              const ang = Math.atan2(dy, dx);
              const rr = Math.hypot(dx - 0.14 * radius, dy) / radius;
              const bump = Math.exp(-Math.pow((rr - 0.34) / 0.34, 2));
              const val = Math.min(1, bump * (0.85 + 0.15 * Math.cos(ang)) * strength);
              leniaA[idx] = Math.max(leniaA[idx], val);
            }
          }
        }
      }
    }

    /* ── Simulation Stepper per Regime ────────────────────────────────────── */

    function stepStandardBS(): void {
      let alive = 0;
      let births = 0;
      let birthXSum = 0;

      for (let y = 0; y < GRID_H; y++) {
        const ym = (y === 0 ? GRID_H - 1 : y - 1) * GRID_W;
        const yc = y * GRID_W;
        const yp = (y === GRID_H - 1 ? 0 : y + 1) * GRID_W;

        for (let x = 0; x < GRID_W; x++) {
          const xm = x === 0 ? GRID_W - 1 : x - 1;
          const xp = x === GRID_W - 1 ? 0 : x + 1;

          const n =
            gridA[ym + xm] + gridA[ym + x] + gridA[ym + xp] +
            gridA[yc + xm] +                 gridA[yc + xp] +
            gridA[yp + xm] + gridA[yp + x] + gridA[yp + xp];

          const idx = yc + x;
          const cur = gridA[idx];
          const next = cur ? ((surviveMask >> n) & 1) : ((birthMask >> n) & 1);
          gridB[idx] = next;

          if (next) {
            alive++;
            if (!cur) {
              births++;
              birthXSum += x;
              age[idx] = 255;
            } else {
              // Gentle cool-down aging from hot cyan/white into mature hue
              age[idx] = age[idx] > 48 ? age[idx] - 3 : 48;
            }
          } else {
            age[idx] = age[idx] > 28 ? age[idx] - 28 : 0;
          }
        }
      }

      const tmp = gridA;
      gridA = gridB;
      gridB = tmp;
      aliveCount = alive;
      lastBirths = births;
      if (births > 0) birthCentroidX = birthXSum / (births * GRID_W);
      generation++;
    }

    function stepBriansBrain(): void {
      let firing = 0;
      let births = 0;
      let birthXSum = 0;

      for (let y = 0; y < GRID_H; y++) {
        const ym = (y === 0 ? GRID_H - 1 : y - 1) * GRID_W;
        const yc = y * GRID_W;
        const yp = (y === GRID_H - 1 ? 0 : y + 1) * GRID_W;
        for (let x = 0; x < GRID_W; x++) {
          const idx = yc + x;
          const cur = gridA[idx];
          if (cur === 1) {
            gridB[idx] = 2; // Firing -> Refractory
          } else if (cur === 2) {
            gridB[idx] = 0; // Refractory -> Off
          } else {
            const xm = x === 0 ? GRID_W - 1 : x - 1;
            const xp = x === GRID_W - 1 ? 0 : x + 1;
            let n = 0;
            if (gridA[ym + xm] === 1) n++;
            if (gridA[ym + x] === 1) n++;
            if (gridA[ym + xp] === 1) n++;
            if (gridA[yc + xm] === 1) n++;
            if (gridA[yc + xp] === 1) n++;
            if (gridA[yp + xm] === 1) n++;
            if (gridA[yp + x] === 1) n++;
            if (gridA[yp + xp] === 1) n++;
            if (n === 2) {
              gridB[idx] = 1;
              firing++;
              births++;
              birthXSum += x;
            } else {
              gridB[idx] = 0;
            }
          }
        }
      }

      const tmp = gridA;
      gridA = gridB;
      gridB = tmp;
      aliveCount = firing;
      lastBirths = births;
      if (births > 0) birthCentroidX = birthXSum / (births * GRID_W);
      generation++;
    }

    function stepWireworld(): void {
      let heads = 0;
      let headXSum = 0;

      for (let y = 0; y < GRID_H; y++) {
        const ym = (y === 0 ? GRID_H - 1 : y - 1) * GRID_W;
        const yc = y * GRID_W;
        const yp = (y === GRID_H - 1 ? 0 : y + 1) * GRID_W;
        for (let x = 0; x < GRID_W; x++) {
          const idx = yc + x;
          const cur = gridA[idx];
          if (cur === 0) {
            gridB[idx] = 0;
          } else if (cur === 1) {
            gridB[idx] = 2; // Head -> Tail
          } else if (cur === 2) {
            gridB[idx] = 3; // Tail -> Conductor
          } else {
            const xm = x === 0 ? GRID_W - 1 : x - 1;
            const xp = x === GRID_W - 1 ? 0 : x + 1;
            let h = 0;
            if (gridA[ym + xm] === 1) h++;
            if (gridA[ym + x] === 1) h++;
            if (gridA[ym + xp] === 1) h++;
            if (gridA[yc + xm] === 1) h++;
            if (gridA[yc + xp] === 1) h++;
            if (gridA[yp + xm] === 1) h++;
            if (gridA[yp + x] === 1) h++;
            if (gridA[yp + xp] === 1) h++;
            if (h === 1 || h === 2) {
              gridB[idx] = 1;
              heads++;
              headXSum += x;
            } else {
              gridB[idx] = 3;
            }
          }
        }
      }

      const tmp = gridA;
      gridA = gridB;
      gridB = tmp;
      aliveCount = heads;
      lastBirths = heads;
      if (heads > 0) birthCentroidX = headXSum / (heads * GRID_W);
      generation++;
    }

    function stepCyclicEcology(): void {
      let flips = 0;
      let flipXSum = 0;

      for (let y = 0; y < GRID_H; y++) {
        const ym = (y === 0 ? GRID_H - 1 : y - 1) * GRID_W;
        const yc = y * GRID_W;
        const yp = (y === GRID_H - 1 ? 0 : y + 1) * GRID_W;
        for (let x = 0; x < GRID_W; x++) {
          const idx = yc + x;
          const cur = gridA[idx];
          const pred = cur === 4 ? 0 : cur + 1;
          const xm = x === 0 ? GRID_W - 1 : x - 1;
          const xp = x === GRID_W - 1 ? 0 : x + 1;

          let n = 0;
          if (gridA[ym + xm] === pred) n++;
          if (gridA[ym + x] === pred) n++;
          if (gridA[ym + xp] === pred) n++;
          if (gridA[yc + xm] === pred) n++;
          if (gridA[yc + xp] === pred) n++;
          if (gridA[yp + xm] === pred) n++;
          if (gridA[yp + x] === pred) n++;
          if (gridA[yp + xp] === pred) n++;

          if (n >= 3) {
            gridB[idx] = pred;
            flips++;
            flipXSum += x;
          } else {
            gridB[idx] = cur;
          }
        }
      }

      const tmp = gridA;
      gridA = gridB;
      gridB = tmp;
      aliveCount = flips;
      lastBirths = flips;
      if (flips > 0) birthCentroidX = flipXSum / (flips * GRID_W);
      generation++;
    }

    function stepTurmites(): void {
      const stepsPerTick = host.isPaused() ? 1 : 8;
      let writes = 0;
      let writeXSum = 0;

      for (let s = 0; s < stepsPerTick; s++) {
        for (let t = 0; t < turmCount; t++) {
          const x = turmX[t];
          const y = turmY[t];
          const idx = y * GRID_W + x;
          const cellOn = gridA[idx] > 0 ? 1 : 0;
          const st = turmState[t];
          const rule = turmRule[t];

          let nextColor = 0;
          let turn = 0; // 0=straight, 1=right, 2=uturn, 3=left
          let nextState = 0;

          if (rule === 0) {
            // Classic spiral/highway turmite {{{1,2,0},{1,2,1}},{{0,1,0},{0,8,1}}}
            if (st === 0) {
              if (cellOn === 0) { nextColor = 1; turn = 1; nextState = 0; }
              else { nextColor = 1; turn = 1; nextState = 1; }
            } else {
              if (cellOn === 0) { nextColor = 0; turn = 0; nextState = 0; }
              else { nextColor = 0; turn = 3; nextState = 1; }
            }
          } else if (rule === 1) {
            // Chaotic corridor weaver
            if (st === 0) {
              if (cellOn === 0) { nextColor = 2; turn = 1; nextState = 1; }
              else { nextColor = 0; turn = 3; nextState = 0; }
            } else {
              if (cellOn === 0) { nextColor = 3; turn = 0; nextState = 1; }
              else { nextColor = 1; turn = 1; nextState = 0; }
            }
          } else {
            // Fibonacci crystalline builder
            if (st === 0) {
              if (cellOn === 0) { nextColor = 4; turn = 3; nextState = 1; }
              else { nextColor = 1; turn = 1; nextState = 1; }
            } else {
              if (cellOn === 0) { nextColor = 2; turn = 1; nextState = 0; }
              else { nextColor = 0; turn = 0; nextState = 0; }
            }
          }

          gridA[idx] = nextColor;
          if (nextColor > 0) {
            writes++;
            writeXSum += x;
          }
          const ndir = (turmDir[t] + turn) & 3;
          turmDir[t] = ndir;
          turmState[t] = nextState;

          let nx = x;
          let ny = y;
          if (ndir === 0) ny = y === 0 ? GRID_H - 1 : y - 1;
          else if (ndir === 1) nx = x === GRID_W - 1 ? 0 : x + 1;
          else if (ndir === 2) ny = y === GRID_H - 1 ? 0 : y + 1;
          else nx = x === 0 ? GRID_W - 1 : x - 1;
          turmX[t] = nx;
          turmY[t] = ny;
        }
        generation++;
      }
      aliveCount = countDiscreteNonZero();
      lastBirths = writes;
      if (writes > 0) birthCentroidX = writeXSum / (writes * GRID_W);
    }

    function stepLenia(): void {
      const { dx, dy, w, len } = LENIA_KERNEL;
      const mu = 0.26;
      const sigma = 0.044;
      const inv2SigSq = 1 / (2 * sigma * sigma);
      const dtLenia = 0.1;

      let active = 0;
      let deltaSum = 0;
      let deltaXSum = 0;

      for (let y = 0; y < LENIA_H; y++) {
        const rowOff = y * LENIA_W;
        for (let x = 0; x < LENIA_W; x++) {
          let conv = 0;
          for (let k = 0; k < len; k++) {
            let nx = x + dx[k];
            if (nx < 0) nx += LENIA_W;
            else if (nx >= LENIA_W) nx -= LENIA_W;

            let ny = y + dy[k];
            if (ny < 0) ny += LENIA_H;
            else if (ny >= LENIA_H) ny -= LENIA_H;

            conv += leniaA[ny * LENIA_W + nx] * w[k];
          }
          const diff = conv - mu;
          const growth = 2 * Math.exp(-(diff * diff) * inv2SigSq) - 1;
          const cur = leniaA[rowOff + x];
          let next = cur + dtLenia * growth;
          if (next < 0) next = 0;
          else if (next > 1) next = 1;
          leniaB[rowOff + x] = next;

          if (next > 0.15) active++;
          const d = next - cur;
          if (d > 0.02) {
            deltaSum += d;
            deltaXSum += x * d;
          }
        }
      }

      const tmp = leniaA;
      leniaA = leniaB;
      leniaB = tmp;
      aliveCount = active;
      lastBirths = Math.round(deltaSum * 10);
      if (deltaSum > 0.001) birthCentroidX = deltaXSum / (deltaSum * LENIA_W);
      generation++;
    }

    function stepOnceSimulation(): void {
      switch (activeRegime) {
        case 'lenia':
          stepLenia();
          break;
        case 'brians-brain':
          stepBriansBrain();
          break;
        case 'wireworld':
          stepWireworld();
          break;
        case 'cyclic':
          stepCyclicEcology();
          break;
        case 'turmites':
          stepTurmites();
          break;
        default:
          stepStandardBS();
          break;
      }
    }

    function applyPointerPaint(p: PointerInput, isClick: boolean): void {
      if (width <= 0 || height <= 0) return;
      const u = clampFinite(p.u, 0, 0.9999, 0.5);
      const v = clampFinite(p.v, 0, 0.9999, 0.5);

      if (activeRegime === 'lenia') {
        const lx = Math.floor(u * LENIA_W);
        const ly = Math.floor(v * LENIA_H);
        if (brush === 'erase' || p.shiftKey) {
          paintLeniaBlob(lx, ly, 5.5, -1);
        } else {
          paintLeniaBlob(lx, ly, 5.8, 0.95);
        }
        aliveCount = countLeniaMass();
        updateTelemetry(true, 0);
        if (isClick) triggerBirthChime(0.055, u, true);
        return;
      }

      const gx = Math.floor(u * GRID_W);
      const gy = Math.floor(v * GRID_H);

      if (activeRegime === 'wireworld') {
        if (brush === 'erase') {
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) setDiscreteCell(gx + dx, gy + dy, 0, 0);
          }
        } else if (p.shiftKey) {
          // Shift-click fires an electron head on wire
          setDiscreteCell(gx, gy, 1, 255);
          if (isClick) triggerBirthChime(0.06, u, true);
        } else {
          setDiscreteCell(gx, gy, 3, 220);
        }
        return;
      }

      if (activeRegime === 'turmites' && isClick && brush !== 'erase') {
        if (turmCount < MAX_TURMITES) {
          turmX[turmCount] = gx;
          turmY[turmCount] = gy;
          turmDir[turmCount] = Math.floor(Math.random() * 4);
          turmState[turmCount] = 0;
          turmRule[turmCount] = turmCount % 3;
          turmCount++;
        } else {
          const idx = generation % MAX_TURMITES;
          turmX[idx] = gx;
          turmY[idx] = gy;
        }
        triggerBirthChime(0.06, u, true);
        return;
      }

      if (brush === 'erase') {
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) setDiscreteCell(gx + dx, gy + dy, 0, 0);
        }
      } else if (brush === 'draw') {
        const val = activeRegime === 'cyclic' ? (generation % 5) : 1;
        setDiscreteCell(gx, gy, val, 255);
        setDiscreteCell(gx + 1, gy, val, 255);
        setDiscreteCell(gx, gy + 1, val, 255);
        if (isClick) triggerBirthChime(0.05, u, true);
      } else if (isClick) {
        stampPattern(gx, gy, brush);
        triggerBirthChime(0.07, u, true);
      }
    }

    function applyRulePreset(presetId: string): void {
      const map: Record<string, string> = {
        life: 'B3/S23',
        highlife: 'B36/S23',
        seeds: 'B2/S',
        daynight: 'B3678/S34678',
      };
      const ruleStr = map[presetId];
      if (!ruleStr) return;
      const parsed = parseBSRule(ruleStr);
      if (parsed.valid) {
        birthMask = parsed.birthMask;
        surviveMask = parsed.surviveMask;
        canonicalRule = parsed.canonical;
        host.setParam('customRule', canonicalRule);
        if (activeRegime === 'standard') {
          seedActiveRegime(presetId !== 'life');
        }
        updateTelemetry(true, 0);
      }
    }

    seedActiveRegime(false);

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
          case 'customRule': {
            const parsed = parseBSRule(value);
            if (parsed.valid) {
              birthMask = parsed.birthMask;
              surviveMask = parsed.surviveMask;
              canonicalRule = parsed.canonical;
              updateTelemetry(true, 0);
            } else {
              warnOnce('ca-invalid-bs-rule', `Ignored invalid B/S rule input: ${String(value).slice(0, 32)}`);
            }
            break;
          }
          case 'plusRegime': {
            const raw = String(value);
            if (
              raw === 'lenia' ||
              raw === 'brians-brain' ||
              raw === 'wireworld' ||
              raw === 'cyclic' ||
              raw === 'turmites'
            ) {
              plusRegime = raw;
              if (host.isPlus()) {
                activeRegime = plusRegime;
                seedActiveRegime(false);
              }
            }
            break;
          }
          case 'brush': {
            const raw = String(value);
            if (
              raw === 'draw' ||
              raw === 'erase' ||
              raw === 'glider' ||
              raw === 'gun' ||
              raw === 'pulsar' ||
              raw === 'rpentomino' ||
              raw === 'lwss'
            ) {
              brush = raw;
            }
            break;
          }
          case 'speed':
            stepRateHz = clampFinite(value, 1, 60, 18);
            break;
          case 'palette': {
            const raw = String(value);
            if (raw === 'cyber' || raw === 'bio' || raw === 'thermal' || raw === 'monolith') {
              paletteId = raw;
              paletteLUT = buildPaletteLUT(paletteId);
            }
            break;
          }
          case 'gridLines':
            gridLines = Boolean(value);
            break;
        }
      },

      onPreset(controlId, presetId) {
        if (controlId === 'rulePreset') {
          applyRulePreset(presetId);
        }
      },

      onAction(id) {
        if (id === 'seedSoup') {
          seedActiveRegime(true);
        } else if (id === 'clearGrid') {
          gridA.fill(0);
          gridB.fill(0);
          age.fill(0);
          leniaA.fill(0);
          leniaB.fill(0);
          generation = 0;
          aliveCount = 0;
          updateTelemetry(true, 0);
        }
      },

      onReset() {
        seedActiveRegime(false);
      },

      onPlusChange(active) {
        activeRegime = active ? plusRegime : 'standard';
        host.setStatus(active ? 'PLUS' : 'LIVE', active ? 'pink' : 'cyan');
        seedActiveRegime(false);
      },

      onPointerDown(p) {
        pointer = p;
        applyPointerPaint(p, true);
      },

      onPointerMove(p) {
        pointer = p;
        if (p.down && (brush === 'draw' || brush === 'erase' || activeRegime === 'lenia' || activeRegime === 'wireworld')) {
          applyPointerPaint(p, false);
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
          seedActiveRegime(true);
        } else if (k.key === 'c' || k.key === 'C') {
          gridA.fill(0);
          age.fill(0);
          leniaA.fill(0);
          aliveCount = 0;
          updateTelemetry(true, 0);
        }
      },

      update(dt, elapsed) {
        if (host.isPaused()) {
          // Crisp HUD single-step: advance exactly 1 deterministic generation
          stepOnceSimulation();
          updateTelemetry(true, elapsed);
          return;
        }

        const safeDt = clampFinite(dt, 0, 0.1, 1 / 60);
        const effectiveHz = activeRegime === 'lenia' ? Math.min(30, stepRateHz) : stepRateHz;
        stepAccum += safeDt * effectiveHz;
        const maxSteps = activeRegime === 'lenia' ? 2 : 4;
        let steps = 0;

        while (stepAccum >= 1 && steps < maxSteps) {
          stepAccum -= 1;
          stepOnceSimulation();
          steps++;
        }
        if (stepAccum > 2) stepAccum = 0;

        if (steps > 0 && lastBirths > 12) {
          const normIntensity = Math.min(0.065, 0.012 + (lastBirths / 600) * 0.05);
          triggerBirthChime(normIntensity, birthCentroidX, false);
        }

        updateTelemetry(false, elapsed);
      },

      render() {
        const ctx = host.ctx2d;
        if (!ctx || width <= 0 || height <= 0) return;

        ctx.fillStyle = '#06080e';
        ctx.fillRect(0, 0, width, height);

        if (activeRegime === 'lenia') {
          if (leniaAux && leniaImg && leniaPixels) {
            for (let i = 0; i < LENIA_N; i++) {
              const v = Math.max(0, Math.min(255, Math.round(leniaA[i] * 255)));
              leniaPixels[i] = paletteLUT[v];
            }
            leniaAux.ctx.putImageData(leniaImg, 0, 0);
            ctx.imageSmoothingEnabled = true;
            ctx.drawImage(leniaAux.canvas, 0, 0, width, height);
          }
        } else {
          if (discreteAux && discreteImg && discretePixels) {
            if (activeRegime === 'standard') {
              for (let i = 0; i < GRID_N; i++) {
                const a = age[i];
                if (gridA[i]) {
                  discretePixels[i] = paletteLUT[Math.max(48, a)];
                } else if (a > 0) {
                  // Phosphor afterglow trail
                  const fade = a >> 2;
                  discretePixels[i] = packRGBA(6 + (fade >> 1), 12 + fade, 24 + fade);
                } else {
                  discretePixels[i] = paletteLUT[0];
                }
              }
            } else if (activeRegime === 'brians-brain') {
              for (let i = 0; i < GRID_N; i++) {
                discretePixels[i] = BRIAN_COLORS[gridA[i] < 3 ? gridA[i] : 0];
              }
            } else if (activeRegime === 'wireworld') {
              for (let i = 0; i < GRID_N; i++) {
                discretePixels[i] = WIREWORLD_COLORS[gridA[i] & 3];
              }
            } else if (activeRegime === 'cyclic') {
              for (let i = 0; i < GRID_N; i++) {
                discretePixels[i] = CYCLIC_COLORS[gridA[i] % 5];
              }
            } else {
              // turmites
              for (let i = 0; i < GRID_N; i++) {
                const v = gridA[i];
                discretePixels[i] = v < 5 ? TURMITE_COLORS[v] : TURMITE_BG;
              }
            }
            discreteAux.ctx.putImageData(discreteImg, 0, 0);
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(discreteAux.canvas, 0, 0, width, height);
          }

          // Subtle grid lines when zoomed enough
          if (gridLines) {
            const cellW = width / GRID_W;
            const cellH = height / GRID_H;
            if (cellW >= 4 && cellH >= 4) {
              ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
              ctx.lineWidth = 1;
              ctx.beginPath();
              for (let gx = 1; gx < GRID_W; gx += 4) {
                const px = gx * cellW;
                ctx.moveTo(px, 0);
                ctx.lineTo(px, height);
              }
              for (let gy = 1; gy < GRID_H; gy += 4) {
                const py = gy * cellH;
                ctx.moveTo(0, py);
                ctx.lineTo(width, py);
              }
              ctx.stroke();
            }
          }

          // Highlight active turmite heads
          if (activeRegime === 'turmites') {
            const cellW = width / GRID_W;
            const cellH = height / GRID_H;
            ctx.fillStyle = '#ffffff';
            for (let t = 0; t < turmCount; t++) {
              const px = (turmX[t] + 0.5) * cellW;
              const py = (turmY[t] + 0.5) * cellH;
              ctx.beginPath();
              ctx.arc(px, py, Math.max(3, cellW * 0.7), 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }

        // Hover cursor reticle
        if (pointer.inside) {
          ctx.strokeStyle = brush === 'erase' ? '#ff2a85' : '#00f0ff';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(pointer.x - 8, pointer.y - 8, 16, 16);
        }
      },

      dispose() {
        gridA.fill(0);
        gridB.fill(0);
        leniaA.fill(0);
        leniaB.fill(0);
      },
    };
  },
};

export default cellularAutomataPlugin;
