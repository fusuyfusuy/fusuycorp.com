/**
 * Greenroom Physics Lab — Particle Physics & 5-Regime Grand Physics Laboratory.
 * Ground-up pure TypedArray Struct-of-Arrays (SoA) implementation:
 * - Standard Mode: 3,000+ Newton-Euler kinetic particles, gravity wells, repulsors, vortices
 * - Plus Mode (10,000 particles):
 *   1. Supernova Velocity Heatmap (shock shell + thermal blackbody velocity LUT)
 *   2. Relativistic Kerr Polar Jets (frame-dragging accretion disk + polar light-speed beams)
 *   3. Pilot-Wave Quantum Hydrodynamics (2D damped wave PDE + Bessel corral / double-slit walkers)
 *   4. Tokamak Magnetic Pinch Fusion (Lorentz v x B toroidal confinement + ignition sparks)
 *   5. 3-Body Galaxy Merger (symplectic 3-core gravitational dance + tidal stellar bridges)
 * - Zero per-frame heap allocations: 32-bucket linked-list color batching + pre-allocated PDE buffers.
 */

import { clampFinite } from '../engine/diagnostics.ts';
import type {
  AuxCanvasHandle,
  ControlSpec,
  PointerInput,
  SandboxHostApi,
  SandboxPlugin,
} from '../engine/types.ts';

type PointerTool = 'attract' | 'repel' | 'vortex' | 'pinWell';
type ParticleRegime = 'standard' | 'supernova' | 'kerr' | 'pilotwave' | 'tokamak' | 'galaxy';
type PlusParticleRegime = Exclude<ParticleRegime, 'standard'>;

interface PinnedWell {
  x: number;
  y: number;
  strength: number; // positive = attract, negative = repel
}

interface GalaxyCore {
  x: number;
  y: number;
  vx: number;
  vy: number;
  mass: number;
  color: string;
}

const MAX_PARTICLES = 10000;
const STD_MAX_PARTICLES = 4000;
const MAX_WELLS = 10;
const COLOR_BUCKETS = 32;

// Pilot-wave 2D PDE grid dimensions
const WAVE_W = 96;
const WAVE_H = 64;
const WAVE_CELLS = WAVE_W * WAVE_H;

/** Build a 32-stop brutalist thermal velocity palette (indigo -> cyan -> lime -> yellow -> hot pink -> white). */
function buildPalette(stops: readonly [number, number, number][]): readonly string[] {
  const out: string[] = [];
  const segs = stops.length - 1;
  for (let i = 0; i < COLOR_BUCKETS; i++) {
    const t = i / (COLOR_BUCKETS - 1);
    const scaled = t * segs;
    const idx = Math.min(segs - 1, Math.floor(scaled));
    const f = scaled - idx;
    const a = stops[idx];
    const b = stops[idx + 1];
    const r = Math.round(a[0] + (b[0] - a[0]) * f);
    const g = Math.round(a[1] + (b[1] - a[1]) * f);
    const bl = Math.round(a[2] + (b[2] - a[2]) * f);
    out.push(`rgb(${r},${g},${bl})`);
  }
  return out;
}

const PALETTE_THERMAL = buildPalette([
  [24, 34, 96],
  [0, 175, 255],
  [0, 240, 255],
  [163, 230, 53],
  [255, 230, 0],
  [255, 42, 133],
  [255, 248, 235],
]);

const PALETTE_KERR = buildPalette([
  [35, 16, 72],
  [124, 58, 237],
  [255, 42, 133],
  [255, 160, 20],
  [255, 230, 0],
  [0, 240, 255],
  [240, 252, 255],
]);

const PALETTE_TOKAMAK = buildPalette([
  [22, 48, 92],
  [0, 190, 255],
  [130, 80, 255],
  [255, 42, 133],
  [255, 210, 40],
  [255, 255, 255],
]);

const PALETTE_QUANTUM = buildPalette([
  [12, 52, 92],
  [0, 180, 216],
  [0, 240, 255],
  [163, 230, 53],
  [255, 230, 0],
]);

const PALETTE_GALAXY = buildPalette([
  [45, 70, 175],
  [0, 210, 255],
  [255, 230, 120],
  [255, 92, 160],
  [255, 250, 240],
]);

