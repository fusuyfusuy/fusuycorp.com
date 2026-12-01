/**
 * Greenroom Physics Lab — Jos Stam Eulerian Navier-Stokes Fluid Dynamics.
 * Ground-up pure Float32Array incompressible 2D Stable Fluids implementation:
 * - Standard Mode: 72x72 Eulerian grid, semi-Lagrangian advection, Gauss-Seidel projection, neon RGB dye
 * - Plus Mode (Hyper-Viscous Vortex Storm): 128x128 ultra-dense grid (4x resolution),
 *   Vorticity Confinement, 4-Corner Dye Fountains, Kármán Vortex Street, and Kelvin-Helmholtz Shear
 * - Zero per-frame allocations: contiguous Float32Array solver + Uint32Array ImageData AuxCanvas blitting.
 */

import { clampFinite } from '../engine/diagnostics.ts';
import type {
  AuxCanvasHandle,
  ControlSpec,
  PointerInput,
  SandboxHostApi,
  SandboxPlugin,
} from '../engine/types.ts';

type FluidTool = 'jet' | 'wind' | 'vortex';
type FluidRegime = 'standard' | 'fountains' | 'karman' | 'kelvin' | 'free';
type PlusFluidRegime = Exclude<FluidRegime, 'standard'>;

const STD_GRID = 72;
const PLUS_GRID = 128;
const MAX_VEL = 22;
const MAX_DYE = 2.0;

class StableFluidGrid {
  readonly n: number;
  readonly stride: number;
  readonly size: number;

  u: Float32Array;
  v: Float32Array;
  uPrev: Float32Array;
  vPrev: Float32Array;

  r: Float32Array;
  g: Float32Array;
  b: Float32Array;
  rPrev: Float32Array;
  gPrev: Float32Array;
  bPrev: Float32Array;

  readonly div: Float32Array;
  readonly pressure: Float32Array;
  readonly curl: Float32Array;
  readonly solid: Uint8Array;

  constructor(n: number) {
    this.n = n;
    this.stride = n + 2;
    this.size = this.stride * this.stride;

    this.u = new Float32Array(this.size);
    this.v = new Float32Array(this.size);
    this.uPrev = new Float32Array(this.size);
    this.vPrev = new Float32Array(this.size);

    this.r = new Float32Array(this.size);
    this.g = new Float32Array(this.size);
    this.b = new Float32Array(this.size);
    this.rPrev = new Float32Array(this.size);
    this.gPrev = new Float32Array(this.size);
    this.bPrev = new Float32Array(this.size);

    this.div = new Float32Array(this.size);
    this.pressure = new Float32Array(this.size);
    this.curl = new Float32Array(this.size);
    this.solid = new Uint8Array(this.size);
  }

  clear(): void {
    this.u.fill(0);
    this.v.fill(0);
    this.uPrev.fill(0);
    this.vPrev.fill(0);
    this.r.fill(0);
    this.g.fill(0);
    this.b.fill(0);
    this.rPrev.fill(0);
    this.gPrev.fill(0);
    this.bPrev.fill(0);
    this.div.fill(0);
    this.pressure.fill(0);
    this.curl.fill(0);
    this.solid.fill(0);
  }

  setObstacleCircle(cxNorm: number, cyNorm: number, rNorm: number): void {
    this.solid.fill(0);
    const s = this.stride;
    const n = this.n;
    const cx = cxNorm * n;
    const cy = cyNorm * n;
    const rad2 = (rNorm * n) ** 2;
    for (let j = 1; j <= n; j++) {
      const row = j * s;
      const dy = j - cy;
      for (let i = 1; i <= n; i++) {
        const dx = i - cx;
        if (dx * dx + dy * dy <= rad2) {
          this.solid[row + i] = 1;
        }
      }
    }
  }

