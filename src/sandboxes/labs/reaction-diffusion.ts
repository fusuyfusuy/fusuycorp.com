/**
 * Greenroom Chaos Lab — Gray-Scott Reaction-Diffusion Morphogenesis.
 * Ground-up pure TypedArray PDE solver (Alan Turing 1952 / John Pearson 1993):
 * - Ping-pong Float32Array 9-point stencil Laplacian solver on toroidal grid
 * - 6 curated Standard chemical phases (Coral, Mitosis, Maze, Spots, Waves, Solitons)
 * - Plus Mode: unlocks 2 extra exotic phases (Spirals, Crystal = 8 total),
 *   higher-res 240x180 grid, live Prismatic & Iridescent spectrum mappers,
 *   3D Sobel specular surface relief, and continuous (F, k) Auto-Mutation
 * - Direct Uint32Array ImageData blitting via managed AuxCanvas (zero per-frame GC)
 */

import { clampFinite } from '../engine/diagnostics.ts';
import type {
  CanvasSize,
  ControlSpec,
  PointerInput,
  SandboxHostApi,
  SandboxPlugin,
} from '../engine/types.ts';

type PresetId =
  | 'coral'
  | 'mitosis'
  | 'maze'
  | 'spots'
  | 'waves'
  | 'solitons'
  | 'spirals'
  | 'crystal';

type PaletteId =
  | 'bioneon'
  | 'thermal'
  | 'oceanic'
  | 'acidlime'
  | 'obsidian'
  | 'prismatic'
  | 'iridescent';

type BrushTool = 'seed' | 'erase' | 'ring';

interface ChemicalPreset {
  readonly id: PresetId;
  readonly f: number;
  readonly k: number;
  readonly du: number;
  readonly dv: number;
  readonly seedPattern: 'cluster' | 'ring' | 'grid' | 'slash';
  readonly plusOnly?: boolean;
}

const PRESETS: Record<PresetId, ChemicalPreset> = {
  coral: { id: 'coral', f: 0.0545, k: 0.062, du: 1.0, dv: 0.5, seedPattern: 'cluster' },
  mitosis: { id: 'mitosis', f: 0.0367, k: 0.0649, du: 1.0, dv: 0.5, seedPattern: 'grid' },
  maze: { id: 'maze', f: 0.029, k: 0.057, du: 1.0, dv: 0.5, seedPattern: 'slash' },
  spots: { id: 'spots', f: 0.035, k: 0.065, du: 1.0, dv: 0.5, seedPattern: 'grid' },
  waves: { id: 'waves', f: 0.014, k: 0.045, du: 1.0, dv: 0.5, seedPattern: 'ring' },
  solitons: { id: 'solitons', f: 0.03, k: 0.062, du: 1.0, dv: 0.5, seedPattern: 'grid' },
  spirals: { id: 'spirals', f: 0.018, k: 0.051, du: 1.0, dv: 0.5, seedPattern: 'slash', plusOnly: true },
  crystal: { id: 'crystal', f: 0.042, k: 0.06, du: 1.0, dv: 0.5, seedPattern: 'ring', plusOnly: true },
};

const VALID_PRESETS = new Set<PresetId>([
  'coral',
  'mitosis',
  'maze',
  'spots',
  'waves',
  'solitons',
  'spirals',
  'crystal',
]);

const VALID_PALETTES = new Set<PaletteId>([
  'bioneon',
  'thermal',
  'oceanic',
  'acidlime',
  'obsidian',
  'prismatic',
  'iridescent',
]);

const VALID_TOOLS = new Set<BrushTool>(['seed', 'erase', 'ring']);

// Safe (F, k) morphogenesis trajectory waypoints for Plus Mode Auto-Mutation
const MUTATION_WAYPOINTS: ReadonlyArray<readonly [number, number]> = [
  [0.0545, 0.062], // coral
  [0.0367, 0.0649], // mitosis
  [0.029, 0.057], // maze
  [0.022, 0.053], // spiral waves
  [0.034, 0.061], // solitons
  [0.042, 0.06], // crystal
];

