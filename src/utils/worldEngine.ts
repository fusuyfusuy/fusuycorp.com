import { isWorldId, WORLD_REGISTRY, type WorldCanvasKind, type WorldId } from '../data/worlds';
import {
  closeWorldAudio,
  isWorldSfxEnabled,
  playWorldFoley,
  setWorldSfxEnabled,
  syncWorldSfxPreference,
} from './worldAudio';
import { warnOnce } from '../sandboxes/engine/diagnostics';

interface ActiveCanvasEntry {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  kind: WorldCanvasKind;
  width: number;
  height: number;
  visible: boolean;
  allocated: boolean;
  lastFrameMs: number;
}

const FRAME_INTERVAL_MS = 36; // <= 28fps ambient budget
const MAX_DPR = 1.25;
const MAX_CANVAS_W = 1440;
const MAX_CANVAS_H = 860;

let engineAbort: AbortController | null = null;
let canvasObserver: IntersectionObserver | null = null;
let bandObserver: IntersectionObserver | null = null;
let resizeObserver: ResizeObserver | null = null;
let rafId: number | null = null;
let pointerNormX = 0.5;
let pointerNormY = 0.5;
let reducedMotion = false;
const entries = new Map<HTMLCanvasElement, ActiveCanvasEntry>();
const visibleBandPixels = new Map<HTMLElement, number>();

function getMotionQuery(): MediaQueryList | null {
  if (typeof window === 'undefined' || !window.matchMedia) return null;
  return window.matchMedia('(prefers-reduced-motion: reduce)');
}

function applyCanvasSize(entry: ActiveCanvasEntry, cssWidth: number, cssHeight: number): void {
  if (cssWidth <= 0 || cssHeight <= 0) return;
  const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
  const rawW = Math.max(1, Math.floor(cssWidth * dpr));
  const rawH = Math.max(1, Math.floor(cssHeight * dpr));
  const scale = Math.min(1, MAX_CANVAS_W / rawW, MAX_CANVAS_H / rawH);
  const w = Math.max(1, Math.floor(rawW * scale));
  const h = Math.max(1, Math.floor(rawH * scale));
  if (entry.allocated && entry.width === w && entry.height === h) return;
  entry.width = w;
  entry.height = h;
  entry.allocated = true;
  entry.canvas.width = w;
  entry.canvas.height = h;
}

function measureAndResize(entry: ActiveCanvasEntry): void {
  const rect = entry.canvas.getBoundingClientRect();
  applyCanvasSize(entry, rect.width, rect.height);
}