  addImpulse(
    gx: number,
    gy: number,
    radius: number,
    du: number,
    dv: number,
    dr: number,
    dg: number,
    db: number
  ): void {
    const n = this.n;
    const s = this.stride;
    const rInt = Math.max(1, Math.ceil(radius));
    const r2 = radius * radius;
    const x0 = Math.max(1, Math.floor(gx - rInt));
    const x1 = Math.min(n, Math.ceil(gx + rInt));
    const y0 = Math.max(1, Math.floor(gy - rInt));
    const y1 = Math.min(n, Math.ceil(gy + rInt));

    for (let j = y0; j <= y1; j++) {
      const row = j * s;
      const dy = j - gy;
      for (let i = x0; i <= x1; i++) {
        const idx = row + i;
        if (this.solid[idx]) continue;
        const dx = i - gx;
        const d2 = dx * dx + dy * dy;
        if (d2 > r2) continue;
        const w = Math.exp((-d2 / Math.max(0.5, r2)) * 2.4);
        this.u[idx] = Math.max(-MAX_VEL, Math.min(MAX_VEL, this.u[idx] + du * w));
        this.v[idx] = Math.max(-MAX_VEL, Math.min(MAX_VEL, this.v[idx] + dv * w));
        this.r[idx] = Math.min(MAX_DYE, Math.max(0, this.r[idx] + dr * w));
        this.g[idx] = Math.min(MAX_DYE, Math.max(0, this.g[idx] + dg * w));
        this.b[idx] = Math.min(MAX_DYE, Math.max(0, this.b[idx] + db * w));
      }
    }
  }

  private setBoundary(bType: 0 | 1 | 2, x: Float32Array): void {
    const n = this.n;
    const s = this.stride;
    for (let i = 1; i <= n; i++) {
      x[i * s] = bType === 1 ? -x[i * s + 1] : x[i * s + 1];
      x[i * s + n + 1] = bType === 1 ? -x[i * s + n] : x[i * s + n];
      x[i] = bType === 2 ? -x[s + i] : x[s + i];
      x[(n + 1) * s + i] = bType === 2 ? -x[n * s + i] : x[n * s + i];
    }
    x[0] = 0.5 * (x[1] + x[s]);
    x[n + 1] = 0.5 * (x[n] + x[s + n + 1]);
    x[(n + 1) * s] = 0.5 * (x[n * s] + x[(n + 1) * s + 1]);
    x[(n + 1) * s + n + 1] = 0.5 * (x[(n + 1) * s + n] + x[n * s + n + 1]);

    // Zero velocity inside solid obstacles
    if (bType !== 0) {
      const solid = this.solid;
      for (let idx = 0; idx < this.size; idx++) {
        if (solid[idx]) x[idx] = 0;
      }
    }
  }

  private linearSolve(bType: 0 | 1 | 2, x: Float32Array, x0: Float32Array, a: number, c: number, iters: number): void {
    const n = this.n;
    const s = this.stride;
    const invC = 1 / c;
    const solid = this.solid;
    for (let k = 0; k < iters; k++) {
      for (let j = 1; j <= n; j++) {
        const row = j * s;
        for (let i = 1; i <= n; i++) {
          const idx = row + i;
          if (solid[idx]) {
            x[idx] = 0;
            continue;
          }
          x[idx] =
            (x0[idx] + a * (x[idx - 1] + x[idx + 1] + x[idx - s] + x[idx + s])) * invC;
        }
      }
      this.setBoundary(bType, x);
    }
  }

  private diffuse(bType: 0 | 1 | 2, x: Float32Array, x0: Float32Array, diff: number, dt: number, iters: number): void {
    if (diff <= 0) {
      x.set(x0);
      this.setBoundary(bType, x);
      return;
    }
    const a = dt * diff * this.n * this.n;
    this.linearSolve(bType, x, x0, a, 1 + 4 * a, iters);
  }

  private advect(
    bType: 0 | 1 | 2,
    d: Float32Array,
    d0: Float32Array,
    u: Float32Array,
    v: Float32Array,
    dt: number
  ): void {
    const n = this.n;
    const s = this.stride;
    const dt0 = dt * n;
    const maxCoord = n + 0.5;
    const solid = this.solid;

    for (let j = 1; j <= n; j++) {
      const row = j * s;
      for (let i = 1; i <= n; i++) {
        const idx = row + i;
        if (solid[idx]) {
          d[idx] = 0;
          continue;
        }
        let xPos = i - dt0 * u[idx];
        let yPos = j - dt0 * v[idx];
        if (xPos < 0.5) xPos = 0.5;
        else if (xPos > maxCoord) xPos = maxCoord;
        if (yPos < 0.5) yPos = 0.5;
        else if (yPos > maxCoord) yPos = maxCoord;

        const i0 = Math.floor(xPos);
        const i1 = i0 + 1;
        const j0 = Math.floor(yPos);
        const j1 = j0 + 1;

        const s1 = xPos - i0;
        const s0 = 1 - s1;
        const t1 = yPos - j0;
        const t0 = 1 - t1;

        const row0 = j0 * s;
        const row1 = j1 * s;
        d[idx] =
          s0 * (t0 * d0[row0 + i0] + t1 * d0[row1 + i0]) +
          s1 * (t0 * d0[row0 + i1] + t1 * d0[row1 + i1]);
      }
    }
    this.setBoundary(bType, d);
  }