const PARTICLE_CONTROLS: readonly ControlSpec[] = [
  {
    kind: 'readout',
    id: 'telemetry',
    columns: 3,
    items: [
      { id: 'count', label: { tr: 'PARÇACIK', en: 'PARTICLES' }, value: '3000', tone: 'yellow' },
      { id: 'energy', label: { tr: 'ORT HIZ', en: 'AVG SPEED' }, value: '0.0', tone: 'cyan' },
      { id: 'regimeBadge', label: { tr: 'REJİM', en: 'REGIME' }, value: 'STD', tone: 'lime' },
    ],
  },
  {
    kind: 'preset',
    id: 'preset',
    label: { tr: 'ALAN PRESETLERİ', en: 'FIELD PRESETS' },
    activeId: 'nebula',
    columns: 2,
    options: [
      { id: 'nebula', label: { tr: 'ÇEKİM BULUTSU', en: 'GRAVITY NEBULA' } },
      { id: 'vortex', label: { tr: 'GİRDAP SİKLONU', en: 'VORTEX CYCLONE' } },
      { id: 'binary', label: { tr: 'İKİLİ KUYU', en: 'BINARY WELLS' } },
      { id: 'explode', label: { tr: 'RADYAL NOVA', en: 'RADIAL NOVA' } },
    ],
  },
  {
    kind: 'select',
    id: 'tool',
    label: { tr: 'İMLEÇ KUVVETİ', en: 'POINTER FORCE' },
    value: 'attract',
    options: [
      { value: 'attract', label: { tr: '🕳️ Çekim Kuyusu', en: '🕳️ Gravity Well' } },
      { value: 'repel', label: { tr: '💥 İtici Şok', en: '💥 Repulsor' } },
      { value: 'vortex', label: { tr: '🌀 Girdap Alanı', en: '🌀 Vortex Swirl' } },
      { value: 'pinWell', label: { tr: '📌 Sabit Kuyu Ekle', en: '📌 Pin Gravity Well' } },
    ],
  },
  {
    kind: 'select',
    id: 'regime',
    label: { tr: '⚡ PLUS FİZİK REJİMİ', en: '⚡ PLUS PHYSICS REGIME' },
    value: 'supernova',
    plusOnly: true,
    options: [
      { value: 'supernova', label: { tr: 'Süpernova Termal Haritası', en: 'Supernova Velocity Heatmap' } },
      { value: 'kerr', label: { tr: 'Relativistik Kerr Kutup Jetleri', en: 'Relativistic Kerr Polar Jets' } },
      { value: 'pilotwave', label: { tr: 'Pilot Dalga Kuantum Hidrodinamiği', en: 'Pilot-Wave Quantum Hydrodynamics' } },
      { value: 'tokamak', label: { tr: 'Tokamak Manyetik Plazma Füzyonu', en: 'Tokamak Magnetic Pinch Fusion' } },
      { value: 'galaxy', label: { tr: '3-Cisimli Galaksi Çarpışması', en: '3-Body Galaxy Merger' } },
    ],
  },
  {
    kind: 'slider',
    id: 'particleCount',
    label: { tr: 'PARÇACIK SAYISI', en: 'PARTICLE COUNT' },
    min: 500,
    max: MAX_PARTICLES,
    step: 250,
    value: 3000,
  },
  {
    kind: 'slider',
    id: 'gravity',
    label: { tr: 'KUVVET ŞİDDETİ', en: 'FORCE STRENGTH' },
    min: 0.2,
    max: 3.0,
    step: 0.1,
    value: 1.2,
    precision: 1,
  },
  {
    kind: 'slider',
    id: 'drag',
    label: { tr: 'SÜRTÜNME (DRAG)', en: 'DAMPING' },
    min: 0.94,
    max: 0.999,
    step: 0.002,
    value: 0.99,
    precision: 3,
  },
  {
    kind: 'slider',
    id: 'trailFade',
    label: { tr: 'İZ KALICILIĞI', en: 'TRAIL PERSISTENCE' },
    min: 0.06,
    max: 0.45,
    step: 0.02,
    value: 0.16,
    precision: 2,
  },
  {
    kind: 'toggle',
    id: 'showOverlays',
    label: { tr: 'ALAN VEKTÖRLERİ', en: 'FIELD OVERLAYS' },
    value: true,
  },
  {
    kind: 'button',
    id: 'shockwave',
    label: { tr: '💥 ŞOK DALGASI PATLAT', en: '💥 TRIGGER SHOCKWAVE' },
    variant: 'accent',
  },
  {
    kind: 'button',
    id: 'clearWells',
    label: { tr: '🧹 KUYULARI TEMİZLE', en: '🧹 CLEAR WELLS' },
    variant: 'default',
  },
];

function isPointerTool(v: string): v is PointerTool {
  return v === 'attract' || v === 'repel' || v === 'vortex' || v === 'pinWell';
}

function isPlusRegime(v: string): v is PlusParticleRegime {
  return (
    v === 'supernova' ||
    v === 'kerr' ||
    v === 'pilotwave' ||
    v === 'tokamak' ||
    v === 'galaxy'
  );
}

