/**
 * Greenroom Chaos Lab — Feigenbaum Period-Doubling Bifurcation Cascade.
 * Ground-up progressive high-resolution bifurcation diagram + cobweb & Lyapunov lab:
 * - 4 discrete 1D chaotic maps: Logistic (r·x·(1-x)), Sine, Ricker, and Tent maps
 * - Progressive Uint32Array density raster with HDR log tone-mapping & direct ImageData blit
 * - Interactive click-drag box zoom + cursor-anchored wheel zoom + zoom undo history stack
 * - Deep Feigenbaum δ ≈ 4.6692016... exploration (IEEE-754 double precision up to 10¹²× zoom)
 * - Synchronized bottom Lyapunov exponent λ(r) plot & top-left live Cobweb phase-portrait inset
 * - Pitch-mapped WebAudio orbit sonification when hovering or auto-sweeping r (Nyquist-safe, untrackNode)
 */

import { clampFinite, warnOnce } from '../engine/diagnostics.ts';
import type {
  CanvasSize,
  ControlSpec,
  PointerInput,
  SandboxHostApi,
  SandboxPlugin,
  WheelInput,
} from '../engine/types.ts';

type MapId = 'logistic' | 'sine' | 'ricker' | 'tent';
type ZoomBookmark = 'overview' | 'feigenbaum' | 'period3' | 'crisis';
type RampId = 'feigenbaum' | 'cyan' | 'gold' | 'infrared';

interface MapDef {
  readonly id: MapId;
  readonly rMin: number;
  readonly rMax: number;
  readonly xMin: number;
  readonly xMax: number;
  readonly x0: number;
  readonly step: (x: number, r: number) => number;
  readonly derivAbs: (x: number, r: number) => number;
  readonly bookmarks: Record<ZoomBookmark, readonly [number, number, number, number]>;
}

const MAPS: Record<MapId, MapDef> = {
  logistic: {
    id: 'logistic',
    rMin: 2.5,
    rMax: 4.0,
    xMin: 0.0,
    xMax: 1.0,
    x0: 0.5,
    step: (x, r) => r * x * (1 - x),
    derivAbs: (x, r) => Math.abs(r * (1 - 2 * x)),
    bookmarks: {
      overview: [2.5, 4.0, 0.0, 1.0],
      feigenbaum: [3.44, 3.62, 0.32, 0.92],
      period3: [3.82, 3.86, 0.12, 0.98],
      crisis: [3.65, 3.76, 0.25, 0.96],
    },
  },
  sine: {
    id: 'sine',
    rMin: 0.65,
    rMax: 1.0,
    xMin: 0.0,
    xMax: 1.0,
    x0: 0.5,
    step: (x, r) => r * Math.sin(Math.PI * x),
    derivAbs: (x, r) => Math.abs(r * Math.PI * Math.cos(Math.PI * x)),
    bookmarks: {
      overview: [0.65, 1.0, 0.0, 1.0],
      feigenbaum: [0.83, 0.88, 0.2, 0.92],
      period3: [0.925, 0.955, 0.05, 0.98],
      crisis: [0.88, 0.93, 0.12, 0.96],
    },
  },
  ricker: {
    id: 'ricker',
    rMin: 1.5,
    rMax: 3.6,
    xMin: 0.0,
    xMax: 3.6,
    x0: 0.5,
    step: (x, r) => x * Math.exp(r * (1 - x)),
    derivAbs: (x, r) => Math.abs((1 - r * x) * Math.exp(r * (1 - x))),
    bookmarks: {
      overview: [1.5, 3.6, 0.0, 3.6],
      feigenbaum: [2.45, 2.78, 0.1, 2.8],
      period3: [3.08, 3.22, 0.0, 3.2],
      crisis: [2.8, 3.08, 0.0, 3.1],
    },
  },
  tent: {
    id: 'tent',
    rMin: 1.0,
    rMax: 2.0,
    xMin: 0.0,
    xMax: 1.0,
    x0: 0.37123,
    step: (x, r) => r * (x < 0.5 ? x : 1 - x),
    derivAbs: (_x, r) => Math.abs(r),
    bookmarks: {
      overview: [1.0, 2.0, 0.0, 1.0],
      feigenbaum: [1.02, 1.45, 0.2, 0.85],
      period3: [1.4, 1.75, 0.1, 0.92],
      crisis: [1.7, 2.0, 0.0, 1.0],
    },
  },
};

const VALID_MAPS = new Set<MapId>(['logistic', 'sine', 'ricker', 'tent']);
const VALID_BOOKMARKS = new Set<ZoomBookmark>(['overview', 'feigenbaum', 'period3', 'crisis']);
const VALID_RAMPS = new Set<RampId>(['feigenbaum', 'cyan', 'gold', 'infrared']);