  private project(iters: number): void {
    const n = this.n;
    const s = this.stride;
    const u = this.u;
    const v = this.v;
    const div = this.div;
    const p = this.pressure;
    const solid = this.solid;
    const h = 1 / n;

    for (let j = 1; j <= n; j++) {
      const row = j * s;
      for (let i = 1; i <= n; i++) {
        const idx = row + i;
        if (solid[idx]) {
          div[idx] = 0;
          p[idx] = 0;
          continue;
        }
        div[idx] = -0.5 * h * (u[idx + 1] - u[idx - 1] + v[idx + s] - v[idx - s]);
        p[idx] = 0;
      }
    }
    this.setBoundary(0, div);
    this.setBoundary(0, p);
    this.linearSolve(0, p, div, 1, 4, iters);

    for (let j = 1; j <= n; j++) {
      const row = j * s;
      for (let i = 1; i <= n; i++) {
        const idx = row + i;
        if (solid[idx]) {
          u[idx] = 0;
          v[idx] = 0;
          continue;
        }
        u[idx] = Math.max(-MAX_VEL, Math.min(MAX_VEL, u[idx] - 0.5 * n * (p[idx + 1] - p[idx - 1])));
        v[idx] = Math.max(-MAX_VEL, Math.min(MAX_VEL, v[idx] - 0.5 * n * (p[idx + s] - p[idx - s])));
      }
    }
    this.setBoundary(1, u);
    this.setBoundary(2, v);
  }

  private applyVorticityConfinement(strength: number, dt: number): number {
    const n = this.n;
    const s = this.stride;
    const u = this.u;
    const v = this.v;
    const curl = this.curl;
    const solid = this.solid;

    let maxCurl = 0;
    for (let j = 1; j <= n; j++) {
      const row = j * s;
      for (let i = 1; i <= n; i++) {
        const idx = row + i;
        const c = (v[idx + 1] - v[idx - 1] - (u[idx + s] - u[idx - s])) * 0.5;
        curl[idx] = c;
        const ac = Math.abs(c);
        if (ac > maxCurl) maxCurl = ac;
      }
    }

    if (strength <= 0.001) return maxCurl;

    const scale = strength * dt;
    for (let j = 2; j < n; j++) {
      const row = j * s;
      for (let i = 2; i < n; i++) {
        const idx = row + i;
        if (solid[idx]) continue;
        const dx = Math.abs(curl[idx + 1]) - Math.abs(curl[idx - 1]);
        const dy = Math.abs(curl[idx + s]) - Math.abs(curl[idx - s]);
        const len = Math.hypot(dx, dy) + 1e-5;
        const nx = dx / len;
        const ny = dy / len;
        const w = curl[idx];
        u[idx] = Math.max(-MAX_VEL, Math.min(MAX_VEL, u[idx] + ny * w * scale));
        v[idx] = Math.max(-MAX_VEL, Math.min(MAX_VEL, v[idx] - nx * w * scale));
      }
    }
    return maxCurl;
  }

  step(dt: number, viscosity: number, diffusion: number, vorticity: number, fade: number): { maxCurl: number; avgSpeed: number } {
    const iters = this.n > 96 ? 12 : 14;
    const maxCurl = this.applyVorticityConfinement(vorticity, dt);

    // Velocity diffuse -> project -> advect -> project
    this.uPrev.set(this.u);
    this.vPrev.set(this.v);
    this.diffuse(1, this.u, this.uPrev, viscosity, dt, 6);
    this.diffuse(2, this.v, this.vPrev, viscosity, dt, 6);
    this.project(iters);

    this.uPrev.set(this.u);
    this.vPrev.set(this.v);
    this.advect(1, this.u, this.uPrev, this.uPrev, this.vPrev, dt);
    this.advect(2, this.v, this.vPrev, this.uPrev, this.vPrev, dt);
    this.project(iters);

    // RGB dye diffuse -> advect -> gentle dissipation
    this.rPrev.set(this.r);
    this.gPrev.set(this.g);
    this.bPrev.set(this.b);
    if (diffusion > 0.000001) {
      this.diffuse(0, this.r, this.rPrev, diffusion, dt, 4);
      this.diffuse(0, this.g, this.gPrev, diffusion, dt, 4);
      this.diffuse(0, this.b, this.bPrev, diffusion, dt, 4);
      this.rPrev.set(this.r);
      this.gPrev.set(this.g);
      this.bPrev.set(this.b);
    }
    this.advect(0, this.r, this.rPrev, this.u, this.v, dt);
    this.advect(0, this.g, this.gPrev, this.u, this.v, dt);
    this.advect(0, this.b, this.bPrev, this.u, this.v, dt);

    const decay = Math.pow(1 - fade, dt * 60);
    const velDecay = 0.996;
    let speedSum = 0;
    const n = this.n;
    const s = this.stride;
    for (let j = 1; j <= n; j++) {
      const row = j * s;
      for (let i = 1; i <= n; i++) {
        const idx = row + i;
        this.r[idx] *= decay;
        this.g[idx] *= decay;
        this.b[idx] *= decay;
        this.u[idx] *= velDecay;
        this.v[idx] *= velDecay;
        speedSum += Math.hypot(this.u[idx], this.v[idx]);
      }
    }

    return { maxCurl, avgSpeed: speedSum / (n * n) };
  }
}

