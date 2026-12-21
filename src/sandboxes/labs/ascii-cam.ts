/**
 * Greenroom Esoteric Lab — Real-Time ASCII & Luminance/Edge Rasterizer (`ascii-cam`).
 * - Live webcam capture via `navigator.mediaDevices.getUserMedia` with strict lifecycle management:
 *   registers `MediaStream` via `host.trackMediaStream()` and stops every `MediaStreamTrack`
 *   cleanly on toggle-off, error, race cancellation, and `dispose()`.
 * - Graceful procedural 3D / plasma / wave-interference test-signal fallback when camera is off,
 *   unavailable, or permission-denied — zero-GC TypedArray luma/RGB buffers + Sobel edge blend.
 * - Character ramp presets (Standard, Blocks, Matrix, Braille), color/monochrome/CRT modes,
 *   mirror toggle, and clipboard ASCII snapshot copy.
 */

import { clampFinite, warnOnce } from '../engine/diagnostics.ts';
import type {
  AuxCanvasHandle,
  CanvasSize,
  ControlSpec,
  ControlValue,
  KeyInput,
  PointerInput,
  SandboxHostApi,
  SandboxPlugin,
  SandboxPluginInstance,
} from '../engine/types.ts';

type RampId = 'standard' | 'blocks' | 'matrix' | 'braille';
type ColorMode = 'phosphor' | 'color' | 'crt' | 'amber' | 'inverted';
type TestScene = 'torus' | 'plasma' | 'wave';
type SourceState = 'test' | 'requesting' | 'webcam' | 'denied';

const RAMPS: Record<RampId, string> = {
  standard: ' .:-=+*#%@',
  blocks: ' ░▒▓█',
  matrix: ' .,:;+*?%S#01',
  braille: ' ⠁⠃⠇⠏⠟⠿⡿⣿',
};

const VALID_RAMPS = new Set<string>(Object.keys(RAMPS));
const VALID_COLOR_MODES = new Set<string>(['phosphor', 'color', 'crt', 'amber', 'inverted']);
const VALID_SCENES = new Set<string>(['torus', 'plasma', 'wave']);

const MAX_COLS = 140;
const MIN_COLS = 32;
const MAX_ROWS = 96;
const MAX_CELLS = MAX_COLS * MAX_ROWS;