function renderY2kLiquid(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
  ctx.clearRect(0, 0, w, h);
  const orbs = [
    { x: 0.16, y: 0.25, r: 0.28, sx: 0.7, sy: 0.5, c1: 'rgba(0, 245, 255, 0.34)', c2: 'rgba(184, 255, 0, 0.02)' },
    { x: 0.82, y: 0.22, r: 0.32, sx: -0.5, sy: 0.6, c1: 'rgba(220, 232, 248, 0.28)', c2: 'rgba(0, 245, 255, 0.02)' },
    { x: 0.52, y: 0.74, r: 0.35, sx: 0.4, sy: -0.4, c1: 'rgba(184, 255, 0, 0.22)', c2: 'rgba(168, 85, 247, 0.02)' },
    { x: 0.24, y: 0.82, r: 0.24, sx: -0.6, sy: -0.5, c1: 'rgba(192, 132, 252, 0.26)', c2: 'rgba(0, 0, 0, 0)' },
  ];
  const minDim = Math.min(w, h);
  for (let i = 0; i < orbs.length; i++) {
    const o = orbs[i];
    const cx = w * (o.x + Math.sin(t * 0.45 * o.sx + i * 1.7) * 0.06 + (pointerNormX - 0.5) * 0.04);
    const cy = h * (o.y + Math.cos(t * 0.4 * o.sy + i * 2.1) * 0.07 + (pointerNormY - 0.5) * 0.03);
    const rad = Math.max(40, minDim * o.r * (1 + 0.08 * Math.sin(t + i)));
    const grad = ctx.createRadialGradient(cx - rad * 0.25, cy - rad * 0.25, rad * 0.05, cx, cy, rad);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.22, o.c1);
    grad.addColorStop(1, o.c2);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.strokeStyle = 'rgba(216, 226, 236, 0.24)';
  ctx.lineWidth = Math.max(1, w * 0.0014);
  for (let r = 0; r < 3; r++) {
    ctx.beginPath();
    ctx.ellipse(
      w * (0.2 + r * 0.3),
      h * (0.5 + Math.sin(t * 0.3 + r) * 0.08),
      w * (0.18 + r * 0.05),
      h * 0.14,
      -0.35 + r * 0.28 + Math.sin(t * 0.25) * 0.06,
      0,
      Math.PI * 2
    );
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(240, 249, 255, 0.65)';
  for (let s = 0; s < 10; s++) {
    const sx = (((s * 197.3) % 100) / 100) * w;
    const sy = (((s * 73.1) % 100) / 100) * h;
    const pulse = 3 + Math.abs(Math.sin(t * 1.4 + s * 1.3)) * 7;
    ctx.beginPath();
    ctx.moveTo(sx, sy - pulse);
    ctx.quadraticCurveTo(sx, sy, sx + pulse, sy);
    ctx.quadraticCurveTo(sx, sy, sx, sy + pulse);
    ctx.quadraticCurveTo(sx, sy, sx - pulse, sy);
    ctx.quadraticCurveTo(sx, sy, sx, sy - pulse);
    ctx.fill();
  }
  ctx.restore();
}

function renderBauhausKandinsky(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
  ctx.clearRect(0, 0, w, h);
  const px = (pointerNormX - 0.5) * 24;
  const py = (pointerNormY - 0.5) * 16;
  const unit = Math.min(w, h);

  ctx.strokeStyle = 'rgba(17, 17, 17, 0.12)';
  ctx.lineWidth = Math.max(1, unit * 0.0025);
  ctx.beginPath();
  ctx.moveTo(0, h * 0.85);
  ctx.lineTo(w * 0.62, 0);
  ctx.moveTo(w * 0.35, h);
  ctx.lineTo(w, h * 0.15);
  ctx.stroke();

  ctx.fillStyle = 'rgba(20, 70, 160, 0.16)';
  ctx.beginPath();
  ctx.arc(
    w * 0.86 + px * 0.6,
    h * 0.28 + py * 0.6,
    unit * 0.34,
    Math.PI * 0.15 + Math.sin(t * 0.4) * 0.15,
    Math.PI * 1.25
  );
  ctx.fill();

  ctx.strokeStyle = 'rgba(225, 45, 36, 0.38)';
  ctx.lineWidth = Math.max(4, unit * 0.022);
  ctx.beginPath();
  ctx.arc(w * 0.14 - px * 0.5, h * 0.72 - py * 0.4, unit * 0.22, t * 0.3, t * 0.3 + Math.PI * 1.35);
  ctx.stroke();

  ctx.save();
  ctx.translate(w * 0.74 + px * 0.35, h * 0.76 + py * 0.35);
  ctx.rotate(Math.sin(t * 0.35) * 0.12 - 0.2);
  ctx.fillStyle = 'rgba(245, 196, 0, 0.34)';
  const tri = unit * 0.2;
  ctx.beginPath();
  ctx.moveTo(0, -tri);
  ctx.lineTo(tri * 0.9, tri * 0.75);
  ctx.lineTo(-tri * 0.9, tri * 0.75);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = 'rgba(17, 17, 17, 0.3)';
  ctx.lineWidth = 2;
  const anchorX = w * 0.48;
  const bobX = anchorX + Math.sin(t * 0.6) * unit * 0.08 + px * 0.4;
  const bobY = h * 0.32;
  ctx.beginPath();
  ctx.moveTo(anchorX, 0);
  ctx.lineTo(bobX, bobY);
  ctx.stroke();
  ctx.fillStyle = '#111111';
  ctx.beginPath();
  ctx.arc(bobX, bobY, Math.max(5, unit * 0.015), 0, Math.PI * 2);
  ctx.fill();
}

function renderBaroqueDust(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
  ctx.clearRect(0, 0, w, h);
  const haloX = w * (0.5 + (pointerNormX - 0.5) * 0.16);
  const haloY = h * (0.34 + (pointerNormY - 0.5) * 0.12);
  const rad = Math.max(w, h) * 0.55;
  const glow = ctx.createRadialGradient(haloX, haloY, 10, haloX, haloY, rad);
  glow.addColorStop(0, 'rgba(245, 206, 114, 0.16)');
  glow.addColorStop(0.45, 'rgba(181, 118, 44, 0.06)');
  glow.addColorStop(1, 'rgba(20, 8, 14, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 42; i++) {
    const seed = i * 37.91;
    const x = (((seed * 13.7 + t * (6 + (i % 5) * 2)) % w) + w) % w;
    const y = (((seed * 29.3 - t * (9 + (i % 4) * 3)) % h) + h) % h;
    const alpha = 0.2 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.6 + i));
    const size = 1.2 + (i % 3) * 1.1;
    ctx.fillStyle = `rgba(250, 224, 152, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
  }
}

function renderCrtRaster(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
  ctx.clearRect(0, 0, w, h);
  const sweepY = ((t * 58) % (h + 120)) - 60;
  const bar = ctx.createLinearGradient(0, sweepY - 40, 0, sweepY + 40);
  bar.addColorStop(0, 'rgba(57, 255, 136, 0)');
  bar.addColorStop(0.5, 'rgba(57, 255, 136, 0.11)');
  bar.addColorStop(1, 'rgba(57, 255, 136, 0)');
  ctx.fillStyle = bar;
  ctx.fillRect(0, sweepY - 40, w, 80);

  ctx.strokeStyle = 'rgba(57, 255, 136, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  const midY = h * 0.5;
  const amp = h * 0.11;
  const step = Math.max(8, Math.floor(w / 64));
  for (let x = 0; x <= w; x += step) {
    const nx = x / w;
    const y = midY + Math.sin(nx * 14 + t * 2.4) * amp * 0.6 + Math.cos(nx * 31 - t * 3.8) * amp * 0.35;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function renderOutrunGrid(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
  ctx.clearRect(0, 0, w, h);
  const horizonY = h * 0.56;
  const vanishX = w * (0.5 + (pointerNormX - 0.5) * 0.12);

  const sunR = Math.min(w, h) * 0.25;
  const sunGrad = ctx.createLinearGradient(0, horizonY - sunR * 1.4, 0, horizonY);
  sunGrad.addColorStop(0, 'rgba(255, 224, 71, 0.72)');
  sunGrad.addColorStop(0.5, 'rgba(255, 94, 58, 0.62)');
  sunGrad.addColorStop(1, 'rgba(255, 0, 170, 0.5)');
  ctx.save();
  ctx.fillStyle = sunGrad;
  ctx.beginPath();
  ctx.arc(vanishX, horizonY - sunR * 0.22, sunR, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0c0622';
  for (let s = 0; s < 5; s++) {
    const sy = horizonY - sunR * (0.14 + s * 0.14);
    ctx.fillRect(vanishX - sunR - 2, sy, sunR * 2 + 4, 2 + (5 - s) * 1.4);
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(0, 240, 255, 0.38)';
  ctx.lineWidth = 1.25;
  for (let i = -9; i <= 9; i++) {
    ctx.beginPath();
    ctx.moveTo(vanishX + i * (w * 0.03), horizonY);
    ctx.lineTo(vanishX + i * (w * 0.19), h);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(255, 0, 170, 0.42)';
  const rows = 9;
  const scrollOffset = (t * 0.55) % 1;
  for (let r = 0; r < rows; r++) {
    const depth = (r + scrollOffset) / rows;
    const y = horizonY + depth * depth * (h - horizonY);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
}

function renderWin95Static(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
  ctx.clearRect(0, 0, w, h);
  const cols = 48;
  const rows = 28;
  const cw = w / cols;
  const ch = h / rows;
  const phase = Math.floor(t * 10);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const hash = Math.sin((c + 1) * 12.9898 + (r + 1) * 78.233 + phase * 3.17) * 43758.5453;
      const frac = hash - Math.floor(hash);
      if (frac > 0.78) {
        const alpha = (frac - 0.78) * 0.7;
        ctx.fillStyle =
          frac > 0.94
            ? `rgba(229, 190, 103, ${alpha.toFixed(2)})`
            : `rgba(0, 200, 200, ${alpha.toFixed(2)})`;
        ctx.fillRect(c * cw, r * ch, cw, ch);
      }
    }
  }
}

const RENDERERS: Record<
  WorldCanvasKind,
  ((ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => void) | null
> = {
  none: null,
  'y2k-liquid': renderY2kLiquid,
  'bauhaus-kandinsky': renderBauhausKandinsky,
  'baroque-dust': renderBaroqueDust,
  'crt-raster': renderCrtRaster,
  'outrun-grid': renderOutrunGrid,
  'win95-static': renderWin95Static,
};

function getRenderer(kind: string): ((ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => void) | null {
  if (!Object.prototype.hasOwnProperty.call(RENDERERS, kind)) return null;
  return RENDERERS[kind as WorldCanvasKind];
}

function drawEntry(entry: ActiveCanvasEntry, timeSec: number): void {
  const fn = getRenderer(entry.kind);
  if (!fn || !entry.allocated) return;
  const pinnedTime = reducedMotion ? 0 : timeSec;
  fn(entry.ctx, entry.width, entry.height, pinnedTime);
}

function tick(nowMs: number): void {
  rafId = null;
  let anyVisible = false;
  const timeSec = nowMs * 0.001;

  entries.forEach((entry) => {
    if (!entry.visible || !entry.allocated) return;
    anyVisible = true;
    if (nowMs - entry.lastFrameMs >= FRAME_INTERVAL_MS) {
      entry.lastFrameMs = nowMs;
      drawEntry(entry, timeSec);
    }
  });

  if (anyVisible && !reducedMotion) {
    rafId = window.requestAnimationFrame(tick);
  }
}

function ensureRafRunning(): void {
  if (reducedMotion || rafId !== null) return;
  for (const entry of entries.values()) {
    if (entry.visible && entry.allocated) {
      rafId = window.requestAnimationFrame(tick);
      return;
    }
  }
}

function updateActiveWingUI(worldId: WorldId): void {
  const spec = WORLD_REGISTRY[worldId];
  document.documentElement.dataset.activeWorld = worldId;
  const lang = document.documentElement.lang === 'en' ? 'en' : 'tr';

  const pill = document.getElementById('header-active-wing');
  if (pill) {
    pill.textContent = `${spec.code} · ${spec.label[lang]}`;
    pill.style.backgroundColor = spec.accent;
    pill.style.color = spec.inkOnAccent;
    pill.style.borderColor = spec.accent;
  }

  const bar = document.getElementById('header-world-accent');
  if (bar) {
    bar.style.backgroundColor = spec.accent;
  }
}

function resolveMostVisibleBand(): void {
  let bestBand: HTMLElement | null = null;
  let bestPixels = 0;
  visibleBandPixels.forEach((pixels, el) => {
    if (pixels > bestPixels) {
      bestPixels = pixels;
      bestBand = el;
    }
  });
  const id = (bestBand as HTMLElement | null)?.dataset.world;
  if (isWorldId(id)) {
    updateActiveWingUI(id);
  }
}

export function syncWorldChromeAfterSwap(): void {
  if (typeof document === 'undefined') return;
  syncWorldSfxPreference();
  syncSfxButtons();
  const initialWorldAttr =
    document.body.dataset.pageWorld ||
    document.querySelector<HTMLElement>('[data-world-band]')?.dataset.world;
  if (isWorldId(initialWorldAttr)) {
    updateActiveWingUI(initialWorldAttr);
  }
}

function syncSfxButtons(): void {
  const enabled = isWorldSfxEnabled();
  document.querySelectorAll<HTMLButtonElement>('[data-toggle-sfx]').forEach((btn) => {
    btn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
    btn.dataset.sfxActive = enabled ? 'true' : 'false';
    const labelEl = btn.querySelector<HTMLElement>('[data-sfx-label]');
    if (labelEl) {
      labelEl.textContent = enabled ? 'SFX ON' : 'SFX';
    }
  });
}

function setupMotionAndPointer(signal: AbortSignal): void {
  const mq = getMotionQuery();
  reducedMotion = mq ? mq.matches : false;

  if (mq) {
    mq.addEventListener(
      'change',
      (e) => {
        reducedMotion = e.matches;
        if (reducedMotion && rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
        entries.forEach((entry) => {
          if (entry.visible && entry.allocated) drawEntry(entry, 0);
        });
        ensureRafRunning();
      },
      { signal }
    );
  }

  window.addEventListener(
    'pointermove',
    (e) => {
      if (window.innerWidth > 0 && window.innerHeight > 0) {
        pointerNormX = e.clientX / window.innerWidth;
        pointerNormY = e.clientY / window.innerHeight;
      }
    },
    { passive: true, signal }
  );
}

function setupSfxAndFoley(signal: AbortSignal): void {
  document.addEventListener(
    'click',
    (e) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      const sfxBtn = target.closest<HTMLElement>('[data-toggle-sfx]');
      if (sfxBtn) {
        e.preventDefault();
        const next = setWorldSfxEnabled(!isWorldSfxEnabled());
        syncSfxButtons();
        if (next) {
          const active = document.documentElement.dataset.activeWorld;
          playWorldFoley(isWorldId(active) ? active : 'punk-zine');
        }
        return;
      }

      if (!isWorldSfxEnabled()) return;
      const interactive = target.closest<HTMLElement>('a, button');
      if (!interactive) return;
      const worldEl = interactive.closest<HTMLElement>('[data-world]');
      const wId = worldEl?.dataset.world || document.documentElement.dataset.activeWorld;
      if (isWorldId(wId)) {
        playWorldFoley(wId);
      }
    },
    { signal }
  );
}

function setupBandObserver(): void {
  const bands = Array.from(document.querySelectorAll<HTMLElement>('[data-world-band]'));
  if (bands.length === 0 || !('IntersectionObserver' in window)) return;

  bandObserver = new IntersectionObserver(
    (observerEntries) => {
      observerEntries.forEach((oe) => {
        const el = oe.target as HTMLElement;
        if (oe.isIntersecting && oe.intersectionRect.height > 0) {
          visibleBandPixels.set(el, oe.intersectionRect.height);
        } else {
          visibleBandPixels.delete(el);
        }
      });
      resolveMostVisibleBand();
    },
    { threshold: [0, 0.01, 0.05, 0.15, 0.35, 0.6] }
  );
  bands.forEach((band) => bandObserver?.observe(band));
}

function setupCanvasObserver(): void {
  const canvases = Array.from(document.querySelectorAll<HTMLCanvasElement>('canvas[data-world-canvas]'));
  if (canvases.length === 0) return;

  if ('ResizeObserver' in window) {
    resizeObserver = new ResizeObserver((roEntries) => {
      roEntries.forEach((ro) => {
        const entry = entries.get(ro.target as HTMLCanvasElement);
        if (!entry || !entry.allocated) return;
        applyCanvasSize(entry, ro.contentRect.width, ro.contentRect.height);
        drawEntry(entry, performance.now() * 0.001);
      });
    });
  }

  canvasObserver =
    'IntersectionObserver' in window
      ? new IntersectionObserver(
          (ioEntries) => {
            ioEntries.forEach((io) => {
              const entry = entries.get(io.target as HTMLCanvasElement);
              if (!entry) return;
              entry.visible = io.isIntersecting;
              if (io.isIntersecting) {
                if (!entry.allocated) measureAndResize(entry);
                drawEntry(entry, performance.now() * 0.001);
              }
            });
            ensureRafRunning();
          },
          { threshold: 0.01, rootMargin: '80px 0px' }
        )
      : null;

  canvases.forEach((canvas) => {
    const kind = canvas.dataset.worldCanvas || 'none';
    if (!getRenderer(kind)) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      warnOnce(`world-canvas-ctx-${kind}`, `Could not acquire 2D context for ${kind}`);
      return;
    }
    const entry: ActiveCanvasEntry = {
      canvas,
      ctx,
      kind: kind as WorldCanvasKind,
      width: 0,
      height: 0,
      visible: !canvasObserver,
      allocated: false,
      lastFrameMs: 0,
    };
    entries.set(canvas, entry);
    resizeObserver?.observe(canvas);
    if (canvasObserver) {
      canvasObserver.observe(canvas);
    } else {
      measureAndResize(entry);
      drawEntry(entry, 0);
    }
  });

  ensureRafRunning();
}

export function teardownWorldEngine(): void {
  if (rafId !== null) {
    window.cancelAnimationFrame(rafId);
    rafId = null;
  }
  canvasObserver?.disconnect();
  canvasObserver = null;
  bandObserver?.disconnect();
  bandObserver = null;
  resizeObserver?.disconnect();
  resizeObserver = null;
  engineAbort?.abort();
  engineAbort = null;
  entries.clear();
  visibleBandPixels.clear();
  closeWorldAudio();
}

export function initWorldEngine(): void {
  teardownWorldEngine();
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  engineAbort = new AbortController();
  const { signal } = engineAbort;

  syncWorldChromeAfterSwap();
  setupMotionAndPointer(signal);
  setupSfxAndFoley(signal);
  setupBandObserver();
  setupCanvasObserver();
}