const FLUID_CONTROLS: readonly ControlSpec[] = [
  {
    kind: 'readout',
    id: 'telemetry',
    columns: 3,
    items: [
      { id: 'grid', label: { tr: 'IZGARA', en: 'GRID' }, value: '72×72', tone: 'yellow' },
      { id: 'curl', label: { tr: 'GİRDAP (ω)', en: 'CURL (ω)' }, value: '0.00', tone: 'pink' },
      { id: 'speed', label: { tr: 'AKIŞ HIZI', en: 'FLOW' }, value: '0.00', tone: 'cyan' },
    ],
  },
  {
    kind: 'preset',
    id: 'preset',
    label: { tr: 'AKIŞ PRESETLERİ', en: 'FLOW PRESETS' },
    activeId: 'neon',
    columns: 2,
    options: [
      { id: 'neon', label: { tr: 'NEON GİRDAP', en: 'NEON SWIRL' } },
      { id: 'plume', label: { tr: 'ÇİFT JET', en: 'DUAL JETS' } },
      { id: 'smoke', label: { tr: 'YOĞUN SİS', en: 'HEAVY SMOKE' } },
      { id: 'turbulent', label: { tr: 'YÜKSEK TÜRBÜLANS', en: 'TURBULENCE' } },
    ],
  },
  {
    kind: 'select',
    id: 'tool',
    label: { tr: 'İMLEÇ NOZÜLÜ', en: 'POINTER NOZZLE' },
    value: 'jet',
    options: [
      { value: 'jet', label: { tr: '🎨 Neon Boya Jeti', en: '🎨 Neon Dye Jet' } },
      { value: 'wind', label: { tr: '💨 Saf Momentum Rüzgarı', en: '💨 Pure Wind Force' } },
      { value: 'vortex', label: { tr: '🌀 Girdap Karıştırıcı', en: '🌀 Vortex Stirrer' } },
    ],
  },
  {
    kind: 'select',
    id: 'regime',
    label: { tr: '⚡ PLUS 128×128 REJİMİ', en: '⚡ PLUS 128×128 REGIME' },
    value: 'fountains',
    plusOnly: true,
    options: [
      { value: 'fountains', label: { tr: '4-Köşe Boya Fıskiyesi', en: '4-Corner Dye Fountains' } },
      { value: 'karman', label: { tr: 'Kármán Girdap Sokağı', en: 'Kármán Vortex Street' } },
      { value: 'kelvin', label: { tr: 'Kelvin-Helmholtz Makas Akışı', en: 'Kelvin-Helmholtz Shear' } },
      { value: 'free', label: { tr: '128×128 Serbest Boya', en: '128×128 Free Canvas' } },
    ],
  },
  {
    kind: 'slider',
    id: 'vorticity',
    label: { tr: 'GİRDAP SINIRLAMA', en: 'VORTICITY' },
    min: 0,
    max: 45,
    step: 1,
    value: 14,
  },
  {
    kind: 'slider',
    id: 'viscosity',
    label: { tr: 'VİSKOZİTE (ν)', en: 'VISCOSITY (ν)' },
    min: 0,
    max: 0.002,
    step: 0.0001,
    value: 0.0001,
    precision: 4,
  },
  {
    kind: 'slider',
    id: 'dyeFade',
    label: { tr: 'BOYA SÖNÜMÜ', en: 'DYE DECAY' },
    min: 0.001,
    max: 0.04,
    step: 0.001,
    value: 0.007,
    precision: 3,
  },
  {
    kind: 'slider',
    id: 'brushSize',
    label: { tr: 'NOZÜL ÇAPI', en: 'NOZZLE RADIUS' },
    min: 2,
    max: 12,
    step: 0.5,
    value: 4.5,
    precision: 1,
  },
  {
    kind: 'toggle',
    id: 'showVectors',
    label: { tr: 'HIZ VEKTÖRLERİ', en: 'VELOCITY QUIVER' },
    value: false,
  },
  {
    kind: 'button',
    id: 'splash',
    label: { tr: '💥 ÇAPRAZ BOYA PATLAT', en: '💥 INJECT CROSS JETS' },
    variant: 'accent',
  },
  {
    kind: 'button',
    id: 'clear',
    label: { tr: '🧹 TANKI TEMİZLE', en: '🧹 CLEAR TANK' },
    variant: 'default',
  },
];