const particlePhysicsPlugin: SandboxPlugin = {
  slug: 'particle-physics',
  backend: 'canvas2d',
  hudTitle: { tr: 'PARÇACIK FİZİĞİ HUD', en: 'PARTICLE PHYSICS HUD' },
  tip: {
    tr: '💡 İPUCU: Tuvalde sürükleyerek çekim/girdap uygulayın; tekerlek etki yarıçapını ayarlar, E şok dalgası patlatır.',
    en: '💡 TIP: Drag on canvas to apply forces; wheel adjusts influence radius, E fires a radial shockwave.',
  },
  accentColor: '#ffe600',
  controls: PARTICLE_CONTROLS,
  cursor: 'crosshair',
  maxDpr: 2,
  maxDt: 0.05,
  showTransport: true,
  showAudioToggle: false,

  create(host: SandboxHostApi) {
    // Struct-of-Arrays particle buffers (zero GC churn)
    const x = new Float32Array(MAX_PARTICLES);
    const y = new Float32Array(MAX_PARTICLES);
    const vx = new Float32Array(MAX_PARTICLES);
    const vy = new Float32Array(MAX_PARTICLES);
    const tag = new Uint8Array(MAX_PARTICLES); // galaxy index / jet flag / fusion spark timer

    // Zero-allocation color-bucket linked lists for fast batched fillRect rendering
    const bucketHead = new Int32Array(COLOR_BUCKETS);
    const bucketNext = new Int32Array(MAX_PARTICLES);

    // 2D Pilot-Wave PDE buffers
    let waveCurr = new Float32Array(WAVE_CELLS);
    let wavePrev = new Float32Array(WAVE_CELLS);
    let waveNext = new Float32Array(WAVE_CELLS);
    let waveAux: AuxCanvasHandle | null = null;
    let waveImageData: ImageData | null = null;
    let wavePixels32: Uint32Array | null = null;

    const wells: PinnedWell[] = [];
    const cores: GalaxyCore[] = [
      { x: 0, y: 0, vx: 0, vy: 0, mass: 12000, color: '#00f0ff' },
      { x: 0, y: 0, vx: 0, vy: 0, mass: 10500, color: '#ffe600' },
      { x: 0, y: 0, vx: 0, vy: 0, mass: 9000, color: '#ff2a85' },
    ];

    let width = Math.max(320, host.getSize().width || 800);
    let height = Math.max(240, host.getSize().height || 600);
    let particleCount = host.isPlus() ? 10000 : 3000;
    let forceStrength = 1.2;
    let drag = 0.99;
    let trailFade = 0.16;
    let showOverlays = true;
    let tool: PointerTool = 'attract';
    let plusRegime: PlusParticleRegime = 'supernova';
    let activeRegime: ParticleRegime = host.isPlus() ? plusRegime : 'standard';
    let pointerRadius = 210;

    let pointerSnapshot: PointerInput = { ...host.getPointer() };
    let lastReadoutTime = 0;
    let avgSpeed = 0;
    let shockPulse = 0;
    let fusionSparks = 0;

    function regimeTag(r: ParticleRegime): string {
      switch (r) {
        case 'supernova':
          return 'NOVA';
        case 'kerr':
          return 'KERR';
        case 'pilotwave':
          return 'WAVE';
        case 'tokamak':
          return 'FUSE';
        case 'galaxy':
          return 'GALX';
        default:
          return 'STD';
      }
    }

    function ensureWaveSurface(): void {
      if (waveAux) return;
      waveAux = host.createAuxCanvas(WAVE_W, WAVE_H);
      if (waveAux && typeof waveAux.ctx.createImageData === 'function') {
        waveImageData = waveAux.ctx.createImageData(WAVE_W, WAVE_H);
        wavePixels32 = new Uint32Array(waveImageData.data.buffer);
      }
    }

    function seedParticles(mode: ParticleRegime, presetHint = 'nebula'): void {
      const w = Math.max(200, width);
      const h = Math.max(200, height);
      const cx = w * 0.5;
      const cy = h * 0.5;
      const minDim = Math.min(w, h);

      waveCurr.fill(0);
      wavePrev.fill(0);
      waveNext.fill(0);
      shockPulse = 0;
      fusionSparks = 0;

      if (mode === 'galaxy') {
        const spread = minDim * 0.24;
        cores[0].x = cx - spread * 0.9;
        cores[0].y = cy - spread * 0.45;
        cores[0].vx = 36;
        cores[0].vy = 22;
        cores[0].mass = 13500;

        cores[1].x = cx + spread * 0.95;
        cores[1].y = cy - spread * 0.15;
        cores[1].vx = -28;
        cores[1].vy = 34;
        cores[1].mass = 11500;

        cores[2].x = cx - spread * 0.05;
        cores[2].y = cy + spread * 0.85;
        cores[2].vx = -10;
        cores[2].vy = -52;
        cores[2].mass = 9800;

        for (let i = 0; i < MAX_PARTICLES; i++) {
          const gIdx = i % 3;
          const core = cores[gIdx];
          const r = 12 + Math.pow(Math.random(), 0.72) * (minDim * 0.19);
          const ang = Math.random() * Math.PI * 2;
          const spin = gIdx === 1 ? -1 : 1;
          const orbitalSpeed = Math.sqrt((core.mass * 24) / (r + 18));
          x[i] = core.x + Math.cos(ang) * r;
          y[i] = core.y + Math.sin(ang) * r;
          vx[i] = core.vx - Math.sin(ang) * orbitalSpeed * spin;
          vy[i] = core.vy + Math.cos(ang) * orbitalSpeed * spin;
          tag[i] = gIdx;
        }
      } else if (mode === 'kerr') {
        for (let i = 0; i < MAX_PARTICLES; i++) {
          const r = minDim * (0.07 + Math.pow(Math.random(), 0.8) * 0.38);
          const ang = Math.random() * Math.PI * 2;
          const vOrb = Math.sqrt(360000 / (r + 16));
          x[i] = cx + Math.cos(ang) * r;
          y[i] = cy + Math.sin(ang) * r * 0.78;
          vx[i] = -Math.sin(ang) * vOrb;
          vy[i] = Math.cos(ang) * vOrb * 0.78;
          tag[i] = 0;
        }
      } else if (mode === 'tokamak') {
        const majorR = minDim * 0.28;
        const minorR = minDim * 0.095;
        for (let i = 0; i < MAX_PARTICLES; i++) {
          const theta = Math.random() * Math.PI * 2;
          const radialOff = (Math.random() - 0.5) * 2 * minorR;
          const r = majorR + radialOff;
          x[i] = cx + Math.cos(theta) * r;
          y[i] = cy + Math.sin(theta) * r;
          const vBase = 170 + Math.random() * 140;
          vx[i] = -Math.sin(theta) * vBase + (Math.random() - 0.5) * 35;
          vy[i] = Math.cos(theta) * vBase + (Math.random() - 0.5) * 35;
          tag[i] = 0;
        }
      } else if (mode === 'pilotwave') {
        // Seed walkers on the left of a double-slit / Bessel corral
        for (let i = 0; i < MAX_PARTICLES; i++) {
          const r = Math.sqrt(Math.random()) * minDim * 0.36;
          const ang = Math.random() * Math.PI * 2;
          x[i] = cx + Math.cos(ang) * r;
          y[i] = cy + Math.sin(ang) * r;
          const spd = 25 + Math.random() * 55;
          const dir = Math.random() * Math.PI * 2;
          vx[i] = Math.cos(dir) * spd;
          vy[i] = Math.sin(dir) * spd;
          tag[i] = i < 42 ? 1 : 0; // 42 active wave-exciting bouncing droplets + tracer dust
        }
        // Kick an initial Bessel standing wave at center
        const mid = (WAVE_H >> 1) * WAVE_W + (WAVE_W >> 1);
        waveCurr[mid] = 1.8;
        waveCurr[mid - 1] = 1.2;
        waveCurr[mid + 1] = 1.2;
      } else if (mode === 'supernova' || presetHint === 'explode') {
        shockPulse = 1;
        for (let i = 0; i < MAX_PARTICLES; i++) {
          const ang = Math.random() * Math.PI * 2;
          const r = 4 + Math.random() * minDim * 0.07;
          const ejecta = 95 + Math.pow(Math.random(), 0.55) * 380;
          x[i] = cx + Math.cos(ang) * r;
          y[i] = cy + Math.sin(ang) * r;
          vx[i] = Math.cos(ang) * ejecta;
          vy[i] = Math.sin(ang) * ejecta;
          tag[i] = ejecta > 310 ? 2 : 0;
        }
      } else {
        // Standard Nebula / Vortex / Binary
        for (let i = 0; i < MAX_PARTICLES; i++) {
          const ang = Math.random() * Math.PI * 2;
          const r = Math.sqrt(Math.random()) * minDim * 0.42;
          x[i] = cx + Math.cos(ang) * r;
          y[i] = cy + Math.sin(ang) * r;
          const swirl = presetHint === 'vortex' ? 130 : 48;
          vx[i] = -Math.sin(ang) * swirl + (Math.random() - 0.5) * 35;
          vy[i] = Math.cos(ang) * swirl + (Math.random() - 0.5) * 35;
          tag[i] = 0;
        }
      }

      host.setReadout('count', String(particleCount), 'yellow');
      host.setReadout('regimeBadge', regimeTag(activeRegime), host.isPlus() ? 'pink' : 'lime');
    }

    function triggerShockwave(ox: number, oy: number): void {
      const n = Math.min(particleCount, MAX_PARTICLES);
      shockPulse = 1;
      for (let i = 0; i < n; i++) {
        const dx = x[i] - ox;
        const dy = y[i] - oy;
        const d2 = dx * dx + dy * dy + 64;
        const dist = Math.sqrt(d2);
        const impulse = (52000 / (dist + 42)) * forceStrength;
        vx[i] += (dx / dist) * impulse;
        vy[i] += (dy / dist) * impulse;
      }
      if (activeRegime === 'pilotwave') {
        const gx = Math.min(WAVE_W - 2, Math.max(1, Math.floor((ox / width) * WAVE_W)));
        const gy = Math.min(WAVE_H - 2, Math.max(1, Math.floor((oy / height) * WAVE_H)));
        waveCurr[gy * WAVE_W + gx] += 3.5;
      }
    }

    function applyPreset(presetId: string): void {
      wells.length = 0;
      const cx = width * 0.5;
      const cy = height * 0.5;
      const span = Math.min(width, height) * 0.24;

      if (presetId === 'nebula') {
        tool = 'attract';
        forceStrength = 1.2;
        drag = 0.99;
        wells.push({ x: cx, y: cy, strength: 1 });
        seedParticles(activeRegime, 'nebula');
      } else if (presetId === 'vortex') {
        tool = 'vortex';
        forceStrength = 1.5;
        drag = 0.994;
        wells.push({ x: cx, y: cy, strength: 0.7 });
        seedParticles(activeRegime, 'vortex');
      } else if (presetId === 'binary') {
        tool = 'attract';
        forceStrength = 1.4;
        drag = 0.992;
        wells.push({ x: cx - span, y: cy, strength: 1.1 });
        wells.push({ x: cx + span, y: cy, strength: 1.1 });
        seedParticles(activeRegime, 'nebula');
      } else if (presetId === 'explode') {
        tool = 'repel';
        forceStrength = 1.7;
        drag = 0.986;
        seedParticles(activeRegime, 'explode');
      }

      host.setParam('tool', tool);
      host.setParam('gravity', forceStrength);
      host.setParam('drag', drag);
    }

    function stepPilotWave(dt: number, n: number): void {
      const c2 = 0.22; // stable CFL wave speed squared (<= 0.25)
      const damp = 0.992;
      const slitX = WAVE_W >> 1;
      const slitGap1 = Math.floor(WAVE_H * 0.36);
      const slitGap2 = Math.floor(WAVE_H * 0.64);
      const slitHalf = 3;

      // Exciting bouncing droplets drip into the wave field
      const invW = WAVE_W / width;
      const invH = WAVE_H / height;
      const exciters = Math.min(n, 48);
      for (let i = 0; i < exciters; i++) {
        const gx = Math.min(WAVE_W - 2, Math.max(1, Math.floor(x[i] * invW)));
        const gy = Math.min(WAVE_H - 2, Math.max(1, Math.floor(y[i] * invH)));
        waveCurr[gy * WAVE_W + gx] += 0.28;
      }

      // Pointer excites standing waves
      if (pointerSnapshot.inside && pointerSnapshot.down) {
        const gx = Math.min(WAVE_W - 2, Math.max(1, Math.floor(pointerSnapshot.x * invW)));
        const gy = Math.min(WAVE_H - 2, Math.max(1, Math.floor(pointerSnapshot.y * invH)));
        waveCurr[gy * WAVE_W + gx] += tool === 'repel' ? -2.2 : 2.2;
      }

      // 2D Wave PDE step with circular Bessel corral + subtle central double-slit baffle
      const cxG = WAVE_W * 0.5;
      const cyG = WAVE_H * 0.5;
      const corralR2 = (Math.min(WAVE_W, WAVE_H) * 0.46) ** 2;

      for (let gy = 1; gy < WAVE_H - 1; gy++) {
        const row = gy * WAVE_W;
        const dy = gy - cyG;
        for (let gx = 1; gx < WAVE_W - 1; gx++) {
          const idx = row + gx;
          const dx = gx - cxG;
          // Reflective corral wall
          if (dx * dx + dy * dy > corralR2) {
            waveNext[idx] = 0;
            continue;
          }
          // Double-slit central barrier
          if (
            gx === slitX &&
            Math.abs(gy - slitGap1) > slitHalf &&
            Math.abs(gy - slitGap2) > slitHalf
          ) {
            waveNext[idx] = 0;
            continue;
          }
          const lap =
            waveCurr[idx - 1] +
            waveCurr[idx + 1] +
            waveCurr[idx - WAVE_W] +
            waveCurr[idx + WAVE_W] -
            4 * waveCurr[idx];
          const val = (2 * waveCurr[idx] - wavePrev[idx] + c2 * lap) * damp;
          waveNext[idx] = val > 4 ? 4 : val < -4 ? -4 : val;
        }
      }

      // Swap PDE buffers without allocation
      const tmp = wavePrev;
      wavePrev = waveCurr;
      waveCurr = waveNext;
      waveNext = tmp;

      // Advect particles along pilot-wave gradient
      const gradScale = 340 * forceStrength;
      const dragFrame = Math.pow(drag, dt * 60);
      let speedSum = 0;
      const corralPxR = Math.min(width, height) * 0.45;
      const midX = width * 0.5;
      const midY = height * 0.5;

      for (let i = 0; i < n; i++) {
        const gx = Math.min(WAVE_W - 2, Math.max(1, Math.floor(x[i] * invW)));
        const gy = Math.min(WAVE_H - 2, Math.max(1, Math.floor(y[i] * invH)));
        const idx = gy * WAVE_W + gx;
        const dhdx = waveCurr[idx + 1] - waveCurr[idx - 1];
        const dhdy = waveCurr[idx + WAVE_W] - waveCurr[idx - WAVE_W];

        let nvx = (vx[i] - dhdx * gradScale * dt) * dragFrame;
        let nvy = (vy[i] - dhdy * gradScale * dt) * dragFrame;

        // Clamp max speed
        const spd = Math.hypot(nvx, nvy);
        if (spd > 420) {
          const s = 420 / spd;
          nvx *= s;
          nvy *= s;
        }

        let nx = x[i] + nvx * dt;
        let ny = y[i] + nvy * dt;

        // Corral circular containment
        const rx = nx - midX;
        const ry = ny - midY;
        const rDist = Math.hypot(rx, ry);
        if (rDist > corralPxR && rDist > 0.001) {
          const invR = 1 / rDist;
          nx = midX + rx * invR * corralPxR;
          ny = midY + ry * invR * corralPxR;
          const dot = nvx * rx * invR + nvy * ry * invR;
          if (dot > 0) {
            nvx -= 1.8 * dot * rx * invR;
            nvy -= 1.8 * dot * ry * invR;
          }
        }

        x[i] = nx;
        y[i] = ny;
        vx[i] = nvx;
        vy[i] = nvy;
        speedSum += spd;
      }

      avgSpeed = n > 0 ? speedSum / n : 0;
    }

    function stepGalaxyCores(dt: number): void {
      const sub = 4;
      const hDt = dt / sub;
      const soft2 = 900;
      const gConst = 26 * forceStrength;
      const cx = width * 0.5;
      const cy = height * 0.5;

      for (let s = 0; s < sub; s++) {
        for (let a = 0; a < 3; a++) {
          let ax = (cx - cores[a].x) * 0.08;
          let ay = (cy - cores[a].y) * 0.08;
          for (let b = 0; b < 3; b++) {
            if (a === b) continue;
            const dx = cores[b].x - cores[a].x;
            const dy = cores[b].y - cores[a].y;
            const d2 = dx * dx + dy * dy + soft2;
            const invD = 1 / Math.sqrt(d2);
            const f = (gConst * cores[b].mass) / d2;
            ax += dx * invD * f;
            ay += dy * invD * f;
          }
          cores[a].vx += ax * hDt;
          cores[a].vy += ay * hDt;
        }
        for (let a = 0; a < 3; a++) {
          const minX = 40;
          const maxX = Math.max(minX, width - 40);
          const minY = 40;
          const maxY = Math.max(minY, height - 40);
          let nx = cores[a].x + cores[a].vx * hDt;
          let ny = cores[a].y + cores[a].vy * hDt;
          if (nx < minX) {
            nx = minX;
            cores[a].vx = Math.abs(cores[a].vx) * 0.85;
          } else if (nx > maxX) {
            nx = maxX;
            cores[a].vx = -Math.abs(cores[a].vx) * 0.85;
          }
          if (ny < minY) {
            ny = minY;
            cores[a].vy = Math.abs(cores[a].vy) * 0.85;
          } else if (ny > maxY) {
            ny = maxY;
            cores[a].vy = -Math.abs(cores[a].vy) * 0.85;
          }
          cores[a].x = Number.isFinite(nx) ? nx : cx;
          cores[a].y = Number.isFinite(ny) ? ny : cy;
        }
      }
    }

    // Initial seed
    wells.push({ x: width * 0.5, y: height * 0.5, strength: 1 });
    seedParticles(activeRegime, 'nebula');

    return {
      resize(next) {
        if (next.width > 0 && next.height > 0) {
          const prevW = width;
          const prevH = height;
          width = next.width;
          height = next.height;
          if (prevW > 0 && prevH > 0) {
            const sx = width / prevW;
            const sy = height / prevH;
            for (let i = 0; i < MAX_PARTICLES; i++) {
              x[i] *= sx;
              y[i] *= sy;
            }
            for (let wIdx = 0; wIdx < wells.length; wIdx++) {
              wells[wIdx].x *= sx;
              wells[wIdx].y *= sy;
            }
            for (let c = 0; c < 3; c++) {
              cores[c].x *= sx;
              cores[c].y *= sy;
            }
          }
        }
      },

      onControl(id, value) {
        switch (id) {
          case 'particleCount': {
            const cap = host.isPlus() ? MAX_PARTICLES : STD_MAX_PARTICLES;
            const clamped = Math.round(clampFinite(value, 500, cap, host.isPlus() ? 10000 : 3000));
            particleCount = clamped;
            if (Number(value) !== clamped) {
              host.setParam('particleCount', clamped);
            }
            host.setReadout('count', String(particleCount), 'yellow');
            break;
          }
          case 'gravity':
            forceStrength = clampFinite(value, 0.2, 3.0, 1.2);
            break;
          case 'drag':
            drag = clampFinite(value, 0.94, 0.999, 0.99);
            break;
          case 'trailFade':
            trailFade = clampFinite(value, 0.06, 0.45, 0.16);
            break;
          case 'showOverlays':
            showOverlays = Boolean(value);
            break;
          case 'tool': {
            const raw = String(value);
            if (isPointerTool(raw)) tool = raw;
            break;
          }
          case 'regime': {
            const raw = String(value);
            if (isPlusRegime(raw)) {
              plusRegime = raw;
              if (host.isPlus()) {
                activeRegime = plusRegime;
                seedParticles(activeRegime);
              }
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
        if (id === 'shockwave') {
          const ox = pointerSnapshot.inside ? pointerSnapshot.x : width * 0.5;
          const oy = pointerSnapshot.inside ? pointerSnapshot.y : height * 0.5;
          triggerShockwave(ox, oy);
        } else if (id === 'clearWells') {
          wells.length = 0;
        }
      },

      onReset() {
        wells.length = 0;
        if (activeRegime === 'standard') {
          wells.push({ x: width * 0.5, y: height * 0.5, strength: 1 });
        }
        seedParticles(activeRegime);
      },

      onPlusChange(active) {
        activeRegime = active ? plusRegime : 'standard';
        particleCount = active ? 10000 : Math.min(particleCount, 3000);
        host.setParam('particleCount', particleCount);
        host.setStatus(active ? 'PLUS 10K' : 'LIVE', active ? 'pink' : 'cyan');
        wells.length = 0;
        if (!active) {
          wells.push({ x: width * 0.5, y: height * 0.5, strength: 1 });
        }
        seedParticles(activeRegime);
      },

      onPointerDown(p) {
        pointerSnapshot = p;
        if (tool === 'pinWell') {
          if (wells.length >= MAX_WELLS) wells.shift();
          wells.push({ x: p.x, y: p.y, strength: p.shiftKey ? -1.2 : 1.2 });
        } else if (tool === 'repel') {
          triggerShockwave(p.x, p.y);
        }
      },

      onPointerMove(p) {
        pointerSnapshot = p;
      },

      onPointerUp(p) {
        pointerSnapshot = p;
      },

      onPointerLeave(p) {
        pointerSnapshot = p;
      },

      onWheel(w) {
        const delta = Math.sign(w.deltaY) * -18;
        pointerRadius = clampFinite(pointerRadius + delta, 80, 420, 210);
      },

      onKeyDown(k) {
        if (k.code === 'Space') {
          k.preventDefault();
          host.setPaused(!host.isPaused());
        } else if (k.key === 'r' || k.key === 'R') {
          seedParticles(activeRegime);
        } else if (k.key === 'e' || k.key === 'E') {
          triggerShockwave(width * 0.5, height * 0.5);
        } else if (k.key === 'c' || k.key === 'C') {
          wells.length = 0;
        }
      },

      update(dt, elapsed) {
        if (width <= 0 || height <= 0) return;
        const cap = host.isPlus() ? MAX_PARTICLES : STD_MAX_PARTICLES;
        const n = Math.min(particleCount, cap);
        if (n <= 0) return;

        shockPulse = Math.max(0, shockPulse - dt * 1.4);

        if (activeRegime === 'pilotwave') {
          stepPilotWave(dt, n);
        } else {
          if (activeRegime === 'galaxy') {
            stepGalaxyCores(dt);
          }

          const cx = width * 0.5;
          const cy = height * 0.5;
          const minDim = Math.min(width, height);
          const dragFrame = Math.pow(drag, dt * 60);
          const pActive = pointerSnapshot.inside && pointerSnapshot.down && tool !== 'pinWell';
          const px = pointerSnapshot.x;
          const py = pointerSnapshot.y;
          const pRad2 = pointerRadius * pointerRadius;
          const gScale = 260000 * forceStrength;
          const wellCount = wells.length;

          // Regime constants
          const kerrHorizon = minDim * 0.045;
          const kerrHorizon2 = kerrHorizon * kerrHorizon;
          const kerrSpin = 1.45 * forceStrength;
          const majorR = minDim * 0.28;
          const pinchK = 14.5 * forceStrength;
          const lorentzB = 4.2 * forceStrength;

          let speedSum = 0;
          fusionSparks = 0;

          for (let i = 0; i < n; i++) {
            let xi = x[i];
            let yi = y[i];
            let vxi = vx[i];
            let vyi = vy[i];
            let ax = 0;
            let ay = 0;

            if (activeRegime === 'supernova') {
              // Central gravity pullback + pulsating reverse shockwave
              const dx = cx - xi;
              const dy = cy - yi;
              const d2 = dx * dx + dy * dy + 900;
              const dist = Math.sqrt(d2);
              const shockR = minDim * (0.24 + 0.14 * Math.sin(elapsed * 0.85));
              const shellDelta = dist - shockR;
              const pull = (gScale * 0.55) / d2;
              ax += (dx / dist) * pull;
              ay += (dy / dist) * pull;
              // Reverse-shock radial compression band
              if (Math.abs(shellDelta) < 28) {
                const wave = Math.sin(elapsed * 3.1) * 420 * forceStrength;
                ax -= (dx / dist) * wave;
                ay -= (dy / dist) * wave;
              }
            } else if (activeRegime === 'kerr') {
              const dx = cx - xi;
              const dy = cy - yi;
              const d2 = dx * dx + dy * dy + 160;
              const dist = Math.sqrt(d2);
              const invD = 1 / dist;

              if (tag[i] === 1) {
                // Relativistic polar jet particle streaming along vertical spin axis
                const jetDir = yi < cy ? -1 : 1;
                ay += jetDir * 1400 * forceStrength;
                ax += (cx - xi) * 6.5; // magnetic jet collimation
                if (yi < -10 || yi > height + 10) {
                  // Recycle into outer accretion disk
                  const ang = Math.random() * Math.PI * 2;
                  const r = minDim * (0.22 + Math.random() * 0.24);
                  xi = cx + Math.cos(ang) * r;
                  yi = cy + Math.sin(ang) * r * 0.72;
                  const vOrb = Math.sqrt(320000 / (r + 16));
                  vxi = -Math.sin(ang) * vOrb;
                  vyi = Math.cos(ang) * vOrb * 0.72;
                  tag[i] = 0;
                }
              } else {
                // Kerr gravity + Lense-Thirring frame-dragging swirl
                const grav = (gScale * 1.45) / d2;
                const dragSwirl = (gScale * 0.42 * kerrSpin) / (d2 + 800);
                ax += dx * invD * grav - dy * invD * dragSwirl;
                ay += dy * invD * grav + dx * invD * dragSwirl;

                // Ergosphere crossing triggers relativistic polar jet ejection
                if (d2 < kerrHorizon2 * 1.9) {
                  const jetSign = (i & 1) === 0 ? -1 : 1;
                  xi = cx + (Math.random() - 0.5) * 10;
                  yi = cy + jetSign * (kerrHorizon + 4);
                  vxi = (Math.random() - 0.5) * 55;
                  vyi = jetSign * (580 + Math.random() * 260);
                  tag[i] = 1;
                }
              }
            } else if (activeRegime === 'tokamak') {
              const dx = xi - cx;
              const dy = yi - cy;
              const r = Math.hypot(dx, dy) + 0.001;
              const invR = 1 / r;
              const radialErr = r - majorR;
              // Poloidal magnetic pinch toward major ring
              ax += -dx * invR * radialErr * pinchK;
              ay += -dy * invR * radialErr * pinchK;
              // Toroidal acceleration + Lorentz v x B curvature drift
              ax += -dy * invR * 220 * forceStrength + vyi * lorentzB * 0.22;
              ay += dx * invR * 220 * forceStrength - vxi * lorentzB * 0.22;
              // Fusion spark flash when plasma pinches tightly at high speed
              const speed2 = vxi * vxi + vyi * vyi;
              if (Math.abs(radialErr) < 11 && speed2 > 95000) {
                tag[i] = 3;
                fusionSparks++;
              } else if (tag[i] > 0) {
                tag[i]--;
              }
            } else if (activeRegime === 'galaxy') {
              for (let c = 0; c < 3; c++) {
                const dx = cores[c].x - xi;
                const dy = cores[c].y - yi;
                const d2 = dx * dx + dy * dy + 420;
                const invD = 1 / Math.sqrt(d2);
                const f = (cores[c].mass * 25 * forceStrength) / d2;
                ax += dx * invD * f;
                ay += dy * invD * f;
              }
            } else {
              // Standard Mode: pinned wells + gentle central swirl if no wells
              for (let wIdx = 0; wIdx < wellCount; wIdx++) {
                const wObj = wells[wIdx];
                const dx = wObj.x - xi;
                const dy = wObj.y - yi;
                const d2 = dx * dx + dy * dy + 650;
                const invD = 1 / Math.sqrt(d2);
                const f = (gScale * 0.72 * wObj.strength) / d2;
                ax += dx * invD * f;
                ay += dy * invD * f;
              }
            }

            // Interactive pointer force (works in every regime!)
            if (pActive) {
              const dx = px - xi;
              const dy = py - yi;
              const d2 = dx * dx + dy * dy + 140;
              if (d2 < pRad2 * 2.2) {
                const dist = Math.sqrt(d2);
                const invD = 1 / dist;
                const falloff = Math.max(0, 1 - dist / (pointerRadius * 1.45));
                const mag = 1150 * forceStrength * (0.35 + falloff);
                if (tool === 'attract') {
                  ax += dx * invD * mag;
                  ay += dy * invD * mag;
                } else if (tool === 'repel') {
                  ax -= dx * invD * mag * 1.4;
                  ay -= dy * invD * mag * 1.4;
                } else if (tool === 'vortex') {
                  ax += (-dy * invD * 1.25 + dx * invD * 0.35) * mag;
                  ay += (dx * invD * 1.25 + dy * invD * 0.35) * mag;
                }
              }
            }

            vxi = (vxi + ax * dt) * dragFrame;
            vyi = (vyi + ay * dt) * dragFrame;

            const sp = Math.hypot(vxi, vyi);
            const maxV = activeRegime === 'kerr' ? 920 : 720;
            if (sp > maxV) {
              const s = maxV / sp;
              vxi *= s;
              vyi *= s;
            }

            xi += vxi * dt;
            yi += vyi * dt;

            // Soft bounce boundaries (except Kerr jets which wrap above)
            if (!(activeRegime === 'kerr' && tag[i] === 1)) {
              if (xi < 2) {
                xi = 2;
                vxi = Math.abs(vxi) * 0.75;
              } else if (xi > width - 2) {
                xi = width - 2;
                vxi = -Math.abs(vxi) * 0.75;
              }
              if (yi < 2) {
                yi = 2;
                vyi = Math.abs(vyi) * 0.75;
              } else if (yi > height - 2) {
                yi = height - 2;
                vyi = -Math.abs(vyi) * 0.75;
              }
            }

            x[i] = xi;
            y[i] = yi;
            vx[i] = vxi;
            vy[i] = vyi;
            speedSum += sp;
          }

          avgSpeed = n > 0 ? speedSum / n : 0;
        }

        if (elapsed - lastReadoutTime >= 0.2) {
          lastReadoutTime = elapsed;
          host.setReadout('energy', avgSpeed.toFixed(1), avgSpeed > 260 ? 'pink' : 'cyan');
        }
      },

      render(elapsed) {
        const ctx = host.ctx2d;
        if (!ctx || width <= 0 || height <= 0) return;

        // Trail fade backdrop
        if (activeRegime === 'pilotwave') {
          ctx.fillStyle = '#040812';
          ctx.fillRect(0, 0, width, height);
          ensureWaveSurface();
          if (waveAux && waveImageData && wavePixels32) {
            for (let i = 0; i < WAVE_CELLS; i++) {
              const h = waveCurr[i];
              const pos = h > 0 ? Math.min(1, h * 0.85) : 0;
              const neg = h < 0 ? Math.min(1, -h * 0.85) : 0;
              const r = Math.min(255, Math.round(6 + pos * 42 + neg * 190));
              const g = Math.min(255, Math.round(12 + pos * 215 + neg * 30));
              const b = Math.min(255, Math.round(28 + pos * 227 + neg * 120));
              wavePixels32[i] = (255 << 24) | (b << 16) | (g << 8) | r;
            }
            waveAux.ctx.putImageData(waveImageData, 0, 0);
            ctx.save();
            ctx.imageSmoothingEnabled = true;
            ctx.globalAlpha = 0.75;
            ctx.drawImage(waveAux.canvas, 0, 0, width, height);
            ctx.restore();
          }
        } else {
          ctx.fillStyle = `rgba(5, 6, 9, ${trailFade.toFixed(2)})`;
          ctx.fillRect(0, 0, width, height);
        }

        const cx = width * 0.5;
        const cy = height * 0.5;
        const minDim = Math.min(width, height);

        // Regime structural overlays
        if (showOverlays) {
          ctx.save();
          if (activeRegime === 'kerr') {
            const horizonR = minDim * 0.045;
            // Relativistic polar jet beams
            const jetGrad = ctx.createLinearGradient(cx, 0, cx, height);
            jetGrad.addColorStop(0, 'rgba(0, 240, 255, 0.22)');
            jetGrad.addColorStop(0.45, 'rgba(255, 42, 133, 0.08)');
            jetGrad.addColorStop(0.5, 'rgba(255, 230, 0, 0.35)');
            jetGrad.addColorStop(0.55, 'rgba(255, 42, 133, 0.08)');
            jetGrad.addColorStop(1, 'rgba(0, 240, 255, 0.22)');
            ctx.fillStyle = jetGrad;
            ctx.fillRect(cx - 10, 0, 20, height);

            // Event horizon & photon ring
            ctx.fillStyle = '#000000';
            ctx.strokeStyle = '#ffe600';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(cx, cy, horizonR, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.strokeStyle = 'rgba(0, 240, 255, 0.4)';
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.arc(cx, cy, horizonR * 1.85, 0, Math.PI * 2);
            ctx.stroke();
          } else if (activeRegime === 'tokamak') {
            const majorR = minDim * 0.28;
            const minorR = minDim * 0.095;
            ctx.strokeStyle = 'rgba(0, 240, 255, 0.25)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(cx, cy, majorR + minorR, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(cx, cy, Math.max(10, majorR - minorR), 0, Math.PI * 2);
            ctx.stroke();

            ctx.strokeStyle = fusionSparks > 12 ? 'rgba(255, 230, 0, 0.55)' : 'rgba(255, 42, 133, 0.25)';
            ctx.setLineDash([6, 6]);
            ctx.beginPath();
            ctx.arc(cx, cy, majorR, 0, Math.PI * 2);
            ctx.stroke();
          } else if (activeRegime === 'pilotwave') {
            ctx.strokeStyle = 'rgba(0, 240, 255, 0.45)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(cx, cy, minDim * 0.45, 0, Math.PI * 2);
            ctx.stroke();

            // Double slit baffle indicator
            const g1 = height * 0.36;
            const g2 = height * 0.64;
            const slitPx = (3.5 / WAVE_H) * height;
            ctx.strokeStyle = 'rgba(255, 230, 0, 0.65)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(cx, cy - minDim * 0.44);
            ctx.lineTo(cx, g1 - slitPx);
            ctx.moveTo(cx, g1 + slitPx);
            ctx.lineTo(cx, g2 - slitPx);
            ctx.moveTo(cx, g2 + slitPx);
            ctx.lineTo(cx, cy + minDim * 0.44);
            ctx.stroke();
          } else if (activeRegime === 'galaxy') {
            for (let c = 0; c < 3; c++) {
              const core = cores[c];
              ctx.fillStyle = core.color;
              ctx.beginPath();
              ctx.arc(core.x, core.y, 6, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.arc(core.x, core.y, 13 + Math.sin(elapsed * 4 + c) * 2, 0, Math.PI * 2);
              ctx.stroke();
            }
          } else if (activeRegime === 'standard') {
            for (let wIdx = 0; wIdx < wells.length; wIdx++) {
              const wObj = wells[wIdx];
              const isPos = wObj.strength >= 0;
              ctx.strokeStyle = isPos ? 'rgba(255, 230, 0, 0.65)' : 'rgba(255, 42, 133, 0.7)';
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.arc(wObj.x, wObj.y, 12 + Math.sin(elapsed * 5 + wIdx) * 2, 0, Math.PI * 2);
              ctx.stroke();
              ctx.fillStyle = isPos ? '#ffe600' : '#ff2a85';
              ctx.beginPath();
              ctx.arc(wObj.x, wObj.y, 3.5, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          if (shockPulse > 0.02) {
            const sr = (1 - shockPulse) * minDim * 0.55;
            ctx.strokeStyle = `rgba(255, 230, 0, ${(shockPulse * 0.65).toFixed(2)})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(cx, cy, sr, 0, Math.PI * 2);
            ctx.stroke();
          }

          // Pointer influence reticle
          if (pointerSnapshot.inside) {
            ctx.strokeStyle =
              tool === 'repel'
                ? 'rgba(255, 42, 133, 0.6)'
                : tool === 'vortex'
                  ? 'rgba(0, 240, 255, 0.6)'
                  : 'rgba(255, 230, 0, 0.6)';
            ctx.lineWidth = 1.25;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.arc(
              pointerSnapshot.x,
              pointerSnapshot.y,
              pointerSnapshot.down ? pointerRadius * 0.75 : pointerRadius * 0.35,
              0,
              Math.PI * 2
            );
            ctx.stroke();
          }
          ctx.restore();
        }

        // Bucket particles by speed/regime into 32 color lists (ZERO per-frame string allocations)
        const cap = host.isPlus() ? MAX_PARTICLES : STD_MAX_PARTICLES;
        const n = Math.min(particleCount, cap);
        bucketHead.fill(-1);

        const palette =
          activeRegime === 'kerr'
            ? PALETTE_KERR
            : activeRegime === 'tokamak'
              ? PALETTE_TOKAMAK
              : activeRegime === 'pilotwave'
                ? PALETTE_QUANTUM
                : activeRegime === 'galaxy'
                  ? PALETTE_GALAXY
                  : PALETTE_THERMAL;

        const invSpeedNorm = activeRegime === 'kerr' ? 1 / 620 : activeRegime === 'pilotwave' ? 1 / 220 : 1 / 420;

        for (let i = 0; i < n; i++) {
          let bIdx: number;
          if (activeRegime === 'kerr' && tag[i] === 1) {
            bIdx = COLOR_BUCKETS - 1;
          } else if (activeRegime === 'tokamak' && tag[i] > 0) {
            bIdx = COLOR_BUCKETS - 1;
          } else if (activeRegime === 'galaxy') {
            const sp = Math.hypot(vx[i], vy[i]) * invSpeedNorm;
            const base = tag[i] === 0 ? 4 : tag[i] === 1 ? 15 : 22;
            bIdx = Math.min(COLOR_BUCKETS - 1, Math.max(0, base + Math.floor(sp * 8)));
          } else {
            const sp = Math.hypot(vx[i], vy[i]) * invSpeedNorm;
            bIdx = Math.min(COLOR_BUCKETS - 1, Math.max(0, Math.floor(sp * (COLOR_BUCKETS - 1))));
          }
          bucketNext[i] = bucketHead[bIdx];
          bucketHead[bIdx] = i;
        }

        const pSize = n > 5000 ? 1.6 : 2.1;
        for (let b = 0; b < COLOR_BUCKETS; b++) {
          let idx = bucketHead[b];
          if (idx === -1) continue;
          ctx.fillStyle = palette[b];
          while (idx !== -1) {
            ctx.fillRect(x[idx], y[idx], pSize, pSize);
            idx = bucketNext[idx];
          }
        }
      },

      dispose() {
        wells.length = 0;
        waveAux = null;
        waveImageData = null;
        wavePixels32 = null;
      },
    };
  },
};

export default particlePhysicsPlugin;