interface ViewBox {
  rMin: number;
  rMax: number;
  xMin: number;
  xMax: number;
}

function packRgba(r: number, g: number, b: number, a = 255): number {
  return ((a & 255) << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function buildRampLut(ramp: RampId): Uint32Array {
  const lut = new Uint32Array(256);
  const stops: Record<RampId, ReadonlyArray<readonly [number, number, number, number]>> = {
    feigenbaum: [
      [0.0, 5, 6, 10],
      [0.18, 42, 12, 62],
      [0.48, 255, 42, 133],
      [0.78, 255, 210, 45],
      [1.0, 255, 252, 235],
    ],
    cyan: [
      [0.0, 5, 6, 10],
      [0.2, 10, 48, 92],
      [0.54, 0, 210, 240],
      [0.84, 150, 250, 255],
      [1.0, 242, 255, 255],
    ],
    gold: [
      [0.0, 6, 6, 8],
      [0.22, 72, 46, 12],
      [0.55, 215, 165, 26],
      [0.85, 255, 236, 110],
      [1.0, 255, 253, 236],
    ],
    infrared: [
      [0.0, 5, 5, 10],
      [0.2, 65, 10, 95],
      [0.5, 220, 45, 75],
      [0.8, 255, 175, 20],
      [1.0, 255, 255, 220],
    ],
  };

  const sList = stops[ramp];
  lut[0] = packRgba(5, 6, 8, 255);
  for (let i = 1; i < 256; i++) {
    const t = i / 255;
    let lo = sList[0];
    let hi = sList[sList.length - 1];
    for (let s = 0; s < sList.length - 1; s++) {
      if (t >= sList[s][0] && t <= sList[s + 1][0]) {
        lo = sList[s];
        hi = sList[s + 1];
        break;
      }
    }
    const span = Math.max(1e-6, hi[0] - lo[0]);
    const f = Math.min(1, Math.max(0, (t - lo[0]) / span));
    lut[i] = packRgba(
      Math.round(lerp(lo[1], hi[1], f)),
      Math.round(lerp(lo[2], hi[2], f)),
      Math.round(lerp(lo[3], hi[3], f)),
      255
    );
  }
  return lut;
}

const RAMP_LUTS: Record<RampId, Uint32Array> = {
  feigenbaum: buildRampLut('feigenbaum'),
  cyan: buildRampLut('cyan'),
  gold: buildRampLut('gold'),
  infrared: buildRampLut('infrared'),
};

const BIFURCATION_CONTROLS: readonly ControlSpec[] = [
  {
    kind: 'readout',
    id: 'telemetry',
    columns: 3,
    items: [
      { id: 'paramR', label: { tr: 'PARAMETRE r', en: 'PARAM r' }, value: '3.5699', tone: 'pink' },
      { id: 'lyapR', label: { tr: 'LYAPUNOV λ(r)', en: 'LYAPUNOV λ(r)' }, value: '0.00', tone: 'cyan' },
      { id: 'zoomReadout', label: { tr: 'DERİN ZOOM', en: 'ZOOM DEPTH' }, value: '1.0x', tone: 'yellow' },
    ],
  },
  {
    kind: 'select',
    id: 'mapId',
    label: { tr: 'AYRIK KAOS HARİTASI', en: 'DISCRETE CHAOS MAP' },
    value: 'logistic',
    options: [
      { value: 'logistic', label: { tr: 'Lojistik: r·x·(1−x)', en: 'Logistic: r·x·(1−x)' } },
      { value: 'sine', label: { tr: 'Sinüs: r·sin(πx)', en: 'Sine: r·sin(πx)' } },
      { value: 'ricker', label: { tr: 'Ricker: x·exp(r(1−x))', en: 'Ricker: x·exp(r(1−x))' } },
      { value: 'tent', label: { tr: 'Çadır (Tent): r·min(x, 1−x)', en: 'Tent: r·min(x, 1−x)' } },
    ],
  },
  {
    kind: 'preset',
    id: 'bookmark',
    label: { tr: 'FEIGENBAUM ZOOM DURAKLARI', en: 'FEIGENBAUM ZOOM STOPS' },
    activeId: 'overview',
    columns: 2,
    options: [
      { id: 'overview', label: { tr: 'TÜM AĞAÇ', en: 'FULL CASCADE' }, accent: '#ff2a85' },
      { id: 'feigenbaum', label: { tr: 'δ=4.669 EŞİĞİ', en: 'δ=4.669 POINT' } },
      { id: 'period3', label: { tr: 'PERİYOT-3 PENCERE', en: 'PERIOD-3 WINDOW' } },
      { id: 'crisis', label: { tr: 'BANT KRİZİ', en: 'BAND CRISIS' } },
    ],
  },
  {
    kind: 'select',
    id: 'ramp',
    label: { tr: 'YOĞUNLUK PALETİ', en: 'DENSITY PALETTE' },
    value: 'feigenbaum',
    options: [
      { value: 'feigenbaum', label: { tr: 'Feigenbaum Neon', en: 'Feigenbaum Neon' } },
      { value: 'cyan', label: { tr: 'Buzul Siyan', en: 'Cryo Cyan' } },
      { value: 'gold', label: { tr: 'Altın Mürekkep', en: 'Gold Ink' } },
      { value: 'infrared', label: { tr: 'Kızılötesi', en: 'Infrared' } },
    ],
  },
  {
    kind: 'slider',
    id: 'settleIters',
    label: { tr: 'OTURMA İTERASYONU', en: 'SETTLE ITERS' },
    min: 80,
    max: 600,
    step: 20,
    value: 220,
  },
  {
    kind: 'slider',
    id: 'sampleIters',
    label: { tr: 'ÖRNEK / SÜTUN', en: 'SAMPLES / COL' },
    min: 80,
    max: 500,
    step: 20,
    value: 220,
  },
  {
    kind: 'toggle',
    id: 'showCobweb',
    label: { tr: 'ÖRÜMCEK AĞI (COBWEB)', en: 'COBWEB PORTRAIT' },
    value: true,
  },
  {
    kind: 'toggle',
    id: 'showLyapunov',
    label: { tr: 'LYAPUNOV λ(r) GRAFİĞİ', en: 'LYAPUNOV λ(r) PLOT' },
    value: true,
  },
  {
    kind: 'toggle',
    id: 'autoSweep',
    label: { tr: 'OTO-TARAMA & SONİFİKASYON', en: 'AUTO-SWEEP & AUDIO' },
    value: false,
  },
  {
    kind: 'button',
    id: 'undoZoom',
    label: { tr: '↩️ GERİ ZOOM', en: '↩️ UNDO ZOOM' },
    variant: 'default',
  },
  {
    kind: 'button',
    id: 'resetZoom',
    label: { tr: '🎯 TAM GÖRÜNÜM', en: '🎯 FULL OVERVIEW' },
    variant: 'accent',
  },
];

const bifurcationChaosPlugin: SandboxPlugin = {
  slug: 'bifurcation-chaos',
  backend: 'canvas2d',
  hudTitle: { tr: 'FEIGENBAUM ÇATALLANMA HUD', en: 'FEIGENBAUM BIFURCATION' },
  tip: {
    tr: '💡 İPUCU: Dikdörtgen çizerek derin zoom yapın, tekerlekle odaklanın; fareyle gezinirken r yörüngesini dinleyin.',
    en: '💡 TIP: Click-drag a box to deep-zoom, scroll to magnify; hover across r to inspect cobweb & hear orbit pitches.',
  },
  accentColor: '#ff2a85',
  controls: BIFURCATION_CONTROLS,
  cursor: 'crosshair',
  maxDpr: 2,
  maxDt: 0.05,
  showTransport: true,
  showAudioToggle: true,

  create(host: SandboxHostApi) {
    let stageW = Math.max(0, host.getSize().width);
    let stageH = Math.max(0, host.getSize().height);

    let mapId: MapId = 'logistic';
    let rampId: RampId = 'feigenbaum';
    let settleIters = 220;
    let sampleIters = 220;
    let showCobweb = true;
    let showLyapunov = true;
    let autoSweep = false;

    const zoomStack: ViewBox[] = [];
    let view: ViewBox = {
      rMin: MAPS.logistic.rMin,
      rMax: MAPS.logistic.rMax,
      xMin: MAPS.logistic.xMin,
      xMax: MAPS.logistic.xMax,
    };

    // Progressive diagram raster
    let bufW = 640;
    let bufH = 420;
    let hist = new Uint32Array(bufW * bufH);
    let lyapCol = new Float32Array(bufW);
    let aux = host.createAuxCanvas(bufW, bufH);
    let imgData: ImageData | null = aux ? aux.ctx.createImageData(bufW, bufH) : null;
    let pixels32: Uint32Array | null = imgData ? new Uint32Array(imgData.data.buffer) : null;

    let colCursor = 0;
    let passCount = 0;
    let maxBin = 1;
    let rasterDirty = true;

    // Active probe r for cobweb + audio sonification
    let probeR = 3.5699456;
    let probeLyap = 0;
    let sweepT = 0.45;
    let orbitCursor = 0;
    const orbitSample = new Float64Array(64);
    let lastPingTime = 0;
    let lastReadoutTime = -1;

    // Box-zoom drag state
    let pointerSnapshot: PointerInput = { ...host.getPointer() };
    let draggingBox = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let dragCurrX = 0;
    let dragCurrY = 0;

    function getPlotHeight(): number {
      return showLyapunov ? Math.max(80, Math.round(stageH * 0.78)) : stageH;
    }

    function computeZoomDepth(): number {
      const def = MAPS[mapId];
      const baseSpan = Math.max(1e-12, def.rMax - def.rMin);
      const curSpan = Math.max(1e-14, view.rMax - view.rMin);
      return baseSpan / curSpan;
    }

    function formatZoom(z: number): string {
      if (z >= 1000) return `${z.toExponential(1)}x`;
      return `${z.toFixed(1)}x`;
    }

    function allocateRaster(nextW: number, nextH: number): void {
      const targetW = Math.max(200, Math.min(960, Math.round(nextW)));
      const targetH = Math.max(140, Math.min(640, Math.round(nextH)));
      if (targetW === bufW && targetH === bufH && imgData) return;
      bufW = targetW;
      bufH = targetH;
      hist = new Uint32Array(bufW * bufH);
      lyapCol = new Float32Array(bufW);
      if (aux) {
        aux.resize(bufW, bufH);
      } else {
        aux = host.createAuxCanvas(bufW, bufH);
      }
      imgData = aux ? aux.ctx.createImageData(bufW, bufH) : null;
      pixels32 = imgData ? new Uint32Array(imgData.data.buffer) : null;
      resetProgressiveRender();
    }

    function resetProgressiveRender(): void {
      hist.fill(0);
      lyapCol.fill(0);
      colCursor = 0;
      passCount = 0;
      maxBin = 1;
      rasterDirty = true;
    }

    function computeColumns(colBudget: number): void {
      if (bufW <= 0 || bufH <= 0 || passCount >= 4) return;
      const def = MAPS[mapId];
      const rSpan = view.rMax - view.rMin;
      const xSpan = Math.max(1e-14, view.xMax - view.xMin);
      const invXSpan = (bufH - 1) / xSpan;
      const zoomDepth = computeZoomDepth();
      // Deep zooms benefit from extra settle iterations so fine period branches snap sharply
      const extraSettle = Math.min(900, Math.floor(Math.log10(Math.max(1, zoomDepth)) * 120));
      const burn = settleIters + extraSettle;
      const samples = sampleIters;

      for (let c = 0; c < colBudget; c++) {
        if (passCount >= 4) break;
        const col = colCursor;
        // Sub-pixel jitter on passes 1..3 anti-aliases thin bifurcation filaments smoothly
        const subOff = passCount === 0 ? 0.5 : (passCount * 0.273) % 1;
        const r = view.rMin + ((col + subOff) / bufW) * rSpan;

        let x = def.x0 + passCount * 0.0317;
        if (x <= 0.01 || x >= 0.99) x = 0.37 + passCount * 0.11;

        for (let i = 0; i < burn; i++) {
          x = def.step(x, r);
          if (!Number.isFinite(x) || x < -1e6 || x > 1e6) {
            x = def.x0;
            break;
          }
        }

        let lyapSum = 0;
        for (let i = 0; i < samples; i++) {
          x = def.step(x, r);
          if (!Number.isFinite(x)) break;
          const d = def.derivAbs(x, r);
          lyapSum += Math.log(Math.max(1e-12, d));

          if (x >= view.xMin && x <= view.xMax) {
            const py = bufH - 1 - Math.floor((x - view.xMin) * invXSpan);
            if (py >= 0 && py < bufH) {
              const idx = py * bufW + col;
              const nv = hist[idx] + 1;
              hist[idx] = nv;
              if (nv > maxBin) maxBin = nv;
            }
          }
        }

        if (passCount === 0) {
          lyapCol[col] = clampFinite(lyapSum / Math.max(1, samples), -4, 2, 0);
        }

        colCursor++;
        if (colCursor >= bufW) {
          colCursor = 0;
          passCount++;
        }
      }
      rasterDirty = true;
    }

    function flushRaster(): void {
      if (!pixels32 || !imgData || !aux) return;
      const lut = RAMP_LUTS[rampId];
      const bg = lut[0];
      const len = bufW * bufH;
      const invLogMax = 1 / Math.log1p(Math.max(6, maxBin) * 0.55);

      for (let i = 0; i < len; i++) {
        const hits = hist[i];
        if (hits === 0) {
          pixels32[i] = bg;
        } else {
          const norm = Math.min(1, Math.pow(Math.log1p(hits * 1.4) * invLogMax, 0.72));
          const idx = Math.min(255, Math.max(1, Math.floor(norm * 255)));
          pixels32[i] = lut[idx];
        }
      }
      aux.ctx.putImageData(imgData, 0, 0);
      rasterDirty = false;
    }

    function evaluateProbeOrbit(r: number): void {
      const def = MAPS[mapId];
      let x = def.x0;
      for (let i = 0; i < 240; i++) {
        x = def.step(x, r);
        if (!Number.isFinite(x)) {
          x = def.x0;
          break;
        }
      }
      let lyapSum = 0;
      for (let i = 0; i < orbitSample.length; i++) {
        x = def.step(x, r);
        if (!Number.isFinite(x)) x = def.x0;
        orbitSample[i] = x;
        lyapSum += Math.log(Math.max(1e-12, def.derivAbs(x, r)));
      }
      probeLyap = clampFinite(lyapSum / orbitSample.length, -4, 2, 0);
    }

    function triggerOrbitPing(elapsed: number): void {
      if (!host.audio.isUnlocked || host.audio.isMuted || !host.audio.ctx || !host.audio.masterGain) {
        return;
      }
      if (elapsed - lastPingTime < 0.085) return;
      lastPingTime = elapsed;

      const def = MAPS[mapId];
      const xVal = orbitSample[orbitCursor % orbitSample.length];
      orbitCursor = (orbitCursor + 1) % orbitSample.length;
      const normX = clampFinite((xVal - def.xMin) / Math.max(1e-6, def.xMax - def.xMin), 0, 1, 0.5);

      // Exponential pitch mapping across 2.5 octaves (196 Hz G3 to ~1108 Hz C#6)
      const rawHz = 196 * Math.pow(2, normX * 2.5);
      const oscType: OscillatorType = probeLyap > 0.05 ? 'triangle' : 'sine';
      const osc = host.audio.createOscillator(oscType, rawHz);
      if (!osc) return;

      const ctx = host.audio.ctx;
      const now = ctx.currentTime;
      const env = host.audio.trackNode(ctx.createGain());
      env.gain.setValueAtTime(0.0001, now);
      env.gain.exponentialRampToValueAtTime(0.055, now + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

      osc.connect(env);
      env.connect(host.audio.masterGain);
      osc.onended = () => {
        try {
          osc.disconnect();
          env.disconnect();
        } catch (err) {
          warnOnce('bifurcation-ping-end', 'Orbit ping disconnect failed onended', err);
        }
        host.audio.untrackNode(osc);
        host.audio.untrackNode(env);
      };
      osc.start(now);
      osc.stop(now + 0.18);
    }

    function setView(next: ViewBox, pushHistory: boolean): void {
      const def = MAPS[mapId];
      const rMin = clampFinite(next.rMin, def.rMin, def.rMax, def.rMin);
      const rMax = clampFinite(next.rMax, def.rMin, def.rMax, def.rMax);
      const xMin = clampFinite(next.xMin, def.xMin, def.xMax, def.xMin);
      const xMax = clampFinite(next.xMax, def.xMin, def.xMax, def.xMax);
      const minRSpan = Math.max(1, bufW) * Number.EPSILON * Math.max(1, Math.abs(rMax), Math.abs(rMin)) * 2;
      const minXSpan = Math.max(1, bufH) * Number.EPSILON * Math.max(1, Math.abs(xMax), Math.abs(xMin)) * 2;
      if (rMax - rMin < minRSpan || xMax - xMin < minXSpan) return;
      if (pushHistory) {
        if (zoomStack.length >= 24) zoomStack.shift();
        zoomStack.push({ ...view });
      }
      view = { rMin, rMax, xMin, xMax };
      probeR = clampFinite(probeR, view.rMin, view.rMax, (view.rMin + view.rMax) * 0.5);
      resetProgressiveRender();
      evaluateProbeOrbit(probeR);
      host.setReadout('zoomReadout', formatZoom(computeZoomDepth()), 'yellow');
    }

    function applyBookmark(bm: string): void {
      if (!VALID_BOOKMARKS.has(bm as ZoomBookmark)) return;
      const b = MAPS[mapId].bookmarks[bm as ZoomBookmark];
      zoomStack.length = 0;
      setView({ rMin: b[0], rMax: b[1], xMin: b[2], xMax: b[3] }, false);
      host.setActivePreset('bookmark', bm);
    }

    function switchMap(nextId: string): void {
      if (!VALID_MAPS.has(nextId as MapId)) return;
      mapId = nextId as MapId;
      zoomStack.length = 0;
      const def = MAPS[mapId];
      setView({ rMin: def.rMin, rMax: def.rMax, xMin: def.xMin, xMax: def.xMax }, false);
      host.setActivePreset('bookmark', 'overview');
    }

    evaluateProbeOrbit(probeR);
    computeColumns(Math.min(bufW, 180));

    return {
      resize(size: CanvasSize) {
        stageW = size.width;
        stageH = size.height;
        if (stageW > 0 && stageH > 0) {
          allocateRaster(stageW, getPlotHeight());
          computeColumns(Math.min(bufW, 160));
        }
      },

      onControl(id, value) {
        switch (id) {
          case 'mapId':
            switchMap(String(value));
            break;
          case 'ramp': {
            const raw = String(value);
            if (VALID_RAMPS.has(raw as RampId)) {
              rampId = raw as RampId;
              rasterDirty = true;
            }
            break;
          }
          case 'settleIters':
            settleIters = Math.round(clampFinite(value, 80, 600, 220));
            resetProgressiveRender();
            break;
          case 'sampleIters':
            sampleIters = Math.round(clampFinite(value, 80, 500, 220));
            resetProgressiveRender();
            break;
          case 'showCobweb':
            showCobweb = Boolean(value);
            break;
          case 'showLyapunov':
            showLyapunov = Boolean(value);
            if (stageW > 0 && stageH > 0) {
              allocateRaster(stageW, getPlotHeight());
            }
            break;
          case 'autoSweep':
            autoSweep = Boolean(value);
            if (autoSweep && !host.audio.isMuted) {
              void host.audio.unlock();
            }
            break;
        }
      },

      onPreset(controlId, presetId) {
        if (controlId === 'bookmark') {
          applyBookmark(presetId);
        }
      },

      onAction(id) {
        if (id === 'undoZoom') {
          const prev = zoomStack.pop();
          if (prev) setView(prev, false);
        } else if (id === 'resetZoom') {
          applyBookmark('overview');
        }
      },

      onReset() {
        autoSweep = false;
        host.setParam('autoSweep', false);
        applyBookmark('overview');
      },

      onPointerDown(p: PointerInput) {
        pointerSnapshot = p;
        if (!host.audio.isMuted) {
          void host.audio.unlock();
        }
        if (stageW <= 0 || stageH <= 0) return;
        const plotH = getPlotHeight();
        if (p.y <= plotH) {
          draggingBox = true;
          dragStartX = p.x;
          dragStartY = p.y;
          dragCurrX = p.x;
          dragCurrY = p.y;
        }
      },

      onPointerMove(p: PointerInput) {
        pointerSnapshot = p;
        if (stageW <= 0 || stageH <= 0) return;
        if (draggingBox) {
          dragCurrX = clampFinite(p.x, 0, stageW, p.x);
          dragCurrY = clampFinite(p.y, 0, getPlotHeight(), p.y);
        }
        if (!autoSweep) {
          const u = clampFinite(p.x / stageW, 0, 1, 0.5);
          probeR = view.rMin + u * (view.rMax - view.rMin);
          evaluateProbeOrbit(probeR);
        }
      },

      onPointerUp(p: PointerInput) {
        pointerSnapshot = p;
        if (!draggingBox) return;
        draggingBox = false;
        const plotH = getPlotHeight();
        const x0 = Math.min(dragStartX, dragCurrX);
        const x1 = Math.max(dragStartX, dragCurrX);
        const y0 = Math.min(dragStartY, dragCurrY);
        const y1 = Math.max(dragStartY, dragCurrY);
        if (x1 - x0 >= 14 && y1 - y0 >= 14 && stageW > 0 && plotH > 0) {
          const nextRMin = view.rMin + (x0 / stageW) * (view.rMax - view.rMin);
          const nextRMax = view.rMin + (x1 / stageW) * (view.rMax - view.rMin);
          const nextXMax = view.xMax - (y0 / plotH) * (view.xMax - view.xMin);
          const nextXMin = view.xMax - (y1 / plotH) * (view.xMax - view.xMin);
          setView({ rMin: nextRMin, rMax: nextRMax, xMin: nextXMin, xMax: nextXMax }, true);
        }
      },

      onPointerLeave(p: PointerInput) {
        pointerSnapshot = p;
        draggingBox = false;
      },

      onWheel(w: WheelInput) {
        const plotH = getPlotHeight();
        if (stageW <= 0 || plotH <= 0) return;
        const factor = w.deltaY < 0 ? 0.65 : 1 / 0.65;
        const u = clampFinite(w.x / stageW, 0, 1, 0.5);
        const v = clampFinite(w.y / plotH, 0, 1, 0.5);
        const rFocus = view.rMin + u * (view.rMax - view.rMin);
        const xFocus = view.xMax - v * (view.xMax - view.xMin);

        const def = MAPS[mapId];
        const minRSpan = Math.max(1, bufW) * Number.EPSILON * Math.max(1, Math.abs(view.rMax), Math.abs(view.rMin)) * 2;
        const minXSpan = Math.max(1, bufH) * Number.EPSILON * Math.max(1, Math.abs(view.xMax), Math.abs(view.xMin)) * 2;
        const newRSpan = clampFinite((view.rMax - view.rMin) * factor, minRSpan, def.rMax - def.rMin, def.rMax - def.rMin);
        const newXSpan = clampFinite((view.xMax - view.xMin) * factor, minXSpan, def.xMax - def.xMin, def.xMax - def.xMin);

        let rMin = rFocus - u * newRSpan;
        let rMax = rMin + newRSpan;
        if (rMin < def.rMin) {
          rMin = def.rMin;
          rMax = Math.min(def.rMax, rMin + newRSpan);
        } else if (rMax > def.rMax) {
          rMax = def.rMax;
          rMin = Math.max(def.rMin, rMax - newRSpan);
        }

        let xMin = xFocus - (1 - v) * newXSpan;
        let xMax = xMin + newXSpan;
        if (xMin < def.xMin) {
          xMin = def.xMin;
          xMax = Math.min(def.xMax, xMin + newXSpan);
        } else if (xMax > def.xMax) {
          xMax = def.xMax;
          xMin = Math.max(def.xMin, xMax - newXSpan);
        }

        setView({ rMin, rMax, xMin, xMax }, false);
      },

      onKeyDown(k) {
        if (k.code === 'Space') {
          k.preventDefault();
          host.setPaused(!host.isPaused());
        } else if (k.key === 'Backspace') {
          const prev = zoomStack.pop();
          if (prev) setView(prev, false);
        } else if (k.key === 'r' || k.key === 'R') {
          applyBookmark('overview');
        }
      },

      update(dt, elapsed) {
        // Progressive high-res refinement: render 48 columns per frame until 4 passes complete
        if (passCount < 4) {
          computeColumns(passCount === 0 ? 64 : 40);
        }

        if (autoSweep) {
          sweepT = (sweepT + dt * 0.08) % 1;
          probeR = view.rMin + sweepT * (view.rMax - view.rMin);
          evaluateProbeOrbit(probeR);
          triggerOrbitPing(elapsed);
        } else if (pointerSnapshot.inside && !draggingBox) {
          triggerOrbitPing(elapsed);
        }

        if (elapsed - lastReadoutTime >= 0.16) {
          lastReadoutTime = elapsed;
          const span = view.rMax - view.rMin;
          const decimals = Math.min(10, Math.max(4, Math.ceil(-Math.log10(Math.max(1e-12, span))) + 2));
          host.setReadout('paramR', probeR.toFixed(decimals), 'pink');
          host.setReadout(
            'lyapR',
            `${probeLyap >= 0 ? '+' : ''}${probeLyap.toFixed(3)}`,
            probeLyap > 0.02 ? 'pink' : 'cyan'
          );
          host.setReadout('zoomReadout', formatZoom(computeZoomDepth()), 'yellow');
        }
      },

      render() {
        const ctx = host.ctx2d;
        if (!ctx || stageW <= 0 || stageH <= 0) return;

        const plotH = getPlotHeight();
        if (rasterDirty) {
          flushRaster();
        }

        ctx.fillStyle = '#050608';
        ctx.fillRect(0, 0, stageW, stageH);

        // 1. Progressive Bifurcation Diagram Raster
        if (aux) {
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(aux.canvas, 0, 0, stageW, plotH);
        }

        // Progressive scanline cursor during pass 0
        if (passCount === 0 && bufW > 0) {
          const scanX = (colCursor / bufW) * stageW;
          ctx.strokeStyle = 'rgba(0, 240, 255, 0.55)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(scanX, 0);
          ctx.lineTo(scanX, plotH);
          ctx.stroke();
        }

        // Active r vertical crosshair
        const probeU = clampFinite((probeR - view.rMin) / Math.max(1e-14, view.rMax - view.rMin), 0, 1, 0.5);
        const probeX = probeU * stageW;
        ctx.strokeStyle = 'rgba(255, 230, 0, 0.55)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(probeX, 0);
        ctx.lineTo(probeX, stageH);
        ctx.stroke();
        ctx.setLineDash([]);

        // 2. Synchronized Lyapunov Exponent Strip λ(r)
        if (showLyapunov && stageH - plotH >= 40) {
          const lyapY = plotH;
          const lyapH = stageH - plotH;
          ctx.fillStyle = '#080a10';
          ctx.fillRect(0, lyapY, stageW, lyapH);

          // Divider bar
          ctx.strokeStyle = '#ff2a85';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(0, lyapY);
          ctx.lineTo(stageW, lyapY);
          ctx.stroke();

          // Zero-line λ = 0
          const zeroY = lyapY + lyapH * 0.42;
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(0, zeroY);
          ctx.lineTo(stageW, zeroY);
          ctx.stroke();

          const scaleY = lyapH * 0.22;
          const colsReady = passCount > 0 ? bufW : colCursor;
          for (let c = 0; c < colsReady; c++) {
            const val = lyapCol[c];
            const sx = (c / bufW) * stageW;
            const barW = Math.max(1, stageW / bufW + 0.5);
            const hPx = clampFinite(val * scaleY, -lyapH * 0.55, lyapH * 0.4, 0);
            ctx.fillStyle = val >= 0 ? 'rgba(255, 42, 133, 0.78)' : 'rgba(0, 240, 255, 0.55)';
            if (hPx >= 0) {
              ctx.fillRect(sx, zeroY - hPx, barW, hPx);
            } else {
              ctx.fillRect(sx, zeroY, barW, -hPx);
            }
          }

          ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
          ctx.font = '700 10px "JetBrains Mono", monospace';
          ctx.textAlign = 'left';
          ctx.fillText(
            host.locale === 'tr' ? 'LYAPUNOV λ(r)  (+KAOS / −PERİYODİK)' : 'LYAPUNOV λ(r)  (+CHAOS / −PERIODIC)',
            12,
            lyapY + 15
          );
        }

        // 3. Synchronized Cobweb Phase-Portrait Inset (top-left)
        if (showCobweb && stageW >= 260 && plotH >= 180) {
          const box = Math.min(170, Math.round(Math.min(stageW, plotH) * 0.32));
          const bx = 14;
          const by = 14;
          const def = MAPS[mapId];
          const xSpan = Math.max(1e-6, def.xMax - def.xMin);

          ctx.fillStyle = 'rgba(5, 6, 10, 0.88)';
          ctx.fillRect(bx, by, box, box);
          ctx.strokeStyle = '#00f0ff';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(bx, by, box, box);

          // Identity line y = x
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(bx, by + box);
          ctx.lineTo(bx + box, by);
          ctx.stroke();

          // Map transfer curve y = f_r(x)
          ctx.strokeStyle = '#00f0ff';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          const curvePts = 64;
          for (let i = 0; i <= curvePts; i++) {
            const t = i / curvePts;
            const xv = def.xMin + t * xSpan;
            const yv = def.step(xv, probeR);
            const px = bx + t * box;
            const py = by + box - clampFinite((yv - def.xMin) / xSpan, 0, 1, 0) * box;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();

          // Cobweb staircase trajectory
          ctx.strokeStyle = 'rgba(255, 230, 0, 0.82)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          let cxVal = orbitSample[0];
          const sx0 = bx + clampFinite((cxVal - def.xMin) / xSpan, 0, 1, 0.5) * box;
          const sy0 = by + box - clampFinite((cxVal - def.xMin) / xSpan, 0, 1, 0.5) * box;
          ctx.moveTo(sx0, sy0);
          for (let i = 1; i < 40; i++) {
            const nyVal = orbitSample[i];
            const px = bx + clampFinite((cxVal - def.xMin) / xSpan, 0, 1, 0.5) * box;
            const py = by + box - clampFinite((nyVal - def.xMin) / xSpan, 0, 1, 0.5) * box;
            const px2 = bx + clampFinite((nyVal - def.xMin) / xSpan, 0, 1, 0.5) * box;
            ctx.lineTo(px, py);
            ctx.lineTo(px2, py);
            cxVal = nyVal;
          }
          ctx.stroke();

          ctx.fillStyle = '#00f0ff';
          ctx.font = '700 9px "JetBrains Mono", monospace';
          ctx.textAlign = 'left';
          const cobwebPrefix = host.locale === 'tr' ? 'ÖRÜMCEK AĞI' : 'COBWEB';
          ctx.fillText(`${cobwebPrefix} · r = ${probeR.toFixed(4)}`, bx + 6, by + 13);
        }

        // 4. Box-Zoom Selection Marquee
        if (draggingBox) {
          const rx = Math.min(dragStartX, dragCurrX);
          const ry = Math.min(dragStartY, dragCurrY);
          const rw = Math.abs(dragCurrX - dragStartX);
          const rh = Math.abs(dragCurrY - dragStartY);
          ctx.fillStyle = 'rgba(255, 42, 133, 0.14)';
          ctx.fillRect(rx, ry, rw, rh);
          ctx.strokeStyle = '#ffe600';
          ctx.lineWidth = 1.75;
          ctx.setLineDash([5, 4]);
          ctx.strokeRect(rx, ry, rw, rh);
          ctx.setLineDash([]);
        }
      },

      dispose() {
        aux = null;
        imgData = null;
        pixels32 = null;
        zoomStack.length = 0;
      },
    };
  },
};

export default bifurcationChaosPlugin;