function isFluidTool(v: string): v is FluidTool {
  return v === 'jet' || v === 'wind' || v === 'vortex';
}

function isPlusFluidRegime(v: string): v is PlusFluidRegime {
  return v === 'fountains' || v === 'karman' || v === 'kelvin' || v === 'free';
}

function hslToRgb(hDeg: number, s: number, l: number): [number, number, number] {
  const h = ((hDeg % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [r + m, g + m, b + m];
}

const fluidDynamicsPlugin: SandboxPlugin = {
  slug: 'fluid-dynamics',
  backend: 'canvas2d',
  hudTitle: { tr: 'EULER AKIŞKAN HUD', en: 'EULERIAN FLUID HUD' },
  tip: {
    tr: '💡 İPUCU: Tuvalde sürükleyerek neon akışkan boyayın; tekerlek nozül çapını değiştirir, Plus Mod 128×128 girdap fırtınasını açar.',
    en: '💡 TIP: Drag to paint neon fluid jets; scroll wheel resizes nozzle, Plus Mode unlocks 128×128 vortex storm.',
  },
  accentColor: '#ff2a85',
  controls: FLUID_CONTROLS,
  cursor: 'crosshair',
  maxDpr: 2,
  maxDt: 0.035,
  showTransport: true,
  showAudioToggle: false,

  create(host: SandboxHostApi) {
    let grid = new StableFluidGrid(host.isPlus() ? PLUS_GRID : STD_GRID);
    let aux: AuxCanvasHandle | null = null;
    let imgData: ImageData | null = null;
    let pixels32: Uint32Array | null = null;

    let width = Math.max(320, host.getSize().width || 800);
    let height = Math.max(240, host.getSize().height || 600);
    let tool: FluidTool = 'jet';
    let plusRegime: PlusFluidRegime = 'fountains';
    let activeRegime: FluidRegime = host.isPlus() ? plusRegime : 'standard';

    let vorticity = host.isPlus() ? 26 : 14;
    let viscosity = 0.0001;
    let dyeFade = 0.007;
    let brushSize = 4.5;
    let showVectors = false;
    let hueCursor = 185;

    let pointerSnapshot: PointerInput = { ...host.getPointer() };
    let lastPtrU = -1;
    let lastPtrV = -1;
    let lastReadoutTime = 0;

    function rebuildSurface(): void {
      const n = grid.n;
      if (aux) {
        aux.resize(n, n);
      } else {
        aux = host.createAuxCanvas(n, n);
      }
      if (aux && typeof aux.ctx.createImageData === 'function') {
        imgData = aux.ctx.createImageData(n, n);
        pixels32 = new Uint32Array(imgData.data.buffer);
      } else {
        imgData = null;
        pixels32 = null;
      }
      host.setReadout('grid', `${n}×${n}`, host.isPlus() ? 'pink' : 'yellow');
    }

    function injectCrossJets(): void {
      const n = grid.n;
      const rad = Math.max(3, n * 0.055);
      grid.addImpulse(n * 0.18, n * 0.5, rad, 12.5, 1.5, 0.0, 1.4, 1.5);
      grid.addImpulse(n * 0.82, n * 0.5, rad, -12.5, -1.5, 1.5, 0.2, 0.9);
      grid.addImpulse(n * 0.5, n * 0.2, rad, -1.5, 11.0, 1.5, 1.35, 0.05);
      grid.addImpulse(n * 0.5, n * 0.8, rad, 1.5, -11.0, 0.55, 1.5, 0.25);
    }

    function configureRegime(): void {
      grid.clear();
      if (activeRegime === 'karman') {
        grid.setObstacleCircle(0.28, 0.5, 0.085);
      } else {
        injectCrossJets();
      }
    }

    function switchResolution(isPlus: boolean): void {
      const targetN = isPlus ? PLUS_GRID : STD_GRID;
      if (grid.n !== targetN) {
        grid = new StableFluidGrid(targetN);
      }
      rebuildSurface();
      configureRegime();
    }

    function applyPreset(presetId: string): void {
      if (presetId === 'neon') {
        vorticity = host.isPlus() ? 24 : 14;
        viscosity = 0.0001;
        dyeFade = 0.006;
        configureRegime();
      } else if (presetId === 'plume') {
        vorticity = 20;
        viscosity = 0.00005;
        dyeFade = 0.005;
        grid.clear();
        if (activeRegime === 'karman') grid.setObstacleCircle(0.28, 0.5, 0.085);
        injectCrossJets();
      } else if (presetId === 'smoke') {
        vorticity = 8;
        viscosity = 0.0008;
        dyeFade = 0.003;
        grid.clear();
        if (activeRegime === 'karman') grid.setObstacleCircle(0.28, 0.5, 0.085);
        const n = grid.n;
        grid.addImpulse(n * 0.5, n * 0.85, n * 0.08, 0, -14, 1.2, 1.25, 1.4);
      } else if (presetId === 'turbulent') {
        vorticity = 38;
        viscosity = 0;
        dyeFade = 0.008;
        grid.clear();
        if (activeRegime === 'karman') grid.setObstacleCircle(0.28, 0.5, 0.085);
        injectCrossJets();
      }
      host.setParam('vorticity', vorticity);
      host.setParam('viscosity', viscosity);
      host.setParam('dyeFade', dyeFade);
    }

    function paintSegment(u0: number, v0: number, u1: number, v1: number, p: PointerInput): void {
      const n = grid.n;
      const gx0 = clampFinite(u0, 0, 1, 0.5) * n + 1;
      const gy0 = clampFinite(v0, 0, 1, 0.5) * n + 1;
      const gx1 = clampFinite(u1, 0, 1, 0.5) * n + 1;
      const gy1 = clampFinite(v1, 0, 1, 0.5) * n + 1;

      const dgx = gx1 - gx0;
      const dgy = gy1 - gy0;
      const dist = Math.hypot(dgx, dgy);
      const steps = Math.max(1, Math.min(16, Math.ceil(dist * 1.5)));
      const rad = brushSize * (n / STD_GRID);

      const forceScale = 1.85;
      const fu = clampFinite(dgx * forceScale, -16, 16, 0);
      const fv = clampFinite(dgy * forceScale, -16, 16, 0);

      hueCursor = (hueCursor + 1.8) % 360;
      const [cr, cg, cb] = hslToRgb(hueCursor, 0.96, 0.56);

      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const cx = gx0 + dgx * t;
        const cy = gy0 + dgy * t;
        if (tool === 'jet' && !p.shiftKey) {
          grid.addImpulse(cx, cy, rad, fu, fv, cr * 1.35, cg * 1.35, cb * 1.35);
        } else if (tool === 'wind' || p.shiftKey) {
          grid.addImpulse(cx, cy, rad * 1.25, fu * 1.6, fv * 1.6, 0, 0, 0);
        } else if (tool === 'vortex') {
          const ang = (hueCursor * Math.PI) / 180;
          grid.addImpulse(
            cx,
            cy,
            rad * 1.2,
            Math.cos(ang) * 8 - fv * 0.8,
            Math.sin(ang) * 8 + fu * 0.8,
            cr * 0.9,
            cg * 0.9,
            cb * 0.9
          );
        }
      }
    }

    rebuildSurface();
    configureRegime();

    return {
      resize(next) {
        if (next.width > 0 && next.height > 0) {
          width = next.width;
          height = next.height;
        }
      },

      onControl(id, value) {
        switch (id) {
          case 'vorticity':
            vorticity = clampFinite(value, 0, 45, 14);
            break;
          case 'viscosity':
            viscosity = clampFinite(value, 0, 0.002, 0.0001);
            break;
          case 'dyeFade':
            dyeFade = clampFinite(value, 0.001, 0.04, 0.007);
            break;
          case 'brushSize':
            brushSize = clampFinite(value, 2, 12, 4.5);
            break;
          case 'showVectors':
            showVectors = Boolean(value);
            break;
          case 'tool': {
            const raw = String(value);
            if (isFluidTool(raw)) tool = raw;
            break;
          }
          case 'regime': {
            const raw = String(value);
            if (isPlusFluidRegime(raw)) {
              plusRegime = raw;
              if (host.isPlus()) {
                activeRegime = plusRegime;
                configureRegime();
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
        if (id === 'splash') {
          injectCrossJets();
        } else if (id === 'clear') {
          grid.clear();
          if (activeRegime === 'karman') {
            grid.setObstacleCircle(0.28, 0.5, 0.085);
          }
        }
      },

      onReset() {
        configureRegime();
      },

      onPlusChange(active) {
        activeRegime = active ? plusRegime : 'standard';
        vorticity = active ? Math.max(vorticity, 26) : 14;
        host.setParam('vorticity', vorticity);
        host.setStatus(active ? 'PLUS 128²' : 'LIVE', active ? 'pink' : 'cyan');
        switchResolution(active);
      },

      onPointerDown(p) {
        pointerSnapshot = p;
        lastPtrU = p.u;
        lastPtrV = p.v;
        // Inject an initial burst on click
        const n = grid.n;
        const [cr, cg, cb] = hslToRgb(hueCursor, 0.96, 0.58);
        grid.addImpulse(
          p.u * n + 1,
          p.v * n + 1,
          brushSize * (n / STD_GRID),
          0,
          0,
          tool === 'wind' ? 0 : cr * 1.4,
          tool === 'wind' ? 0 : cg * 1.4,
          tool === 'wind' ? 0 : cb * 1.4
        );
      },

      onPointerMove(p) {
        pointerSnapshot = p;
        if (p.down && p.inside) {
          const prevU = lastPtrU >= 0 ? lastPtrU : p.u;
          const prevV = lastPtrV >= 0 ? lastPtrV : p.v;
          paintSegment(prevU, prevV, p.u, p.v, p);
        }
        lastPtrU = p.u;
        lastPtrV = p.v;
      },

      onPointerUp(p) {
        pointerSnapshot = p;
        lastPtrU = -1;
        lastPtrV = -1;
      },

      onPointerLeave(p) {
        pointerSnapshot = p;
        lastPtrU = -1;
        lastPtrV = -1;
      },

      onWheel(w) {
        brushSize = clampFinite(brushSize - Math.sign(w.deltaY) * 0.75, 2, 12, 4.5);
        host.setParam('brushSize', Number(brushSize.toFixed(1)));
      },

      onKeyDown(k) {
        if (k.code === 'Space') {
          k.preventDefault();
          host.setPaused(!host.isPaused());
        } else if (k.key === 'c' || k.key === 'C') {
          grid.clear();
          if (activeRegime === 'karman') {
            grid.setObstacleCircle(0.28, 0.5, 0.085);
          }
        } else if (k.key === 'r' || k.key === 'R') {
          configureRegime();
        }
      },

      update(dt, elapsed) {
        if (width <= 0 || height <= 0) return;

        const n = grid.n;
        // Regime emitters
        if (activeRegime === 'fountains') {
          const rad = n * 0.038;
          const wobble = Math.sin(elapsed * 1.4) * 1.8;
          const power = 6.2;
          // 4-corner neon dye fountains aimed inward with rotating swirl
          grid.addImpulse(n * 0.1, n * 0.1, rad, power + wobble, power - wobble, 0.0, 1.05, 1.15);
          grid.addImpulse(n * 0.9, n * 0.1, rad, -power + wobble, power + wobble, 1.15, 0.15, 0.65);
          grid.addImpulse(n * 0.9, n * 0.9, rad, -power - wobble, -power + wobble, 1.15, 1.0, 0.05);
          grid.addImpulse(n * 0.1, n * 0.9, rad, power - wobble, -power - wobble, 0.55, 1.1, 0.25);
        } else if (activeRegime === 'karman') {
          // Steady horizontal wind tunnel + oscillating dye ribbon hitting cylinder
          const rad = n * 0.032;
          const osc = Math.sin(elapsed * 3.8) * 0.02;
          grid.addImpulse(n * 0.06, n * (0.45 + osc), rad, 11.5, 0.25, 0.0, 1.15, 1.3);
          grid.addImpulse(n * 0.06, n * (0.55 + osc), rad, 11.5, -0.25, 1.25, 0.2, 0.72);
          // Background inflow along left boundary
          const s = grid.stride;
          for (let j = 2; j < n; j++) {
            grid.u[j * s + 2] = Math.max(grid.u[j * s + 2], 4.5);
          }
        } else if (activeRegime === 'kelvin') {
          // Opposing upper & lower shear streams creating Kelvin-Helmholtz billows
          const rad = n * 0.036;
          const ripple = Math.sin(elapsed * 2.5) * 1.1;
          grid.addImpulse(n * 0.08, n * 0.42, rad, 10.5, ripple, 0.0, 1.15, 1.3);
          grid.addImpulse(n * 0.92, n * 0.58, rad, -10.5, -ripple, 1.3, 0.85, 0.1);
        }

        const simDt = clampFinite(dt, 0.002, 0.033, 0.016);
        const { maxCurl, avgSpeed } = grid.step(simDt, viscosity, 0.00001, vorticity, dyeFade);

        if (elapsed - lastReadoutTime >= 0.18) {
          lastReadoutTime = elapsed;
          host.setReadout('curl', maxCurl.toFixed(2), maxCurl > 3.5 ? 'pink' : 'cyan');
          host.setReadout('speed', avgSpeed.toFixed(2), 'cyan');
        }
      },

      render(_elapsed) {
        const ctx = host.ctx2d;
        if (!ctx || width <= 0 || height <= 0) return;

        // Blit Eulerian dye field via pre-allocated ImageData buffer
        if (aux && imgData && pixels32) {
          const n = grid.n;
          const s = grid.stride;
          const rArr = grid.r;
          const gArr = grid.g;
          const bArr = grid.b;
          const solid = grid.solid;

          for (let j = 0; j < n; j++) {
            const srcRow = (j + 1) * s + 1;
            const dstRow = j * n;
            for (let i = 0; i < n; i++) {
              const srcIdx = srcRow + i;
              if (solid[srcIdx]) {
                pixels32[dstRow + i] = 0xff27272a;
                continue;
              }
              // Filmic tone curve so bright overlaps stay crisp neon without ugly clipping
              const rv = rArr[srcIdx];
              const gv = gArr[srcIdx];
              const bv = bArr[srcIdx];
              const pr = Math.min(255, Math.round(5 + (rv / (1 + rv * 0.45)) * 250));
              const pg = Math.min(255, Math.round(6 + (gv / (1 + gv * 0.45)) * 249));
              const pb = Math.min(255, Math.round(10 + (bv / (1 + bv * 0.45)) * 245));
              pixels32[dstRow + i] = (255 << 24) | (pb << 16) | (pg << 8) | pr;
            }
          }
          aux.ctx.putImageData(imgData, 0, 0);
          ctx.save();
          ctx.imageSmoothingEnabled = true;
          ctx.drawImage(aux.canvas, 0, 0, width, height);
          ctx.restore();
        } else {
          ctx.fillStyle = '#05060a';
          ctx.fillRect(0, 0, width, height);
        }

        // Kármán cylinder crisp ring highlight
        if (activeRegime === 'karman') {
          ctx.save();
          ctx.strokeStyle = '#ffe600';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(width * 0.28, height * 0.5, width * 0.085, height * 0.085, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Optional velocity quiver vector field overlay
        if (showVectors) {
          const n = grid.n;
          const s = grid.stride;
          const step = Math.max(3, Math.floor(n / 22));
          const cellW = width / n;
          const cellH = height / n;
          ctx.save();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          for (let j = 2; j < n; j += step) {
            const row = j * s;
            const py = (j - 0.5) * cellH;
            for (let i = 2; i < n; i += step) {
              const idx = row + i;
              const ux = grid.u[idx];
              const vy = grid.v[idx];
              if (ux * ux + vy * vy < 0.02) continue;
              const px = (i - 0.5) * cellW;
              ctx.moveTo(px, py);
              ctx.lineTo(px + ux * 6.5, py + vy * 6.5);
            }
          }
          ctx.stroke();
          ctx.restore();
        }

        // Pointer nozzle reticle
        if (pointerSnapshot.inside) {
          const rPx = (brushSize / STD_GRID) * Math.min(width, height) * 1.15;
          ctx.save();
          ctx.strokeStyle =
            tool === 'wind'
              ? 'rgba(0, 240, 255, 0.7)'
              : tool === 'vortex'
                ? 'rgba(255, 230, 0, 0.75)'
                : 'rgba(255, 42, 133, 0.75)';
          ctx.lineWidth = 1.4;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.arc(pointerSnapshot.x, pointerSnapshot.y, rPx, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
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

export default fluidDynamicsPlugin;
