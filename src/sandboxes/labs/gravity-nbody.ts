/**
 * Greenroom Physics Lab — Relativistic N-Body Gravity & Orbital Mechanics.
 * Ground-up pure TypedArray Symplectic Velocity-Verlet (Kick-Drift-Kick) implementation:
 * - Pairwise O(N^2) Newtonian gravity + Plummer softening + optional 1PN General Relativity precession
 * - Exact Chenciner-Montgomery Figure-8 3-Body Choreography, Binary Star Dance,
 *   Black Hole Protoplanetary Accretion Disk, Solar System, and Globular Cluster presets
 * - Interactive Slingshot Launcher with live velocity vector arrow + 48-step predicted orbital arc
 * - Momentum-conserving Black Hole ingestion / mergers with flash rings + wheel zoom & COM tracking.
 */

import { clampFinite } from '../engine/diagnostics.ts';
import type { ControlSpec, PointerInput, SandboxHostApi, SandboxPlugin } from '../engine/types.ts';

type LaunchClass = 'planet' | 'star' | 'blackhole';

const MAX_BODIES = 160;
const TRAIL_LEN = 90;
const SUBSTEPS = 6;
const PREVIEW_STEPS = 48;
const MAX_FLASHES = 16;

const BODY_COLORS = [
  '#00f0ff',
  '#ffe600',
  '#ff2a85',
  '#a3e635',
  '#38bdf8',
  '#f97316',
  '#c084fc',
  '#f4f4f5',
] as const;

const GRAVITY_CONTROLS: readonly ControlSpec[] = [
  {
    kind: 'readout',
    id: 'telemetry',
    columns: 3,
    items: [
      { id: 'bodies', label: { tr: 'CİSİM', en: 'BODIES' }, value: '3', tone: 'yellow' },
      { id: 'energy', label: { tr: 'ENERJİ (E)', en: 'ENERGY (E)' }, value: '0.0', tone: 'cyan' },
      { id: 'mergers', label: { tr: 'YUTUM', en: 'MERGERS' }, value: '0', tone: 'pink' },
    ],
  },
  {
    kind: 'preset',
    id: 'preset',
    label: { tr: 'YÖRÜNGE PRESETLERİ', en: 'ORBITAL PRESETS' },
    activeId: 'figure8',
    columns: 2,
    options: [
      { id: 'figure8', label: { tr: 'SEKİZ (3-CİSİM)', en: 'FIGURE-8 (3-BODY)' } },
      { id: 'accretion', label: { tr: 'KARA DELİK DİSKİ', en: 'BLACK HOLE DISK' } },
      { id: 'binary', label: { tr: 'İKİLİ YILDIZ', en: 'BINARY STARS' } },
      { id: 'cluster', label: { tr: 'YILDIZ KÜMESİ', en: 'STAR CLUSTER' } },
    ],
  },
  {
    kind: 'select',
    id: 'launchClass',
    label: { tr: 'SAPAN FIRLATMA KÜTLESİ', en: 'SLINGSHOT MASS CLASS' },
    value: 'planet',
    options: [
      { value: 'planet', label: { tr: '🪐 Gezegen (Hafif)', en: '🪐 Planet (Light)' } },
      { value: 'star', label: { tr: '⭐ Yıldız (Ağır)', en: '⭐ Star (Heavy)' } },
      { value: 'blackhole', label: { tr: '🕳️ Kara Delik (Tekillik)', en: '🕳️ Black Hole (Singularity)' } },
    ],
  },
  {
    kind: 'slider',
    id: 'gConst',
    label: { tr: 'ÇEKİM SABİTİ (G)', en: 'GRAVITY (G)' },
    min: 0.2,
    max: 3.0,
    step: 0.05,
    value: 1.0,
    precision: 2,
  },
  {
    kind: 'slider',
    id: 'timeScale',
    label: { tr: 'ZAMAN ÖLÇEĞİ', en: 'TIME SCALE' },
    min: 0.1,
    max: 3.0,
    step: 0.1,
    value: 1.0,
    precision: 1,
  },
  {
    kind: 'slider',
    id: 'softening',
    label: { tr: 'PLUMMER YUMUŞATMA (ε)', en: 'SOFTENING (ε)' },
    min: 1,
    max: 24,
    step: 0.5,
    value: 3.5,
    precision: 1,
  },
  {
    kind: 'toggle',
    id: 'relativity',
    label: { tr: '1PN GÖRELİLİK (GR)', en: '1PN RELATIVITY (GR)' },
    value: false,
  },
  {
    kind: 'toggle',
    id: 'mergers',
    label: { tr: 'KARA DELİK YUTUMU', en: 'MERGER INGESTION' },
    value: true,
  },
  {
    kind: 'toggle',
    id: 'comLock',
    label: { tr: 'KÜTLE MERKEZİ KİLİDİ', en: 'CENTER-OF-MASS LOCK' },
    value: true,
  },
  {
    kind: 'toggle',
    id: 'showVectors',
    label: { tr: 'HIZ VEKTÖRLERİ', en: 'VELOCITY VECTORS' },
    value: false,
  },
  {
    kind: 'button',
    id: 'clearTrails',
    label: { tr: '🧹 İZLERİ TEMİZLE', en: '🧹 CLEAR TRAILS' },
    variant: 'default',
  },
];