const ASCII_CAM_CONTROLS: readonly ControlSpec[] = [
  {
    kind: 'readout',
    id: 'telemetry',
    columns: 3,
    items: [
      { id: 'source', label: { tr: 'KAYNAK', en: 'SOURCE' }, value: 'SIGNAL', tone: 'lime' },
      { id: 'grid', label: { tr: 'IZGARA', en: 'GRID' }, value: '84×44', tone: 'cyan' },
      { id: 'luma', label: { tr: 'PARLAKLIK', en: 'LUMA' }, value: '0%', tone: 'yellow' },
    ],
  },
  {
    kind: 'preset',
    id: 'ramp',
    label: { tr: 'KARAKTER RAMPASI', en: 'CHARACTER RAMP' },
    activeId: 'standard',
    columns: 2,
    options: [
      { id: 'standard', label: { tr: 'STANDART', en: 'STANDARD' } },
      { id: 'blocks', label: { tr: 'BLOKLAR', en: 'BLOCKS' } },
      { id: 'matrix', label: { tr: 'MATRİKS', en: 'MATRIX' } },
      { id: 'braille', label: { tr: 'BRAİLLE', en: 'BRAILLE' } },
    ],
  },
  {
    kind: 'select',
    id: 'colorMode',
    label: { tr: 'RENK MODU', en: 'COLOR MODE' },
    value: 'phosphor',
    options: [
      { value: 'phosphor', label: { tr: 'CRT Fosfor Yeşil', en: 'CRT Phosphor Green' } },
      { value: 'color', label: { tr: 'Tam RGB Renkli', en: 'Full RGB Color' } },
      { value: 'crt', label: { tr: 'Siber CRT Ayrımı', en: 'Cyber CRT Split' } },
      { value: 'amber', label: { tr: 'Kehribar Terminal', en: 'Amber Terminal' } },
      { value: 'inverted', label: { tr: 'Ters Mürekkep', en: 'Inverted Ink' } },
    ],
  },
  {
    kind: 'select',
    id: 'testScene',
    label: { tr: 'TEST SİNYALİ (KAMERA KAPALI)', en: 'TEST SIGNAL (CAM OFF)' },
    value: 'torus',
    options: [
      { value: 'torus', label: { tr: '3D Dönen Torus', en: '3D Rotating Torus' } },
      { value: 'plasma', label: { tr: 'Plazma Girişimi', en: 'Plasma Interference' } },
      { value: 'wave', label: { tr: 'Dalga Kırınımı', en: 'Wave Diffraction' } },
    ],
  },
  {
    kind: 'toggle',
    id: 'camera',
    label: { tr: 'CANLI WEBCAM', en: 'LIVE WEBCAM' },
    value: false,
    onLabel: { tr: 'AÇIK', en: 'LIVE' },
    offLabel: { tr: 'TEST', en: 'TEST' },
  },
  {
    kind: 'toggle',
    id: 'mirror',
    label: { tr: 'AYNA YANSITMA', en: 'MIRROR FLIP' },
    value: true,
    onLabel: { tr: 'AYNALI', en: 'MIRROR' },
    offLabel: { tr: 'NORMAL', en: 'NORMAL' },
  },
  {
    kind: 'slider',
    id: 'resolution',
    label: { tr: 'SÜTUN ÇÖZÜNÜRLÜĞÜ', en: 'COLUMN DENSITY' },
    min: MIN_COLS,
    max: MAX_COLS,
    step: 4,
    value: 84,
    unit: 'ch',
  },
  {
    kind: 'slider',
    id: 'contrast',
    label: { tr: 'KONTRAST', en: 'CONTRAST' },
    min: 0.4,
    max: 2.6,
    step: 0.05,
    value: 1.25,
    precision: 2,
  },
  {
    kind: 'slider',
    id: 'edgeMix',
    label: { tr: 'SOBEL KENAR', en: 'SOBEL EDGES' },
    min: 0,
    max: 1,
    step: 0.05,
    value: 0.25,
    precision: 2,
  },
  {
    kind: 'button',
    id: 'copyAscii',
    label: { tr: '📋 ASCII KARE KOPYALA', en: '📋 COPY ASCII SNAPSHOT' },
    variant: 'primary',
  },
];

function quantizeColor(r: number, g: number, b: number): string {
  const rq = (r >> 4) << 4;
  const gq = (g >> 4) << 4;
  const bq = (b >> 4) << 4;
  return `rgb(${rq},${gq},${bq})`;
}