function packRgba(r: number, g: number, b: number, a = 255): number {
  return ((a & 255) << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function hsvToRgb(h: number, s: number, v: number): [number, number, number] {
  const hh = ((h % 1) + 1) % 1;
  const i = Math.floor(hh * 6);
  const f = hh * 6 - i;
  const p = v * (1 - s);
  const q = v * (1 - f * s);
  const t = v * (1 - (1 - f) * s);
  let r = v;
  let g = t;
  let b = p;
  switch (i % 6) {
    case 0:
      r = v;
      g = t;
      b = p;
      break;
    case 1:
      r = q;
      g = v;
      b = p;
      break;
    case 2:
      r = p;
      g = v;
      b = t;
      break;
    case 3:
      r = p;
      g = q;
      b = v;
      break;
    case 4:
      r = t;
      g = p;
      b = v;
      break;
    case 5:
      r = v;
      g = p;
      b = q;
      break;
  }
  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}

function buildGradientLut(
  stops: ReadonlyArray<readonly [number, number, number, number]>,
  target: Uint32Array
): void {
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    let lo = stops[0];
    let hi = stops[stops.length - 1];
    for (let s = 0; s < stops.length - 1; s++) {
      if (t >= stops[s][0] && t <= stops[s + 1][0]) {
        lo = stops[s];
        hi = stops[s + 1];
        break;
      }
    }
    const span = Math.max(1e-6, hi[0] - lo[0]);
    const f = Math.min(1, Math.max(0, (t - lo[0]) / span));
    target[i] = packRgba(
      Math.round(lerp(lo[1], hi[1], f)),
      Math.round(lerp(lo[2], hi[2], f)),
      Math.round(lerp(lo[3], hi[3], f)),
      255
    );
  }
}

const STATIC_STOPS: Record<
  Exclude<PaletteId, 'prismatic' | 'iridescent'>,
  ReadonlyArray<readonly [number, number, number, number]>
> = {
  bioneon: [
    [0.0, 5, 6, 12],
    [0.24, 24, 10, 56],
    [0.5, 255, 42, 133],
    [0.78, 0, 240, 255],
    [1.0, 240, 255, 255],
  ],
  thermal: [
    [0.0, 5, 5, 10],
    [0.25, 92, 12, 54],
    [0.52, 232, 62, 34],
    [0.8, 255, 214, 20],
    [1.0, 255, 254, 235],
  ],
  oceanic: [
    [0.0, 4, 10, 20],
    [0.28, 8, 52, 92],
    [0.58, 0, 185, 215],
    [0.85, 120, 255, 224],
    [1.0, 235, 255, 252],
  ],
  acidlime: [
    [0.0, 6, 8, 6],
    [0.28, 18, 56, 22],
    [0.58, 108, 204, 42],
    [0.84, 198, 255, 58],
    [1.0, 248, 255, 222],
  ],
  obsidian: [
    [0.0, 6, 6, 8],
    [0.3, 46, 36, 20],
    [0.62, 196, 146, 34],
    [0.86, 255, 230, 88],
    [1.0, 255, 252, 236],
  ],
};

const RD_CONTROLS: readonly ControlSpec[] = [
  {
    kind: 'readout',
    id: 'telemetry',
    columns: 3,
    items: [
      { id: 'feedReadout', label: { tr: 'BESLEME (F)', en: 'FEED (F)' }, value: '0.0545', tone: 'pink' },
      { id: 'killReadout', label: { tr: 'ÖLÜM (k)', en: 'KILL (k)' }, value: '0.0620', tone: 'cyan' },
      { id: 'massReadout', label: { tr: 'AKTİF V', en: 'ACTIVE V' }, value: '0.0%', tone: 'yellow' },
    ],
  },
  {
    kind: 'preset',
    id: 'preset',
    label: { tr: 'KİMYASAL MORFOGENEZ FAZLARI', en: 'CHEMICAL MORPHOGENESIS PHASES' },
    activeId: 'coral',
    columns: 2,
    options: [
      { id: 'coral', label: { tr: 'MERCAN (CORAL)', en: 'CORAL' }, accent: '#ff2a85' },
      { id: 'mitosis', label: { tr: 'MİTOZ BÖLÜNME', en: 'MITOSIS' } },
      { id: 'maze', label: { tr: 'LABİRENT', en: 'MAZE' } },
      { id: 'spots', label: { tr: 'LEOPAR BENEK', en: 'SPOTS' } },
      { id: 'waves', label: { tr: 'DALGA PULSU', en: 'WAVES' } },
      { id: 'solitons', label: { tr: 'SOLİTONLAR', en: 'SOLITONS' } },
      { id: 'spirals', label: { tr: '⚡ SPİRAL DALGA', en: '⚡ SPIRALS' }, plusOnly: true },
      { id: 'crystal', label: { tr: '⚡ KRİSTAL AĞ', en: '⚡ CRYSTAL' }, plusOnly: true },
    ],
  },
  {
    kind: 'select',
    id: 'palette',
    label: { tr: 'RENK SPEKTRUMU', en: 'COLOR SPECTRUM' },
    value: 'bioneon',
    options: [
      { value: 'bioneon', label: { tr: 'Biyo-Neon (Pembe/Siyan)', en: 'Bio-Neon (Pink/Cyan)' } },
      { value: 'thermal', label: { tr: 'Termal Plazma', en: 'Thermal Plasma' } },
      { value: 'oceanic', label: { tr: 'Okyanus Biyolüminesans', en: 'Oceanic Bioluminescence' } },
      { value: 'acidlime', label: { tr: 'Asit Klorofil', en: 'Acid Lime' } },
      { value: 'obsidian', label: { tr: 'Obsidyen Altın', en: 'Obsidian Gold' } },
      { value: 'prismatic', label: { tr: '⚡ Canlı Prizma Spektrumu', en: '⚡ Live Prismatic Spectrum' }, plusOnly: true },
      { value: 'iridescent', label: { tr: '⚡ İridesan Yanardöner', en: '⚡ Iridescent Morph' }, plusOnly: true },
    ],
  },
  {
    kind: 'select',
    id: 'brush',
    label: { tr: 'KİMYASAL FIRÇA', en: 'CHEMICAL BRUSH' },
    value: 'seed',
    options: [
      { value: 'seed', label: { tr: '🧪 V Aktivatörü Ekle', en: '🧪 Paint V Activator' } },
      { value: 'ring', label: { tr: '⭕ Halka Darbesi', en: '⭕ Ring Pulse Seed' } },
      { value: 'erase', label: { tr: '🧼 U ile Sıfırla (Sil)', en: '🧼 Flush with U (Erase)' } },
    ],
  },
  {
    kind: 'slider',
    id: 'feed',
    label: { tr: 'BESLEME ORANI (F)', en: 'FEED RATE (F)' },
    min: 0.01,
    max: 0.09,
    step: 0.0005,
    value: 0.0545,
    precision: 4,
  },
  {
    kind: 'slider',
    id: 'kill',
    label: { tr: 'ÖLÜM ORANI (k)', en: 'KILL RATE (k)' },
    min: 0.035,
    max: 0.072,
    step: 0.0005,
    value: 0.062,
    precision: 4,
  },
  {
    kind: 'slider',
    id: 'stepsPerFrame',
    label: { tr: 'ÇÖZÜCÜ HIZI', en: 'SOLVER STEPS' },
    min: 2,
    max: 20,
    step: 1,
    value: 10,
  },
  {
    kind: 'slider',
    id: 'brushSize',
    label: { tr: 'FIRÇA YARIÇAPI', en: 'BRUSH RADIUS' },
    min: 3,
    max: 24,
    step: 1,
    value: 9,
  },
  {
    kind: 'toggle',
    id: 'autoMutate',
    label: { tr: '⚡ OTO-KİMYASAL MUTASYON', en: '⚡ AUTO-MUTATE (F, k)' },
    value: false,
    plusOnly: true,
  },
  {
    kind: 'slider',
    id: 'mutateRate',
    label: { tr: '⚡ MUTASYON HIZI', en: '⚡ MUTATION SPEED' },
    min: 0.1,
    max: 2.0,
    step: 0.05,
    value: 0.45,
    precision: 2,
    plusOnly: true,
  },
  {
    kind: 'toggle',
    id: 'surfaceRelief',
    label: { tr: '⚡ 3D YÜZEY KABARTMASI', en: '⚡ 3D SOBEL RELIEF' },
    value: true,
    plusOnly: true,
  },
  {
    kind: 'button',
    id: 'reseed',
    label: { tr: '🧬 YENİ KÜLTÜR EK', en: '🧬 SEED CULTURE' },
    variant: 'accent',
  },
];

const reactionDiffusionPlugin: SandboxPlugin = {
  slug: 'reaction-diffusion',
  backend: 'canvas2d',
  hudTitle: { tr: 'GRAY-SCOTT TURİNG HUD', en: 'GRAY-SCOTT TURING HUD' },
  tip: {
    tr: '💡 İPUCU: Tuval üzerinde sürükleyerek V kimyasalı ekin; Plus Modu 8 faz, canlı spektrum ve oto-mutasyon açar.',
    en: '💡 TIP: Drag across the petri dish to seed V chemical; Plus Mode unlocks 8 phases, live spectrum & auto-mutation.',
  },
  accentColor: '#ff2a85',
  controls: RD_CONTROLS,
  cursor: 'crosshair',
  maxDpr: 2,
  maxDt: 0.05,
  showTransport: true,
  showAudioToggle: false,

  create(host: SandboxHostApi) {
    let stageW = Math.max(0, host.getSize().width);
    let stageH = Math.max(0, host.getSize().height);

    let gw = host.isPlus() ? 240 : 192;
    let gh = host.isPlus() ? 180 : 144;
    let u0 = new Float32Array(gw * gh);
    let v0 = new Float32Array(gw * gh);
    let u1 = new Float32Array(gw * gh);
    let v1 = new Float32Array(gw * gh);

    let aux = host.createAuxCanvas(gw, gh);
    let imgData: ImageData | null = aux ? aux.ctx.createImageData(gw, gh) : null;
    let pixels32: Uint32Array | null = imgData ? new Uint32Array(imgData.data.buffer) : null;
    const lut = new Uint32Array(256);

    let activePreset: PresetId = 'coral';
    let palette: PaletteId = 'bioneon';
    let brush: BrushTool = 'seed';
    let feed = PRESETS.coral.f;
    let kill = PRESETS.coral.k;
    let du = PRESETS.coral.du;
    let dv = PRESETS.coral.dv;
    let stepsPerFrame = 10;
    let brushSize = 9;
    let autoMutate = false;
    let mutateRate = 0.45;
    let surfaceRelief = true;

    let mutatePhase = 0;
    let activeMass = 0;
    let lastReadoutTime = -1;
    let pointerSnapshot: PointerInput = { ...host.getPointer() };
    let rngState = 0x7051a943;

    function nextRand(): number {
      let x = rngState | 0;
      x ^= x << 13;
      x ^= x >>> 17;
      x ^= x << 5;
      rngState = x;
      return (x >>> 0) * 2.3283064365386963e-10;
    }

    function updatePaletteLut(elapsed: number): void {
      if (palette === 'prismatic' || palette === 'iridescent') {
        const shift = (elapsed * 0.08) % 1;
        for (let i = 0; i < 256; i++) {
          const t = i / 255;
          if (t < 0.04) {
            lut[i] = packRgba(5, 6, 10, 255);
          } else if (palette === 'prismatic') {
            const hue = (shift + t * 0.85) % 1;
            const sat = 0.85 - t * 0.15;
            const val = Math.min(1, 0.18 + Math.pow(t, 0.65) * 0.85);
            const [r, g, b] = hsvToRgb(hue, sat, val);
            lut[i] = packRgba(r, g, b, 255);
          } else {
            const hue = (0.52 + Math.sin(t * Math.PI * 2 + shift * Math.PI * 2) * 0.22 + 1) % 1;
            const val = Math.min(1, 0.1 + Math.pow(t, 0.72) * 0.92);
            const [r, g, b] = hsvToRgb(hue, 0.78, val);
            lut[i] = packRgba(r, g, b, 255);
          }
        }
      } else {
        buildGradientLut(STATIC_STOPS[palette], lut);
      }
    }

    function allocateGrid(nextW: number, nextH: number): void {
      gw = nextW;
      gh = nextH;
      const n = gw * gh;
      u0 = new Float32Array(n);
      v0 = new Float32Array(n);
      u1 = new Float32Array(n);
      v1 = new Float32Array(n);
      if (aux) {
        aux.resize(gw, gh);
      } else {
        aux = host.createAuxCanvas(gw, gh);
      }
      imgData = aux ? aux.ctx.createImageData(gw, gh) : null;
      pixels32 = imgData ? new Uint32Array(imgData.data.buffer) : null;
    }

    function stampDisc(cx: number, cy: number, radius: number, mode: BrushTool): void {
      const r = Math.max(1, Math.round(radius));
      const rSq = r * r;
      const innerSq = Math.max(0, (r - 2.2) * (r - 2.2));
      for (let dy = -r; dy <= r; dy++) {
        const y = (cy + dy + gh * 4) % gh;
        const rowOff = y * gw;
        for (let dx = -r; dx <= r; dx++) {
          const d2 = dx * dx + dy * dy;
          if (d2 > rSq) continue;
          if (mode === 'ring' && d2 < innerSq) continue;
          const x = (cx + dx + gw * 4) % gw;
          const idx = rowOff + x;
          if (mode === 'erase') {
            u0[idx] = 1.0;
            v0[idx] = 0.0;
          } else {
            u0[idx] = 0.5 + (nextRand() - 0.5) * 0.06;
            v0[idx] = 0.28 + nextRand() * 0.12;
          }
        }
      }
    }

    function seedCulture(pattern: ChemicalPreset['seedPattern']): void {
      u0.fill(1.0);
      v0.fill(0.0);
      const cx = Math.floor(gw * 0.5);
      const cy = Math.floor(gh * 0.5);

      if (pattern === 'cluster') {
        stampDisc(cx, cy, Math.max(6, Math.round(gw * 0.05)), 'seed');
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2 + 0.3;
          const dist = Math.min(gw, gh) * 0.16;
          stampDisc(
            Math.round(cx + Math.cos(ang) * dist),
            Math.round(cy + Math.sin(ang) * dist),
            4,
            'seed'
          );
        }
      } else if (pattern === 'ring') {
        stampDisc(cx, cy, Math.round(Math.min(gw, gh) * 0.22), 'ring');
        stampDisc(cx, cy, 4, 'seed');
      } else if (pattern === 'grid') {
        const cols = 4;
        const rows = 3;
        for (let gy = 0; gy < rows; gy++) {
          for (let gx = 0; gx < cols; gx++) {
            const sx = Math.round(((gx + 0.5) / cols) * gw + (nextRand() - 0.5) * 8);
            const sy = Math.round(((gy + 0.5) / rows) * gh + (nextRand() - 0.5) * 8);
            stampDisc(sx, sy, 4, 'seed');
          }
        }
      } else {
        // Diagonal asymmetric slash ideal for mazes & spirals
        const steps = 26;
        for (let i = 0; i < steps; i++) {
          const t = i / (steps - 1) - 0.5;
          const sx = Math.round(cx + t * gw * 0.34);
          const sy = Math.round(cy + Math.sin(t * 5) * gh * 0.16);
          stampDisc(sx, sy, 3, 'seed');
        }
      }

      // Pre-warm PDE so emergent morphology is immediately vivid on frame 1
      stepPde(180);
    }

    function stepPde(iterations: number): void {
      const w = gw;
      const h = gh;
      const f = feed;
      const k = kill;
      const fk = f + k;
      const dU = du;
      const dV = dv;
      const dtSim = 1.0;

      for (let iter = 0; iter < iterations; iter++) {
        for (let y = 0; y < h; y++) {
          const yUp = (y === 0 ? h - 1 : y - 1) * w;
          const yMid = y * w;
          const yDn = (y === h - 1 ? 0 : y + 1) * w;

          for (let x = 0; x < w; x++) {
            const xL = x === 0 ? w - 1 : x - 1;
            const xR = x === w - 1 ? 0 : x + 1;
            const idx = yMid + x;

            const u = u0[idx];
            const v = v0[idx];

            // Weighted 9-point isotropic Laplacian stencil
            const lapU =
              (u0[yMid + xL] + u0[yMid + xR] + u0[yUp + x] + u0[yDn + x]) * 0.2 +
              (u0[yUp + xL] + u0[yUp + xR] + u0[yDn + xL] + u0[yDn + xR]) * 0.05 -
              u;

            const lapV =
              (v0[yMid + xL] + v0[yMid + xR] + v0[yUp + x] + v0[yDn + x]) * 0.2 +
              (v0[yUp + xL] + v0[yUp + xR] + v0[yDn + xL] + v0[yDn + xR]) * 0.05 -
              v;

            const uvv = u * v * v;
            let nu = u + (dU * lapU - uvv + f * (1 - u)) * dtSim;
            let nv = v + (dV * lapV + uvv - fk * v) * dtSim;

            if (nu < 0) nu = 0;
            else if (nu > 1) nu = 1;
            if (nv < 0) nv = 0;
            else if (nv > 1) nv = 1;

            u1[idx] = nu;
            v1[idx] = nv;
          }
        }

        // Swap ping-pong buffers (zero allocation)
        const tmpU = u0;
        u0 = u1;
        u1 = tmpU;
        const tmpV = v0;
        v0 = v1;
        v1 = tmpV;
      }
    }

    function applyPreset(id: string): void {
      if (!VALID_PRESETS.has(id as PresetId)) return;
      const p = PRESETS[id as PresetId];
      if (p.plusOnly && !host.isPlus()) return;
      activePreset = p.id;
      feed = p.f;
      kill = p.k;
      du = p.du;
      dv = p.dv;
      host.setParam('feed', feed);
      host.setParam('kill', kill);
      host.setActivePreset('preset', p.id);
      seedCulture(p.seedPattern);
    }

    function paintAtPointer(p: PointerInput): void {
      if (!p.inside || !p.down || stageW <= 0 || stageH <= 0) return;
      const gx = Math.floor(clampFinite(p.u, 0, 0.9999, 0.5) * gw);
      const gy = Math.floor(clampFinite(p.v, 0, 0.9999, 0.5) * gh);
      stampDisc(gx, gy, brushSize, brush);
    }

    updatePaletteLut(0);
    seedCulture(PRESETS.coral.seedPattern);

    return {
      resize(size: CanvasSize) {
        stageW = size.width;
        stageH = size.height;
      },

      onControl(id, value) {
        switch (id) {
          case 'feed':
            feed = clampFinite(value, 0.01, 0.09, 0.0545);
            break;
          case 'kill':
            kill = clampFinite(value, 0.035, 0.072, 0.062);
            break;
          case 'stepsPerFrame':
            stepsPerFrame = Math.round(clampFinite(value, 2, 20, 10));
            break;
          case 'brushSize':
            brushSize = Math.round(clampFinite(value, 3, 24, 9));
            break;
          case 'autoMutate':
            autoMutate = Boolean(value);
            break;
          case 'mutateRate':
            mutateRate = clampFinite(value, 0.1, 2.0, 0.45);
            break;
          case 'surfaceRelief':
            surfaceRelief = Boolean(value);
            break;
          case 'brush': {
            const raw = String(value);
            if (VALID_TOOLS.has(raw as BrushTool)) {
              brush = raw as BrushTool;
            }
            break;
          }
          case 'palette': {
            const raw = String(value);
            if (VALID_PALETTES.has(raw as PaletteId)) {
              if ((raw === 'prismatic' || raw === 'iridescent') && !host.isPlus()) break;
              palette = raw as PaletteId;
              updatePaletteLut(0);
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
        if (id === 'reseed') {
          seedCulture(PRESETS[activePreset].seedPattern);
        }
      },

      onReset() {
        autoMutate = false;
        host.setParam('autoMutate', false);
        applyPreset(activePreset);
      },

      onPlusChange(active) {
        const nextW = active ? 240 : 192;
        const nextH = active ? 180 : 144;
        if (nextW !== gw || nextH !== gh) {
          allocateGrid(nextW, nextH);
        }
        if (!active) {
          autoMutate = false;
          host.setParam('autoMutate', false);
          if (palette === 'prismatic' || palette === 'iridescent') {
            palette = 'bioneon';
            host.setParam('palette', palette);
            updatePaletteLut(0);
          }
          if (PRESETS[activePreset].plusOnly) {
            activePreset = 'coral';
            feed = PRESETS.coral.f;
            kill = PRESETS.coral.k;
            host.setParam('feed', feed);
            host.setParam('kill', kill);
            host.setActivePreset('preset', 'coral');
          }
        } else {
          palette = 'prismatic';
          host.setParam('palette', 'prismatic');
        }
        host.setStatus(active ? 'PLUS' : 'LIVE', active ? 'pink' : 'cyan');
        seedCulture(PRESETS[activePreset].seedPattern);
      },

      onPointerDown(p) {
        pointerSnapshot = p;
        paintAtPointer(p);
      },

      onPointerMove(p) {
        pointerSnapshot = p;
        if (p.down) paintAtPointer(p);
      },

      onPointerUp(p) {
        pointerSnapshot = p;
      },

      onPointerLeave(p) {
        pointerSnapshot = p;
      },

      onKeyDown(k) {
        if (k.code === 'Space') {
          k.preventDefault();
          host.setPaused(!host.isPaused());
        } else if (k.key === 'r' || k.key === 'R') {
          seedCulture(PRESETS[activePreset].seedPattern);
        }
      },

      update(dt, elapsed) {
        if (host.isPlus() && autoMutate) {
          mutatePhase = (mutatePhase + dt * mutateRate * 0.25) % MUTATION_WAYPOINTS.length;
          const i0 = Math.floor(mutatePhase) % MUTATION_WAYPOINTS.length;
          const i1 = (i0 + 1) % MUTATION_WAYPOINTS.length;
          const frac = mutatePhase - Math.floor(mutatePhase);
          const smooth = frac * frac * (3 - 2 * frac);
          feed = lerp(MUTATION_WAYPOINTS[i0][0], MUTATION_WAYPOINTS[i1][0], smooth);
          kill = lerp(MUTATION_WAYPOINTS[i0][1], MUTATION_WAYPOINTS[i1][1], smooth);
        }

        if (pointerSnapshot.inside && pointerSnapshot.down) {
          paintAtPointer(pointerSnapshot);
        }

        stepPde(stepsPerFrame);

        if (elapsed - lastReadoutTime >= 0.2) {
          lastReadoutTime = elapsed;
          let sumV = 0;
          const len = gw * gh;
          for (let i = 0; i < len; i += 4) {
            sumV += v0[i];
          }
          activeMass = len > 0 ? (sumV / (len * 0.25)) * 100 : 0;
          host.setReadout('feedReadout', feed.toFixed(4), 'pink');
          host.setReadout('killReadout', kill.toFixed(4), 'cyan');
          host.setReadout('massReadout', `${activeMass.toFixed(1)}%`, activeMass > 8 ? 'lime' : 'yellow');
        }
      },

      render(elapsed) {
        const ctx = host.ctx2d;
        if (!ctx || stageW <= 0 || stageH <= 0) return;

        if (palette === 'prismatic' || palette === 'iridescent') {
          updatePaletteLut(elapsed);
        }

        if (pixels32 && imgData && aux) {
          const w = gw;
          const h = gh;
          const useRelief = host.isPlus() && surfaceRelief;

          if (!useRelief) {
            const len = w * h;
            for (let i = 0; i < len; i++) {
              // Map V concentration [0..0.48] sharply across full 256-entry gradient
              const val = v0[i] * 2.25;
              const idx = val <= 0 ? 0 : val >= 1 ? 255 : (val * 255) | 0;
              pixels32[i] = lut[idx];
            }
          } else {
            // Plus Mode: directional specular relief shading on the chemical V concentration field
            for (let y = 0; y < h; y++) {
              const yUp = (y === 0 ? h - 1 : y - 1) * w;
              const yMid = y * w;
              const yDn = (y === h - 1 ? 0 : y + 1) * w;
              for (let x = 0; x < w; x++) {
                const xL = x === 0 ? w - 1 : x - 1;
                const xR = x === w - 1 ? 0 : x + 1;
                const idx = yMid + x;
                const v = v0[idx];
                const gx = v0[yMid + xR] - v0[yMid + xL];
                const gy = v0[yDn + x] - v0[yUp + x];
                const shade = Math.max(-0.28, Math.min(0.45, (-gx - gy) * 1.9));
                const baseCol = lut[v * 2.25 <= 0 ? 0 : v * 2.25 >= 1 ? 255 : (v * 2.25 * 255) | 0];
                const r = Math.min(255, Math.max(0, (baseCol & 255) + Math.round(shade * 115)));
                const g = Math.min(255, Math.max(0, ((baseCol >> 8) & 255) + Math.round(shade * 115)));
                const b = Math.min(255, Math.max(0, ((baseCol >> 16) & 255) + Math.round(shade * 130)));
                pixels32[idx] = packRgba(r, g, b, 255);
              }
            }
          }

          aux.ctx.putImageData(imgData, 0, 0);
          ctx.imageSmoothingEnabled = true;
          ctx.drawImage(aux.canvas, 0, 0, stageW, stageH);
        } else {
          ctx.fillStyle = '#050608';
          ctx.fillRect(0, 0, stageW, stageH);
        }

        // Interactive chemical brush reticle
        if (pointerSnapshot.inside) {
          const rx = (brushSize / gw) * stageW;
          ctx.strokeStyle =
            brush === 'erase' ? '#00f0ff' : brush === 'ring' ? '#ffe600' : '#ff2a85';
          ctx.lineWidth = 1.75;
          ctx.beginPath();
          ctx.arc(pointerSnapshot.x, pointerSnapshot.y, Math.max(6, rx), 0, Math.PI * 2);
          ctx.stroke();
        }
      },

      dispose() {
        aux = null;
        imgData = null;
        pixels32 = null;
      },
    };
  },
};

export default reactionDiffusionPlugin;