function isLaunchClass(v: string): v is LaunchClass {
  return v === 'planet' || v === 'star' || v === 'blackhole';
}

function radiusFromMass(mass: number, isBlackHole: boolean): number {
  if (isBlackHole) return Math.max(9, Math.min(22, 5.5 + Math.cbrt(mass) * 1.15));
  return Math.max(2.6, Math.min(16, 1.8 + Math.cbrt(mass) * 1.05));
}

const gravityNbodyPlugin: SandboxPlugin = {
  slug: 'gravity-nbody',
  backend: 'canvas2d',
  hudTitle: { tr: 'N-CİSİM YERÇEKİMİ HUD', en: 'N-BODY GRAVITY HUD' },
  tip: {
    tr: '💡 İPUCU: Tuvalde tıklayıp geri çekerek yörünge tahminiyle yeni cisim fırlatın; tekerlek yakınlaştırır.',
    en: '💡 TIP: Click & drag backward to slingshot a body with live orbital arc preview; wheel zooms camera.',
  },
  accentColor: '#ffe600',
  controls: GRAVITY_CONTROLS,
  cursor: 'crosshair',
  maxDpr: 2,
  maxDt: 0.04,
  showTransport: true,
  showAudioToggle: false,

  create(host: SandboxHostApi) {
    // High-precision Float64 SoA for symplectic Velocity-Verlet orbital mechanics
    const x = new Float64Array(MAX_BODIES);
    const y = new Float64Array(MAX_BODIES);
    const vx = new Float64Array(MAX_BODIES);
    const vy = new Float64Array(MAX_BODIES);
    const ax = new Float64Array(MAX_BODIES);
    const ay = new Float64Array(MAX_BODIES);
    const mass = new Float64Array(MAX_BODIES);
    const radius = new Float32Array(MAX_BODIES);
    const blackHole = new Uint8Array(MAX_BODIES);
    const colorIdx = new Uint8Array(MAX_BODIES);
    const alive = new Uint8Array(MAX_BODIES);

    // Pre-allocated orbital trail ring buffers
    const trailX = new Float32Array(MAX_BODIES * TRAIL_LEN);
    const trailY = new Float32Array(MAX_BODIES * TRAIL_LEN);
    const trailHead = new Int32Array(MAX_BODIES);
    const trailCount = new Int32Array(MAX_BODIES);

    // Pre-allocated slingshot preview trajectory
    const previewX = new Float32Array(PREVIEW_STEPS);
    const previewY = new Float32Array(PREVIEW_STEPS);

    // Merger flash shockwave rings
    const flashX = new Float32Array(MAX_FLASHES);
    const flashY = new Float32Array(MAX_FLASHES);
    const flashR = new Float32Array(MAX_FLASHES);
    const flashAlpha = new Float32Array(MAX_FLASHES);
    let flashCursor = 0;

    let bodyCount = 0;
    let mergerCount = 0;
    let totalEnergy = 0;

    let width = Math.max(320, host.getSize().width || 800);
    let height = Math.max(240, host.getSize().height || 600);
    let camX = 0;
    let camY = 0;
    let zoom = 1.0;

    let gScale = 1.0;
    let timeScale = 1.0;
    let softening = 3.5;
    let relativity = false;
    let allowMergers = true;
    let comLock = true;
    let showVectors = false;
    let launchClass: LaunchClass = 'planet';
    let activePreset = 'figure8';

    // Slingshot state
    let aiming = false;
    let aimWorldX = 0;
    let aimWorldY = 0;
    let aimCurWorldX = 0;
    let aimCurWorldY = 0;
    let pointerSnapshot: PointerInput = { ...host.getPointer() };
    let lastReadoutTime = 0;

    // Base gravitational constant in world units (px^3 / (mass * s^2))
    const BASE_G = 14000;

    function screenToWorld(sx: number, sy: number): [number, number] {
      return [camX + (sx - width * 0.5) / zoom, camY + (sy - height * 0.5) / zoom];
    }

    function worldToScreenX(wx: number): number {
      return width * 0.5 + (wx - camX) * zoom;
    }

    function worldToScreenY(wy: number): number {
      return height * 0.5 + (wy - camY) * zoom;
    }

    function clearTrails(): void {
      trailHead.fill(0);
      trailCount.fill(0);
    }

    function clearBodies(): void {
      bodyCount = 0;
      mergerCount = 0;
      alive.fill(0);
      blackHole.fill(0);
      flashAlpha.fill(0);
      clearTrails();
      camX = 0;
      camY = 0;
    }

    function addBody(
      bx: number,
      by: number,
      bvx: number,
      bvy: number,
      bMass: number,
      cIdx: number,
      isBH = false
    ): number {
      if (bodyCount >= MAX_BODIES) return -1;
      const i = bodyCount++;
      x[i] = bx;
      y[i] = by;
      vx[i] = bvx;
      vy[i] = bvy;
      ax[i] = 0;
      ay[i] = 0;
      mass[i] = Math.max(0.2, bMass);
      blackHole[i] = isBH ? 1 : 0;
      radius[i] = radiusFromMass(mass[i], isBH);
      colorIdx[i] = cIdx % BODY_COLORS.length;
      alive[i] = 1;
      trailHead[i] = 0;
      trailCount[i] = 0;
      return i;
    }

    function spawnFlash(wx: number, wy: number, baseR: number): void {
      flashX[flashCursor] = wx;
      flashY[flashCursor] = wy;
      flashR[flashCursor] = baseR;
      flashAlpha[flashCursor] = 1.0;
      flashCursor = (flashCursor + 1) % MAX_FLASHES;
    }

    function computeAccelerations(): void {
      const n = bodyCount;
      const gEff = BASE_G * gScale;
      const eps2 = softening * softening;
      const c2Inv = relativity ? 1 / (520 * 520) : 0;

      for (let i = 0; i < n; i++) {
        ax[i] = 0;
        ay[i] = 0;
      }

      for (let i = 0; i < n; i++) {
        if (!alive[i]) continue;
        const xi = x[i];
        const yi = y[i];
        const mi = mass[i];
        for (let j = i + 1; j < n; j++) {
          if (!alive[j]) continue;
          const dx = x[j] - xi;
          const dy = y[j] - yi;
          const r2 = dx * dx + dy * dy + eps2;
          const r = Math.sqrt(r2);
          const invR3 = 1 / (r2 * r);

          // Optional 1PN General Relativity perihelion precession term: 1 + 3 L^2 / (c^2 r^2)
          let grFactor = 1.0;
          if (c2Inv > 0) {
            const rvx = vx[j] - vx[i];
            const rvy = vy[j] - vy[i];
            const angMom = dx * rvy - dy * rvx;
            const grCorr = (3 * angMom * angMom * c2Inv) / Math.max(100, r2);
            grFactor = 1 + Math.min(0.45, grCorr);
          }

          const fBase = gEff * invR3 * grFactor;
          const fx = dx * fBase;
          const fy = dy * fBase;

          ax[i] += fx * mass[j];
          ay[i] += fy * mass[j];
          ax[j] -= fx * mi;
          ay[j] -= fy * mi;
        }
      }
    }

    function loadPreset(presetId: string): void {
      activePreset = presetId;
      clearBodies();
      zoom = 1.0;

      if (presetId === 'figure8') {
        // Exact Chenciner-Montgomery (2000) 3-Body Figure-8 Choreography
        gScale = 1.0;
        softening = 1.0;
        relativity = false;
        timeScale = 1.0;
        const L = Math.min(width, height) * 0.28;
        const mBody = 220;
        const vScale = Math.sqrt((BASE_G * gScale * mBody) / L);

        addBody(-0.97000436 * L, 0.24308753 * L, 0.466203685 * vScale, 0.43236573 * vScale, mBody, 0, false);
        addBody(0.97000436 * L, -0.24308753 * L, 0.466203685 * vScale, 0.43236573 * vScale, mBody, 1, false);
        addBody(0, 0, -0.93240737 * vScale, -0.86473146 * vScale, mBody, 2, false);
      } else if (presetId === 'accretion') {
        gScale = 1.0;
        softening = 5.0;
        relativity = true;
        timeScale = 1.1;
        const bhMass = 1400;
        addBody(0, 0, 0, 0, bhMass, 1, true);

        const maxR = Math.min(width, height) * 0.42;
        const minR = 46;
        const count = 96;
        for (let i = 0; i < count; i++) {
          const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
          const r = minR + Math.pow(Math.random(), 0.78) * (maxR - minR);
          const vOrb = Math.sqrt((BASE_G * gScale * bhMass) / r) * (0.94 + Math.random() * 0.12);
          addBody(
            Math.cos(ang) * r,
            Math.sin(ang) * r,
            -Math.sin(ang) * vOrb,
            Math.cos(ang) * vOrb,
            1.4 + Math.random() * 4.5,
            i % 6,
            false
          );
        }
      } else if (presetId === 'binary') {
        gScale = 1.0;
        softening = 4.0;
        relativity = false;
        timeScale = 1.0;
        const mStar = 520;
        const sep = Math.min(width, height) * 0.14;
        const vBin = Math.sqrt((BASE_G * gScale * mStar) / (4 * sep));
        addBody(-sep, 0, 0, -vBin, mStar, 1, false);
        addBody(sep, 0, 0, vBin, mStar, 0, false);

        // Circumbinary planets & asteroid belt
        const totalM = mStar * 2;
        for (let i = 0; i < 28; i++) {
          const ang = (i / 28) * Math.PI * 2 + Math.random() * 0.2;
          const r = sep * (2.25 + (i % 7) * 0.28 + Math.random() * 0.15);
          const vCirc = Math.sqrt((BASE_G * gScale * totalM) / r);
          addBody(
            Math.cos(ang) * r,
            Math.sin(ang) * r,
            -Math.sin(ang) * vCirc,
            Math.cos(ang) * vCirc,
            2 + Math.random() * 7,
            (i + 2) % 7,
            false
          );
        }
      } else if (presetId === 'cluster') {
        gScale = 1.0;
        softening = 8.0;
        relativity = false;
        timeScale = 1.0;
        const spread = Math.min(width, height) * 0.32;
        const count = 52;
        for (let i = 0; i < count; i++) {
          const ang = Math.random() * Math.PI * 2;
          const r = Math.sqrt(Math.random()) * spread;
          const m = i < 3 ? 260 : 8 + Math.random() * 24;
          const swirl = 52;
          addBody(
            Math.cos(ang) * r,
            Math.sin(ang) * r,
            -Math.sin(ang) * swirl + (Math.random() - 0.5) * 38,
            Math.cos(ang) * swirl + (Math.random() - 0.5) * 38,
            m,
            i % BODY_COLORS.length,
            i === 0
          );
        }
      }

      computeAccelerations();
      host.setParam('gConst', gScale);
      host.setParam('softening', softening);
      host.setParam('relativity', relativity);
      host.setParam('timeScale', timeScale);
      host.setReadout('bodies', String(bodyCount), 'yellow');
      host.setReadout('mergers', '0', 'pink');
    }

    function handleMergers(): void {
      if (!allowMergers) return;
      let mergedAny = false;
      for (let i = 0; i < bodyCount; i++) {
        if (!alive[i]) continue;
        for (let j = i + 1; j < bodyCount; j++) {
          if (!alive[j]) continue;
          const dx = x[j] - x[i];
          const dy = y[j] - y[i];
          const hitR = (radius[i] + radius[j]) * 0.78;
          if (dx * dx + dy * dy <= hitR * hitR) {
            // Heavier body absorbs lighter body with momentum conservation
            const keep = mass[i] >= mass[j] ? i : j;
            const drop = keep === i ? j : i;
            const mSum = mass[keep] + mass[drop];
            x[keep] = (x[keep] * mass[keep] + x[drop] * mass[drop]) / mSum;
            y[keep] = (y[keep] * mass[keep] + y[drop] * mass[drop]) / mSum;
            vx[keep] = (vx[keep] * mass[keep] + vx[drop] * mass[drop]) / mSum;
            vy[keep] = (vy[keep] * mass[keep] + vy[drop] * mass[drop]) / mSum;
            mass[keep] = mSum;
            if (blackHole[drop] || mSum > 950) blackHole[keep] = 1;
            radius[keep] = radiusFromMass(mSum, blackHole[keep] === 1);
            alive[drop] = 0;
            mergerCount++;
            mergedAny = true;
            spawnFlash(x[keep], y[keep], radius[keep] * 1.3);
            if (drop === i) break;
          }
        }
      }

      if (mergedAny) {
        // Compact alive bodies in-place so active count stays tight
        let write = 0;
        for (let read = 0; read < bodyCount; read++) {
          if (!alive[read]) continue;
          if (write !== read) {
            x[write] = x[read];
            y[write] = y[read];
            vx[write] = vx[read];
            vy[write] = vy[read];
            ax[write] = ax[read];
            ay[write] = ay[read];
            mass[write] = mass[read];
            radius[write] = radius[read];
            blackHole[write] = blackHole[read];
            colorIdx[write] = colorIdx[read];
            alive[write] = 1;
            trailHead[write] = trailHead[read];
            trailCount[write] = trailCount[read];
            const srcBase = read * TRAIL_LEN;
            const dstBase = write * TRAIL_LEN;
            for (let t = 0; t < TRAIL_LEN; t++) {
              trailX[dstBase + t] = trailX[srcBase + t];
              trailY[dstBase + t] = trailY[srcBase + t];
            }
          }
          write++;
        }
        bodyCount = write;
        host.setReadout('bodies', String(bodyCount), 'yellow');
        host.setReadout('mergers', String(mergerCount), 'pink');
      }
    }

    function computeLaunchPreview(): void {
      let px = aimWorldX;
      let py = aimWorldY;
      // Slingshot pull-back vector
      let pvx = (aimWorldX - aimCurWorldX) * 1.85;
      let pvy = (aimWorldY - aimCurWorldY) * 1.85;
      const gEff = BASE_G * gScale;
      const eps2 = softening * softening;
      const pDt = 0.035 * Math.max(0.5, timeScale);

      for (let s = 0; s < PREVIEW_STEPS; s++) {
        let fax = 0;
        let fay = 0;
        for (let i = 0; i < bodyCount; i++) {
          if (!alive[i]) continue;
          const dx = x[i] - px;
          const dy = y[i] - py;
          const r2 = dx * dx + dy * dy + eps2;
          const invR3 = 1 / (r2 * Math.sqrt(r2));
          const f = gEff * mass[i] * invR3;
          fax += dx * f;
          fay += dy * f;
        }
        pvx += fax * pDt;
        pvy += fay * pDt;
        px += pvx * pDt;
        py += pvy * pDt;
        previewX[s] = px;
        previewY[s] = py;
      }
    }

    loadPreset('figure8');

    return {
      resize(next) {
        if (next.width > 0 && next.height > 0) {
          width = next.width;
          height = next.height;
        }
      },

      onControl(id, value) {
        switch (id) {
          case 'gConst':
            gScale = clampFinite(value, 0.2, 3.0, 1.0);
            break;
          case 'timeScale':
            timeScale = clampFinite(value, 0.1, 3.0, 1.0);
            break;
          case 'softening':
            softening = clampFinite(value, 1, 24, 3.5);
            break;
          case 'relativity':
            relativity = Boolean(value);
            break;
          case 'mergers':
            allowMergers = Boolean(value);
            break;
          case 'comLock':
            comLock = Boolean(value);
            break;
          case 'showVectors':
            showVectors = Boolean(value);
            break;
          case 'launchClass': {
            const raw = String(value);
            if (isLaunchClass(raw)) launchClass = raw;
            break;
          }
        }
      },

      onPreset(controlId, presetId) {
        if (controlId === 'preset') {
          loadPreset(presetId);
        }
      },

      onAction(id) {
        if (id === 'clearTrails') {
          clearTrails();
        }
      },

      onReset() {
        loadPreset(activePreset);
      },

      onPointerDown(p) {
        pointerSnapshot = p;
        const [wx, wy] = screenToWorld(p.x, p.y);
        aiming = true;
        aimWorldX = wx;
        aimWorldY = wy;
        aimCurWorldX = wx;
        aimCurWorldY = wy;
      },

      onPointerMove(p) {
        pointerSnapshot = p;
        if (aiming) {
          const [wx, wy] = screenToWorld(p.x, p.y);
          aimCurWorldX = wx;
          aimCurWorldY = wy;
        }
      },

      onPointerUp(p) {
        pointerSnapshot = p;
        if (aiming) {
          const [wx, wy] = screenToWorld(p.x, p.y);
          const lvx = clampFinite((aimWorldX - wx) * 1.85, -900, 900, 0);
          const lvy = clampFinite((aimWorldY - wy) * 1.85, -900, 900, 0);
          const m = launchClass === 'blackhole' ? 1100 : launchClass === 'star' ? 280 : 12;
          const isBH = launchClass === 'blackhole';
          const cIdx = isBH ? 1 : launchClass === 'star' ? 2 : bodyCount % BODY_COLORS.length;
          addBody(aimWorldX, aimWorldY, lvx, lvy, m, cIdx, isBH);
          computeAccelerations();
          host.setReadout('bodies', String(bodyCount), 'yellow');
          aiming = false;
        }
      },

      onPointerLeave(p) {
        pointerSnapshot = p;
        aiming = false;
      },

      onWheel(w) {
        const factor = w.deltaY > 0 ? 0.9 : 1.11;
        zoom = clampFinite(zoom * factor, 0.25, 4.0, 1.0);
      },

      onKeyDown(k) {
        if (k.code === 'Space') {
          k.preventDefault();
          host.setPaused(!host.isPaused());
        } else if (k.key === 'r' || k.key === 'R') {
          loadPreset(activePreset);
        } else if (k.key === 'c' || k.key === 'C') {
          clearTrails();
        }
      },

      update(dt, elapsed) {
        if (width <= 0 || height <= 0 || bodyCount === 0) return;

        // Fade merger flash rings
        for (let f = 0; f < MAX_FLASHES; f++) {
          if (flashAlpha[f] > 0.01) {
            flashR[f] += dt * 95;
            flashAlpha[f] = Math.max(0, flashAlpha[f] - dt * 2.1);
          }
        }

        const simDt = clampFinite(dt, 0.001, 0.035, 0.016) * timeScale;
        const h = simDt / SUBSTEPS;
        const halfH = h * 0.5;

        // Symplectic Velocity-Verlet (Kick-Drift-Kick) sub-stepping
        for (let s = 0; s < SUBSTEPS; s++) {
          // Kick 1 & Drift
          for (let i = 0; i < bodyCount; i++) {
            if (!alive[i]) continue;
            vx[i] += ax[i] * halfH;
            vy[i] += ay[i] * halfH;
            x[i] += vx[i] * h;
            y[i] += vy[i] * h;
          }

          // Recompute forces at new positions
          computeAccelerations();

          // Kick 2
          for (let i = 0; i < bodyCount; i++) {
            if (!alive[i]) continue;
            vx[i] += ax[i] * halfH;
            vy[i] += ay[i] * halfH;
          }

          handleMergers();
        }

        // Record orbital trails & compute Center-of-Mass
        let comXSum = 0;
        let comYSum = 0;
        let massSum = 0;
        for (let i = 0; i < bodyCount; i++) {
          if (!alive[i]) continue;
          const base = i * TRAIL_LEN;
          trailX[base + trailHead[i]] = x[i];
          trailY[base + trailHead[i]] = y[i];
          trailHead[i] = (trailHead[i] + 1) % TRAIL_LEN;
          if (trailCount[i] < TRAIL_LEN) trailCount[i]++;

          comXSum += x[i] * mass[i];
          comYSum += y[i] * mass[i];
          massSum += mass[i];
        }

        if (comLock && massSum > 0) {
          const targetX = comXSum / massSum;
          const targetY = comYSum / massSum;
          camX += (targetX - camX) * 0.08;
          camY += (targetY - camY) * 0.08;
        }

        // Mechanical energy telemetry (throttled)
        if (elapsed - lastReadoutTime >= 0.2) {
          lastReadoutTime = elapsed;
          let kinetic = 0;
          let potential = 0;
          const gEff = BASE_G * gScale;
          const eps2 = softening * softening;
          for (let i = 0; i < bodyCount; i++) {
            if (!alive[i]) continue;
            kinetic += 0.5 * mass[i] * (vx[i] * vx[i] + vy[i] * vy[i]);
            for (let j = i + 1; j < bodyCount; j++) {
              if (!alive[j]) continue;
              const dist = Math.sqrt((x[j] - x[i]) ** 2 + (y[j] - y[i]) ** 2 + eps2);
              potential -= (gEff * mass[i] * mass[j]) / dist;
            }
          }
          totalEnergy = (kinetic + potential) / 10000;
          host.setReadout('energy', totalEnergy.toFixed(1), totalEnergy < 0 ? 'cyan' : 'pink');
        }
      },

      render(elapsed) {
        const ctx = host.ctx2d;
        if (!ctx || width <= 0 || height <= 0) return;

        ctx.fillStyle = '#040509';
        ctx.fillRect(0, 0, width, height);

        // World-aligned astronomical coordinate grid
        const stepWorld = 100;
        const stepScreen = stepWorld * zoom;
        if (stepScreen >= 18) {
          const offX = (width * 0.5 - camX * zoom) % stepScreen;
          const offY = (height * 0.5 - camY * zoom) % stepScreen;
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          for (let gx = offX; gx < width; gx += stepScreen) {
            ctx.moveTo(gx, 0);
            ctx.lineTo(gx, height);
          }
          for (let gy = offY; gy < height; gy += stepScreen) {
            ctx.moveTo(0, gy);
            ctx.lineTo(width, gy);
          }
          ctx.stroke();
        }

        // Orbital trails
        ctx.lineWidth = 1.6;
        for (let i = 0; i < bodyCount; i++) {
          if (!alive[i]) continue;
          const cnt = trailCount[i];
          if (cnt < 2) continue;
          const base = i * TRAIL_LEN;
          const start = (trailHead[i] - cnt + TRAIL_LEN) % TRAIL_LEN;
          ctx.strokeStyle = blackHole[i] ? '#ffe600' : BODY_COLORS[colorIdx[i]];
          ctx.globalAlpha = bodyCount > 30 ? 0.38 : 0.78;
          ctx.beginPath();
          for (let k = 0; k < cnt; k++) {
            const idx = base + ((start + k) % TRAIL_LEN);
            const sx = worldToScreenX(trailX[idx]);
            const sy = worldToScreenY(trailY[idx]);
            if (k === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.stroke();
        }
        ctx.globalAlpha = 1;

        // Merger flash shockwaves
        for (let f = 0; f < MAX_FLASHES; f++) {
          if (flashAlpha[f] <= 0.01) continue;
          ctx.strokeStyle = `rgba(255, 230, 0, ${flashAlpha[f].toFixed(2)})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(worldToScreenX(flashX[f]), worldToScreenY(flashY[f]), flashR[f] * zoom, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Draw celestial bodies
        for (let i = 0; i < bodyCount; i++) {
          if (!alive[i]) continue;
          const sx = worldToScreenX(x[i]);
          const sy = worldToScreenY(y[i]);
          if (sx < -40 || sx > width + 40 || sy < -40 || sy > height + 40) continue;
          const r = Math.max(2, radius[i] * zoom);

          if (blackHole[i]) {
            // Relativistic photon ring & event horizon
            ctx.strokeStyle = 'rgba(255, 230, 0, 0.85)';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(sx, sy, r * 1.45 + Math.sin(elapsed * 5 + i) * 1.2, 0, Math.PI * 2);
            ctx.stroke();

            ctx.strokeStyle = 'rgba(255, 42, 133, 0.45)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(sx, sy, r * 2.1, 0, Math.PI * 2);
            ctx.stroke();

            ctx.fillStyle = '#000000';
            ctx.beginPath();
            ctx.arc(sx, sy, r, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = BODY_COLORS[colorIdx[i]];
            ctx.beginPath();
            ctx.arc(sx, sy, r, 0, Math.PI * 2);
            ctx.fill();
          }

          if (showVectors) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(sx + vx[i] * 0.22 * zoom, sy + vy[i] * 0.22 * zoom);
            ctx.stroke();
          }
        }

        // Live Slingshot Launcher vector + 48-step orbital arc preview
        if (aiming && pointerSnapshot.down) {
          computeLaunchPreview();
          const sx0 = worldToScreenX(aimWorldX);
          const sy0 = worldToScreenY(aimWorldY);
          const sxPull = worldToScreenX(aimCurWorldX);
          const syPull = worldToScreenY(aimCurWorldY);

          ctx.save();
          // Predicted orbital arc
          ctx.strokeStyle = 'rgba(0, 240, 255, 0.78)';
          ctx.lineWidth = 1.6;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(sx0, sy0);
          for (let s = 0; s < PREVIEW_STEPS; s++) {
            ctx.lineTo(worldToScreenX(previewX[s]), worldToScreenY(previewY[s]));
          }
          ctx.stroke();

          // Pull-back sling cord
          ctx.setLineDash([]);
          ctx.strokeStyle = '#ff2a85';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(sx0, sy0);
          ctx.lineTo(sxPull, syPull);
          ctx.stroke();

          // Forward launch velocity arrow
          const vxArrow = sx0 + (sx0 - sxPull);
          const vyArrow = sy0 + (sy0 - syPull);
          ctx.strokeStyle = '#ffe600';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(sx0, sy0);
          ctx.lineTo(vxArrow, vyArrow);
          ctx.stroke();

          // Spawn ghost marker
          ctx.fillStyle = launchClass === 'blackhole' ? '#000000' : '#ffe600';
          ctx.strokeStyle = '#ffe600';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(sx0, sy0, launchClass === 'blackhole' ? 9 : launchClass === 'star' ? 7 : 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      },

      dispose() {
        clearBodies();
      },
    };
  },
};

export default gravityNbodyPlugin;