function createAsciiCamInstance(host: SandboxHostApi): SandboxPluginInstance {
  let rampId: RampId = 'standard';
  let colorMode: ColorMode = 'phosphor';
  let testScene: TestScene = 'torus';
  let cameraWanted = false;
  let mirror = true;
  let targetCols = 84;
  let contrast = 1.25;
  let edgeMix = 0.25;

  let sourceState: SourceState = 'test';
  let activeStream: MediaStream | null = null;
  let videoEl: HTMLVideoElement | null = null;
  let auxCanvas: AuxCanvasHandle | null = null;
  let camRequestId = 0;
  let disposed = false;

  let viewW = 0;
  let viewH = 0;
  let cols = 84;
  let rows = 44;
  let simTime = 0;
  let readoutAccum = 0;
  let copyFeedbackTimer = 0;

  let pointerU = 0.5;
  let pointerV = 0.5;
  let pointerEnergy = 0;
  let meanLuma = 0;

  // Reusable zero-GC frame buffers
  const lumaBuf = new Float32Array(MAX_CELLS);
  const edgeBuf = new Float32Array(MAX_CELLS);
  const edgeDirBuf = new Uint8Array(MAX_CELLS);
  const rBuf = new Uint8Array(MAX_CELLS);
  const gBuf = new Uint8Array(MAX_CELLS);
  const bBuf = new Uint8Array(MAX_CELLS);
  const charRowScratch: string[] = [];

  function stopTracks(stream: MediaStream | null): void {
    if (!stream) return;
    try {
      const tracks = stream.getTracks();
      for (let i = 0; i < tracks.length; i++) {
        tracks[i].stop();
      }
    } catch (err) {
      warnOnce('ascii-cam:stop-tracks', 'Failed while stopping MediaStream tracks', err);
    }
  }

  function detachVideo(v: HTMLVideoElement | null): void {
    if (!v) return;
    try {
      v.pause();
      v.srcObject = null;
    } catch (err) {
      warnOnce('ascii-cam:video-detach', 'Failed detaching webcam video element', err);
    }
  }

  function releaseLocalSession(stream: MediaStream, video: HTMLVideoElement | null): void {
    detachVideo(video);
    stopTracks(stream);
    if (video && videoEl === video) {
      videoEl = null;
    }
    if (activeStream === stream) {
      activeStream = null;
    }
  }

  function stopCamera(nextState: SourceState = 'test'): void {
    camRequestId++;
    const stream = activeStream;
    activeStream = null;
    stopTracks(stream);
    if (videoEl) {
      detachVideo(videoEl);
      videoEl = null;
    }
    sourceState = nextState;
    syncStatus();
  }

  function syncStatus(): void {
    const tr = host.locale === 'tr';
    if (copyFeedbackTimer > 0) {
      host.setStatus(tr ? 'KOPYALANDI' : 'COPIED', 'lime');
      return;
    }
    if (sourceState === 'webcam') {
      host.setStatus(tr ? 'WEBCAM CANLI' : 'WEBCAM LIVE', 'lime');
      host.setReadout('source', 'WEBCAM', 'lime');
    } else if (sourceState === 'requesting') {
      host.setStatus(tr ? 'KAMERA İSTENİYOR' : 'CONNECTING CAM', 'yellow');
      host.setReadout('source', 'SYNC...', 'yellow');
    } else if (sourceState === 'denied') {
      host.setStatus(tr ? 'TEST SİNYALİ (İZİN YOK)' : 'FALLBACK (NO CAM)', 'pink');
      host.setReadout('source', 'FALLBACK', 'pink');
    } else {
      host.setStatus(tr ? 'TEST SİNYALİ' : 'TEST SIGNAL', 'cyan');
      host.setReadout('source', 'SIGNAL', 'cyan');
    }
  }

  async function startCamera(): Promise<void> {
    if (disposed) return;
    stopCamera('requesting');
    const reqId = camRequestId;

    const mediaDevices = typeof navigator !== 'undefined' ? navigator.mediaDevices : undefined;
    if (!mediaDevices || typeof mediaDevices.getUserMedia !== 'function') {
      warnOnce('ascii-cam:no-media', 'navigator.mediaDevices.getUserMedia unavailable; using test signal');
      cameraWanted = false;
      host.setParam('camera', false);
      sourceState = 'denied';
      syncStatus();
      return;
    }

    try {
      const stream = await mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });

      if (disposed || reqId !== camRequestId || !cameraWanted) {
        stopTracks(stream);
        return;
      }

      activeStream = host.trackMediaStream(stream);
      let localVideo: HTMLVideoElement | null = null;
      if (typeof document !== 'undefined') {
        const video = document.createElement('video');
        video.muted = true;
        video.playsInline = true;
        video.autoplay = true;
        video.srcObject = stream;
        localVideo = video;
        videoEl = video;
        try {
          await video.play();
        } catch (playErr) {
          if (disposed || reqId !== camRequestId || !cameraWanted) {
            releaseLocalSession(stream, localVideo);
            return;
          }
          warnOnce('ascii-cam:video-play', 'Webcam video.play() rejected', playErr);
          releaseLocalSession(stream, localVideo);
          cameraWanted = false;
          host.setParam('camera', false);
          sourceState = 'denied';
          syncStatus();
          return;
        }
      }

      if (disposed || reqId !== camRequestId || !cameraWanted) {
        releaseLocalSession(stream, localVideo);
        return;
      }

      sourceState = 'webcam';
      syncStatus();
    } catch (err) {
      if (disposed || reqId !== camRequestId) return;
      warnOnce('ascii-cam:getusermedia', 'Webcam access denied or unavailable; falling back to procedural signal', err);
      cameraWanted = false;
      host.setParam('camera', false);
      sourceState = 'denied';
      syncStatus();
    }
  }

  function recomputeGrid(): void {
    const safeW = Math.max(160, viewW || 800);
    const safeH = Math.max(120, viewH || 500);
    cols = Math.max(MIN_COLS, Math.min(MAX_COLS, Math.round(targetCols)));
    const aspect = safeH / safeW;
    // Monospace characters are roughly 1.85x taller than wide
    rows = Math.max(16, Math.min(MAX_ROWS, Math.round(cols * aspect * 0.56)));
    host.setReadout('grid', `${cols}×${rows}`, 'cyan');
    if (auxCanvas) {
      auxCanvas.resize(cols, rows);
    }
  }

  function sampleWebcamFrame(): boolean {
    if (sourceState !== 'webcam' || !videoEl || videoEl.readyState < 2) {
      return false;
    }
    const vw = videoEl.videoWidth;
    const vh = videoEl.videoHeight;
    if (vw <= 0 || vh <= 0) return false;

    if (!auxCanvas) {
      auxCanvas = host.createAuxCanvas(cols, rows);
    }
    if (!auxCanvas) return false;
    if (auxCanvas.canvas.width !== cols || auxCanvas.canvas.height !== rows) {
      auxCanvas.resize(cols, rows);
    }

    const actx = auxCanvas.ctx;
    try {
      actx.save();
      try {
        if (mirror) {
          actx.translate(cols, 0);
          actx.scale(-1, 1);
        }
        // Cover-crop video cleanly onto sampling grid
        const srcAspect = vw / vh;
        const dstAspect = (cols / rows) * 0.56;
        let sx = 0;
        let sy = 0;
        let sw = vw;
        let sh = vh;
        if (srcAspect > dstAspect) {
          sw = vh * dstAspect;
          sx = (vw - sw) * 0.5;
        } else {
          sh = vw / dstAspect;
          sy = (vh - sh) * 0.5;
        }
        actx.drawImage(videoEl, sx, sy, sw, sh, 0, 0, cols, rows);
      } finally {
        actx.restore();
      }

      const img = actx.getImageData(0, 0, cols, rows);
      const data = img.data;
      let sum = 0;
      const count = cols * rows;
      for (let i = 0; i < count; i++) {
        const p = i * 4;
        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];
        rBuf[i] = r;
        gBuf[i] = g;
        bBuf[i] = b;
        const rawLuma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        const adj = Math.max(0, Math.min(1, (rawLuma - 0.5) * contrast + 0.5));
        lumaBuf[i] = adj;
        sum += adj;
      }
      meanLuma = count > 0 ? sum / count : 0;
      return true;
    } catch (err) {
      warnOnce('ascii-cam:sample-video', 'Unable to sample webcam frame; reverting to test signal', err);
      return false;
    }
  }

  function renderProceduralSignal(t: number): void {
    const count = cols * rows;
    const invCols = 1 / Math.max(1, cols - 1);
    const invRows = 1 / Math.max(1, rows - 1);

    const lx = (pointerU - 0.5) * 2.2 + Math.cos(t * 0.7) * 0.4;
    const ly = (pointerV - 0.5) * 2.2 + Math.sin(t * 0.5) * 0.4;
    const lz = 1.3;
    const lLen = Math.hypot(lx, ly, lz) || 1;
    const nlx = lx / lLen;
    const nly = ly / lLen;
    const nlz = lz / lLen;

    const ca = Math.cos(t * 0.65);
    const sa = Math.sin(t * 0.65);
    const cb = Math.cos(t * 0.43);
    const sb = Math.sin(t * 0.43);

    let sum = 0;
    for (let y = 0; y < rows; y++) {
      const ny = (y * invRows - 0.5) * 2.0;
      const rowOff = y * cols;
      for (let x = 0; x < cols; x++) {
        const nx = (x * invCols - 0.5) * 2.4;
        const idx = rowOff + x;

        let lum = 0;
        let rr = 0;
        let gg = 0;
        let bb = 0;

        if (testScene === 'torus') {
          // Analytic ray-marched rotating 3D torus + plasma halo
          let rox = nx * 1.15;
          let roy = ny * 1.15;
          let roz = -2.8;
          let rdx = nx * 0.16;
          let rdy = ny * 0.16;
          let rdz = 1.0;
          const rdl = Math.hypot(rdx, rdy, rdz) || 1;
          rdx /= rdl;
          rdy /= rdl;
          rdz /= rdl;

          let dist = 0;
          let hit = false;
          let hx = 0;
          let hy = 0;
          let hz = 0;

          for (let step = 0; step < 14; step++) {
            const px = rox + rdx * dist;
            const py = roy + rdy * dist;
            const pz = roz + rdz * dist;

            // Rotate point around X and Y
            const y1 = py * cb - pz * sb;
            const z1 = py * sb + pz * cb;
            const x2 = px * ca + z1 * sa;
            const z2 = -px * sa + z1 * ca;

            const qx = Math.hypot(x2, z2) - 0.88;
            const d = Math.hypot(qx, y1) - 0.34;
            if (d < 0.025) {
              hit = true;
              hx = x2;
              hy = y1;
              hz = z2;
              break;
            }
            dist += d;
            if (dist > 5.5) break;
          }

          if (hit) {
            const rad = Math.hypot(hx, hz) || 1e-4;
            const cx = (hx / rad) * 0.88;
            const cz = (hz / rad) * 0.88;
            let nrmX = hx - cx;
            let nrmY = hy;
            let nrmZ = hz - cz;
            const nl = Math.hypot(nrmX, nrmY, nrmZ) || 1;
            nrmX /= nl;
            nrmY /= nl;
            nrmZ /= nl;

            const diff = Math.max(0.08, nrmX * nlx + nrmY * nly + nrmZ * nlz);
            const spec = Math.pow(Math.max(0, nrmZ * 0.7 + nrmX * nlx * 0.5 + 0.2), 10) * 0.65;
            lum = Math.min(1, diff * 0.82 + spec + 0.08);
            const huePhase = Math.atan2(hz, hx) + t * 0.6;
            rr = (0.5 + 0.5 * Math.sin(huePhase)) * lum * 255;
            gg = (0.5 + 0.5 * Math.sin(huePhase + 2.094)) * lum * 255;
            bb = (0.5 + 0.5 * Math.sin(huePhase + 4.188)) * lum * 255;
          } else {
            // Subtle animated wireframe radar backdrop
            const ring = Math.sin(Math.hypot(nx, ny) * 8 - t * 2.4);
            lum = Math.max(0, ring * 0.14 + 0.06);
            rr = lum * 40;
            gg = lum * 210;
            bb = lum * 170;
          }
        } else if (testScene === 'plasma') {
          const v1 = Math.sin(nx * 3.1 + t * 1.4);
          const v2 = Math.sin(ny * 3.5 - t * 1.1);
          const v3 = Math.sin((nx + ny) * 2.4 + t * 0.9);
          const d = Math.hypot(nx - (pointerU - 0.5) * 2.0, ny - (pointerV - 0.5) * 2.0);
          const v4 = Math.sin(d * 5.2 - t * 2.6);
          const v = (v1 + v2 + v3 + v4) * 0.25;
          lum = v * 0.5 + 0.5;
          rr = (0.5 + 0.5 * Math.sin(v * Math.PI + t)) * 255;
          gg = (0.5 + 0.5 * Math.sin(v * Math.PI + 2.1 - t * 0.5)) * 255;
          bb = (0.5 + 0.5 * Math.sin(v * Math.PI + 4.2)) * 255;
        } else {
          // Dual-source wave diffraction interference
          const dx1 = nx + 0.65 * Math.cos(t * 0.5);
          const dy1 = ny + 0.4 * Math.sin(t * 0.7);
          const dx2 = nx - 0.65 * Math.cos(t * 0.6);
          const dy2 = ny - 0.4 * Math.sin(t * 0.5);
          const w1 = Math.sin(Math.hypot(dx1, dy1) * 10 - t * 3.6);
          const w2 = Math.sin(Math.hypot(dx2, dy2) * 10 - t * 3.2);
          const env = Math.exp(-0.28 * (nx * nx + ny * ny));
          lum = Math.max(0, Math.min(1, 0.5 + 0.48 * (w1 + w2) * 0.5 * (0.4 + 0.6 * env)));
          rr = Math.min(255, (0.2 + 0.8 * lum) * 255);
          gg = Math.min(255, (0.3 + 0.7 * (1 - Math.abs(lum - 0.5) * 2)) * 255);
          bb = Math.min(255, (0.5 + 0.5 * (1 - lum)) * 255);
        }

        // Interactive pointer ripple highlight
        if (pointerEnergy > 0.01) {
          const pd = Math.hypot(x * invCols - pointerU, y * invRows - pointerV);
          const glow = Math.exp(-pd * pd * 35) * pointerEnergy * 0.42;
          lum = Math.min(1, lum + glow);
        }

        const adj = Math.max(0, Math.min(1, (lum - 0.5) * contrast + 0.5));
        lumaBuf[idx] = adj;
        rBuf[idx] = Math.max(0, Math.min(255, rr | 0));
        gBuf[idx] = Math.max(0, Math.min(255, gg | 0));
        bBuf[idx] = Math.max(0, Math.min(255, bb | 0));
        sum += adj;
      }
    }
    meanLuma = count > 0 ? sum / count : 0;
  }

  function computeSobelEdges(): void {
    if (edgeMix <= 0.001) return;
    for (let y = 0; y < rows; y++) {
      const y0 = y > 0 ? y - 1 : 0;
      const y2 = y + 1 < rows ? y + 1 : rows - 1;
      for (let x = 0; x < cols; x++) {
        const x0 = x > 0 ? x - 1 : 0;
        const x2 = x + 1 < cols ? x + 1 : cols - 1;

        const tl = lumaBuf[y0 * cols + x0];
        const tc = lumaBuf[y0 * cols + x];
        const tr = lumaBuf[y0 * cols + x2];
        const ml = lumaBuf[y * cols + x0];
        const mr = lumaBuf[y * cols + x2];
        const bl = lumaBuf[y2 * cols + x0];
        const bc = lumaBuf[y2 * cols + x];
        const br = lumaBuf[y2 * cols + x2];

        const gx = -tl + tr - 2 * ml + 2 * mr - bl + br;
        const gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
        const mag = Math.min(1, Math.hypot(gx, gy) * 0.65);
        const idx = y * cols + x;
        edgeBuf[idx] = mag;

        // Quantize tangent orientation into 0='|', 1='/', 2='-', 3='\\'
        const ang = ((Math.atan2(gy, gx) + Math.PI) / Math.PI) * 4;
        edgeDirBuf[idx] = (Math.round(ang) & 3);
      }
    }
  }

  function pickGlyph(idx: number, ramp: string): string {
    const rLen = ramp.length;
    if (edgeMix > 0.05 && edgeBuf[idx] > 0.35 + (1 - edgeMix) * 0.45) {
      const dir = edgeDirBuf[idx];
      if (dir === 0) return '|';
      if (dir === 1) return '/';
      if (dir === 2) return '-';
      return '\\';
    }
    const v = lumaBuf[idx];
    const blended = Math.max(0, Math.min(1, v * (1 - edgeMix * 0.35) + edgeBuf[idx] * edgeMix * 0.5));
    const ci = Math.min(rLen - 1, Math.max(0, Math.floor(blended * rLen)));
    return ramp[ci];
  }

  function buildAsciiTextSnapshot(): string {
    const ramp = RAMPS[rampId];
    charRowScratch.length = 0;
    for (let y = 0; y < rows; y++) {
      let line = '';
      const rowOff = y * cols;
      for (let x = 0; x < cols; x++) {
        line += pickGlyph(rowOff + x, ramp);
      }
      charRowScratch.push(line);
    }
    return charRowScratch.join('\n');
  }

  async function copySnapshotToClipboard(): Promise<void> {
    const snapshot = buildAsciiTextSnapshot();
    const clipboard = typeof navigator !== 'undefined' ? navigator.clipboard : undefined;
    if (!clipboard || typeof clipboard.writeText !== 'function') {
      warnOnce('ascii-cam:clipboard', 'Clipboard API unavailable for ASCII snapshot copy');
      host.setStatus(host.locale === 'tr' ? 'PANO YOK' : 'NO CLIPBOARD', 'pink');
      return;
    }
    try {
      await clipboard.writeText(snapshot);
      if (disposed) return;
      copyFeedbackTimer = 1.6;
      syncStatus();
    } catch (err) {
      warnOnce('ascii-cam:clipboard-write', 'Clipboard writeText failed', err);
      if (!disposed) {
        host.setStatus(host.locale === 'tr' ? 'KOPYALAMA REDDİ' : 'COPY DENIED', 'pink');
      }
    }
  }

  function drawFrame(ctx: CanvasRenderingContext2D): void {
    const w = viewW;
    const h = viewH;
    if (w <= 0 || h <= 0) return;

    const inverted = colorMode === 'inverted';
    ctx.fillStyle = inverted ? '#f4f4ee' : '#050807';
    ctx.fillRect(0, 0, w, h);

    const cellW = w / cols;
    const cellH = h / rows;
    const fontPx = Math.max(6, Math.min(cellH * 1.08, cellW * 1.75));

    ctx.font = `700 ${fontPx.toFixed(1)}px "JetBrains Mono", ui-monospace, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const ramp = RAMPS[rampId];

    if (colorMode === 'phosphor' || colorMode === 'amber' || colorMode === 'inverted') {
      const baseColor =
        colorMode === 'phosphor'
          ? '#10b981'
          : colorMode === 'amber'
            ? '#f59e0b'
            : '#111111';
      ctx.fillStyle = baseColor;
      for (let y = 0; y < rows; y++) {
        const py = (y + 0.5) * cellH;
        const rowOff = y * cols;
        for (let x = 0; x < cols; x++) {
          const idx = rowOff + x;
          const ch = pickGlyph(idx, ramp);
          if (ch === ' ') continue;
          const lum = lumaBuf[idx];
          ctx.globalAlpha = inverted ? 0.35 + lum * 0.65 : 0.28 + lum * 0.72;
          ctx.fillText(ch, (x + 0.5) * cellW, py);
        }
      }
      ctx.globalAlpha = 1;
    } else if (colorMode === 'crt') {
      // Cyber CRT chromatic cyan/magenta split
      for (let y = 0; y < rows; y++) {
        const py = (y + 0.5) * cellH;
        const rowOff = y * cols;
        for (let x = 0; x < cols; x++) {
          const idx = rowOff + x;
          const ch = pickGlyph(idx, ramp);
          if (ch === ' ') continue;
          const px = (x + 0.5) * cellW;
          const lum = lumaBuf[idx];
          if (lum > 0.65) {
            ctx.fillStyle = 'rgba(255, 42, 133, 0.55)';
            ctx.fillText(ch, px - 1.2, py);
            ctx.fillStyle = '#00f0ff';
            ctx.fillText(ch, px + 0.6, py);
          } else {
            ctx.fillStyle = lum > 0.35 ? '#00f0ff' : '#10b981';
            ctx.globalAlpha = 0.35 + lum * 0.65;
            ctx.fillText(ch, px, py);
            ctx.globalAlpha = 1;
          }
        }
      }
    } else {
      // Full RGB color mode with quantized style batching
      let lastStyle = '';
      for (let y = 0; y < rows; y++) {
        const py = (y + 0.5) * cellH;
        const rowOff = y * cols;
        for (let x = 0; x < cols; x++) {
          const idx = rowOff + x;
          const ch = pickGlyph(idx, ramp);
          if (ch === ' ') continue;
          const style = quantizeColor(rBuf[idx], gBuf[idx], bBuf[idx]);
          if (style !== lastStyle) {
            ctx.fillStyle = style;
            lastStyle = style;
          }
          ctx.fillText(ch, (x + 0.5) * cellW, py);
        }
      }
    }

    // Subtle CRT scanlines on phosphor / amber / crt modes
    if (!inverted) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
      for (let sy = 0; sy < h; sy += 4) {
        ctx.fillRect(0, sy, w, 1);
      }
    }
  }

  recomputeGrid();
  syncStatus();

  return {
    resize(size: CanvasSize) {
      viewW = size.width;
      viewH = size.height;
      recomputeGrid();
    },

    update(dt: number) {
      const safeDt = clampFinite(dt, 0, 0.1, 1 / 60);
      simTime += safeDt;
      pointerEnergy = Math.max(0, pointerEnergy - safeDt * 1.4);

      if (copyFeedbackTimer > 0) {
        copyFeedbackTimer = Math.max(0, copyFeedbackTimer - safeDt);
        if (copyFeedbackTimer === 0) syncStatus();
      }

      const sampledCam = sampleWebcamFrame();
      if (!sampledCam) {
        renderProceduralSignal(simTime);
      }
      computeSobelEdges();

      readoutAccum += safeDt;
      if (readoutAccum >= 0.18) {
        readoutAccum = 0;
        host.setReadout('luma', `${Math.round(meanLuma * 100)}%`, 'yellow');
      }
    },

    render() {
      const ctx = host.ctx2d;
      if (!ctx) return;
      drawFrame(ctx);
    },

    onControl(id: string, value: ControlValue) {
      if (id === 'colorMode' && typeof value === 'string' && VALID_COLOR_MODES.has(value)) {
        colorMode = value as ColorMode;
      } else if (id === 'testScene' && typeof value === 'string' && VALID_SCENES.has(value)) {
        testScene = value as TestScene;
      } else if (id === 'camera') {
        const next = Boolean(value);
        cameraWanted = next;
        if (next) {
          void startCamera();
        } else {
          stopCamera('test');
        }
      } else if (id === 'mirror') {
        mirror = Boolean(value);
      } else if (id === 'resolution') {
        targetCols = clampFinite(value, MIN_COLS, MAX_COLS, targetCols);
        recomputeGrid();
      } else if (id === 'contrast') {
        contrast = clampFinite(value, 0.4, 2.6, contrast);
      } else if (id === 'edgeMix') {
        edgeMix = clampFinite(value, 0, 1, edgeMix);
      }
    },

    onPreset(controlId: string, presetId: string) {
      if (controlId === 'ramp' && VALID_RAMPS.has(presetId)) {
        rampId = presetId as RampId;
        host.setActivePreset('ramp', rampId);
      }
    },

    onAction(id: string) {
      if (id === 'copyAscii') {
        void copySnapshotToClipboard();
      }
    },

    onReset() {
      rampId = 'standard';
      colorMode = 'phosphor';
      testScene = 'torus';
      mirror = true;
      targetCols = 84;
      contrast = 1.25;
      edgeMix = 0.25;
      cameraWanted = false;
      stopCamera('test');
      host.setActivePreset('ramp', rampId);
      host.setParam('colorMode', colorMode);
      host.setParam('testScene', testScene);
      host.setParam('camera', false);
      host.setParam('mirror', mirror);
      host.setParam('resolution', targetCols);
      host.setParam('contrast', contrast);
      host.setParam('edgeMix', edgeMix);
      recomputeGrid();
    },

    onPointerMove(pointer: PointerInput) {
      pointerU = clampFinite(pointer.u, 0, 1, 0.5);
      pointerV = clampFinite(pointer.v, 0, 1, 0.5);
      pointerEnergy = Math.min(1, pointerEnergy + (pointer.down ? 0.55 : 0.2));
    },

    onPointerDown(pointer: PointerInput) {
      pointerU = clampFinite(pointer.u, 0, 1, 0.5);
      pointerV = clampFinite(pointer.v, 0, 1, 0.5);
      pointerEnergy = 1;
    },

    onKeyDown(key: KeyInput) {
      if (key.key === 'c' || key.key === 'C') {
        void copySnapshotToClipboard();
      }
    },

    dispose() {
      disposed = true;
      cameraWanted = false;
      stopCamera('test');
      auxCanvas = null;
    },
  };
}

const asciiCamPlugin: SandboxPlugin = {
  slug: 'ascii-cam',
  backend: 'canvas2d',
  hudTitle: { tr: 'ASCII RASTER MOTORU', en: 'ASCII RASTER ENGINE' },
  tip: {
    tr: 'Canlı webcam açın veya 3D/plazma test sinyalini keşfedin · [C] ASCII kare kopyala',
    en: 'Toggle live webcam or explore the 3D/plasma test signal · [C] copy ASCII frame',
  },
  accentColor: '#10b981',
  controls: ASCII_CAM_CONTROLS,
  context2dOptions: { alpha: false },
  maxDpr: 2,
  showTransport: true,
  showAudioToggle: false,
  cursor: 'crosshair',
  create: createAsciiCamInstance,
};

export default asciiCamPlugin;
