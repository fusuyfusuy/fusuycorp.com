/**
 * Greenroom Flagship Canvas2D Lab — Boids Flocking Dynamics & Swarm Ecology.
 * Ground-up pure TypedArray Struct-of-Arrays (SoA) implementation on the Greenroom Engine:
 * - O(N) spatial hash grid (zero per-frame heap allocations)
 * - Craig Reynolds (1987) Separation, Alignment, Cohesion steering
 * - Interactive pointer tools (Food, Predator, Scatter, Obstacles)
 * - 5 Plus Mode Regimes: Starlings (k=7 topological), Hawk Hunt (3-species),
 *   Abyssal Bioluminescence, Thermal Updrafts, and Multi-Biome Ecology
 * - Optional Nyquist-clamped WebAudio polarization chimes via host.audio
 */

import { clampFinite, warnOnce } from '../engine/diagnostics.ts';
import type { ControlSpec, PointerInput, SandboxHostApi, SandboxPlugin } from '../engine/types.ts';

type CursorTool = 'predator' | 'food' | 'scatter' | 'obstacle';
type BoidRegime = 'standard' | 'starlings' | 'hawkhunt' | 'abyssal' | 'thermal' | 'multibiome';

interface Obstacle {
  x: number;
  y: number;
  r: number;
}

const MAX_BOIDS = 650;
const CELL_SIZE = 56;
const PENTATONIC_HZ = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];

const SPECIES_COLORS = ['#00f0ff', '#ffe600', '#ff2a85'] as const;

class FlockBuffers {
  readonly x = new Float32Array(MAX_BOIDS);
  readonly y = new Float32Array(MAX_BOIDS);
  readonly px = new Float32Array(MAX_BOIDS);
  readonly py = new Float32Array(MAX_BOIDS);
  readonly vx = new Float32Array(MAX_BOIDS);
  readonly vy = new Float32Array(MAX_BOIDS);
  readonly ax = new Float32Array(MAX_BOIDS);
  readonly ay = new Float32Array(MAX_BOIDS);
  readonly species = new Uint8Array(MAX_BOIDS);
  readonly flare = new Float32Array(MAX_BOIDS);
  readonly next = new Int32Array(MAX_BOIDS);

  cols = 1;
  rows = 1;
  head = new Int32Array(1);

  ensureGrid(width: number, height: number): void {
    const nextCols = Math.max(1, Math.ceil(width / CELL_SIZE));
    const nextRows = Math.max(1, Math.ceil(height / CELL_SIZE));
    if (nextCols !== this.cols || nextRows !== this.rows) {
      this.cols = nextCols;
      this.rows = nextRows;
      this.head = new Int32Array(nextCols * nextRows);
    }
    this.head.fill(-1);
  }

  seed(count: number, width: number, height: number, regime: BoidRegime): void {
    const w = Math.max(200, width);
    const h = Math.max(200, height);
    for (let i = 0; i < count; i++) {
      const angle = (i / Math.max(1, count)) * Math.PI * 2 + Math.random() * 0.5;
      const radius = Math.min(w, h) * (0.12 + Math.random() * 0.32);
      const cx = w * 0.5 + Math.cos(angle) * radius;
      const cy = h * 0.5 + Math.sin(angle) * radius;
      this.x[i] = cx;
      this.y[i] = cy;
      this.px[i] = cx;
      this.py[i] = cy;
      const speed = 90 + Math.random() * 90;
      const dir = angle + Math.PI * 0.5 + (Math.random() - 0.5) * 0.8;
      this.vx[i] = Math.cos(dir) * speed;
      this.vy[i] = Math.sin(dir) * speed;
      this.ax[i] = 0;
      this.ay[i] = 0;
      this.flare[i] = 0;

      if (regime === 'hawkhunt') {
        this.species[i] = i < 6 ? 2 : i < 24 ? 1 : 0; // 2=Hawk, 1=Falcon Guardian, 0=Prey
      } else if (regime === 'multibiome') {
        this.species[i] = i % 3;
      } else {
        this.species[i] = 0;
      }
    }
  }
}

const BOIDS_CONTROLS: readonly ControlSpec[] = [
  {
    kind: 'readout',
    id: 'telemetry',
    columns: 3,
    items: [
      { id: 'count', label: { tr: 'SÜRÜ', en: 'FLOCK' }, value: '240', tone: 'yellow' },
      { id: 'order', label: { tr: 'UYUM (C)', en: 'ORDER (C)' }, value: '0.00', tone: 'cyan' },
      { id: 'regimeBadge', label: { tr: 'REJİM', en: 'REGIME' }, value: 'STD', tone: 'lime' },
    ],
  },
  {
    kind: 'preset',
    id: 'preset',
    label: { tr: 'SÜRÜ PRESETLERİ', en: 'FLOCK PRESETS' },
    activeId: 'classic',
    columns: 2,
    options: [
      { id: 'classic', label: { tr: 'KLASİK SÜRÜ', en: 'CLASSIC FLOCK' } },
      { id: 'school', label: { tr: 'SIKI BALIK', en: 'TIGHT SCHOOL' } },
      { id: 'chaos', label: { tr: 'KAOTİK SÜRÜ', en: 'CHAOTIC SWARM' } },
      { id: 'hunt', label: { tr: 'YIRTICI AV', en: 'PREDATOR HUNT' } },
    ],
  },
  {
    kind: 'select',
    id: 'tool',
    label: { tr: 'İMLEÇ ARACI', en: 'POINTER TOOL' },
    value: 'predator',
    options: [
      { value: 'predator', label: { tr: '🦅 Yırtıcı (Kaçış)', en: '🦅 Predator (Flee)' } },
      { value: 'food', label: { tr: '✨ Yem (Çekim)', en: '✨ Food (Attract)' } },
      { value: 'scatter', label: { tr: '💥 Şok Dalgası', en: '💥 Radial Scatter' } },
      { value: 'obstacle', label: { tr: '🧱 Engel Yerleştir', en: '🧱 Place Obstacle' } },
    ],
  },
  {
    kind: 'select',
    id: 'regime',
    label: { tr: '⚡ PLUS EKOLOJİ REJİMİ', en: '⚡ PLUS ECOLOGY REGIME' },
    value: 'starlings',
    plusOnly: true,
    options: [
      { value: 'starlings', label: { tr: 'Sığırcık Girdabı (k=7)', en: 'Starling Murmuration (k=7)' } },
      { value: 'hawkhunt', label: { tr: '3-Türlü Şahin Avı', en: '3-Species Hawk Hunt' } },
      { value: 'abyssal', label: { tr: 'Derin Deniz Biyolüminesans', en: 'Abyssal Bioluminescence' } },
      { value: 'thermal', label: { tr: 'Termal Rüzgar Bacaları', en: 'Thermal Updrafts' } },
      { value: 'multibiome', label: { tr: '3-Türlü Koloni Rekabeti', en: '3-Species Colony War' } },
    ],
  },
  {
    kind: 'slider',
    id: 'boidCount',
    label: { tr: 'AJAN SAYISI', en: 'BOID COUNT' },
    min: 40,
    max: 600,
    step: 10,
    value: 240,
  },
  {
    kind: 'slider',
    id: 'separation',
    label: { tr: 'AYRILMA (SEP)', en: 'SEPARATION' },
    min: 0,
    max: 3.5,
    step: 0.1,
    value: 1.6,
  },
  {
    kind: 'slider',
    id: 'alignment',
    label: { tr: 'HİZALANMA (ALI)', en: 'ALIGNMENT' },
    min: 0,
    max: 3.5,
    step: 0.1,
    value: 1.2,
  },
  {
    kind: 'slider',
    id: 'cohesion',
    label: { tr: 'BÜTÜNLEŞME (COH)', en: 'COHESION' },
    min: 0,
    max: 3.5,
    step: 0.1,
    value: 1.0,
  },
  {
    kind: 'slider',
    id: 'maxSpeed',
    label: { tr: 'MAKS HIZ', en: 'MAX SPEED' },
    min: 80,
    max: 360,
    step: 10,
    value: 190,
  },
  {
    kind: 'toggle',
    id: 'trails',
    label: { tr: 'HAREKET İZLERİ', en: 'MOTION TRAILS' },
    value: true,
  },
  {
    kind: 'button',
    id: 'clearObstacles',
    label: { tr: '🧱 ENGELLERİ TEMİZLE', en: '🧱 CLEAR OBSTACLES' },
    variant: 'default',
  },
];

const boidsPlugin: SandboxPlugin = {
  slug: 'boids',
  backend: 'canvas2d',
  hudTitle: { tr: 'BOIDS SÜRÜ HUD', en: 'BOIDS FLOCK HUD' },
  tip: {
    tr: '💡 İPUCU: Tuvalde sürükleyerek sürüyü yönlendirin; Space duraklatır, Tab HUD’ı gizler.',
    en: '💡 TIP: Drag across the canvas to steer or scatter the flock; Space pauses, Tab toggles HUD.',
  },
  accentColor: '#a3e635',
  controls: BOIDS_CONTROLS,
  cursor: 'crosshair',
  maxDpr: 2,
  maxDt: 0.05,
  showTransport: true,
  showAudioToggle: true,

  create(host: SandboxHostApi) {
    const flock = new FlockBuffers();
    const obstacles: Obstacle[] = [];

    let width = Math.max(320, host.getSize().width || 800);
    let height = Math.max(240, host.getSize().height || 600);
    let boidCount = 240;
    let sepWeight = 1.6;
    let aliWeight = 1.2;
    let cohWeight = 1.0;
    let maxSpeed = 190;
    let perception = 54;
    let desiredSep = 22;
    let trails = true;
    let tool: CursorTool = 'predator';
    let plusRegime: Exclude<BoidRegime, 'standard'> = 'starlings';
    let activeRegime: BoidRegime = host.isPlus() ? plusRegime : 'standard';

    let lastChimeTime = 0;
    let lastReadoutTime = 0;
    let polarization = 0;
    let pointerSnapshot: PointerInput = { ...host.getPointer() };

    const kDist = new Float32Array(7);
    const kIdx = new Int32Array(7);

    function activeRegimeTag(r: BoidRegime): string {
      switch (r) {
        case 'starlings':
          return 'K=7';
        case 'hawkhunt':
          return 'HAWK';
        case 'abyssal':
          return 'ABYSS';
        case 'thermal':
          return 'WIND';
        case 'multibiome':
          return 'BIOME';
        default:
          return 'STD';
      }
    }

    function reseed(): void {
      flock.seed(MAX_BOIDS, width, height, activeRegime);
      host.setReadout('count', String(boidCount), 'yellow');
      host.setReadout('regimeBadge', activeRegimeTag(activeRegime), host.isPlus() ? 'pink' : 'lime');
    }

    function triggerChime(normPitch: number, gainPeak = 0.06): void {
      if (!host.audio.isUnlocked || host.audio.isMuted || !host.audio.ctx || !host.audio.masterGain) {
        return;
      }
      const ctx = host.audio.ctx;
      const now = ctx.currentTime;
      if (now - lastChimeTime < 0.14) return;
      lastChimeTime = now;

      const idx = Math.min(
        PENTATONIC_HZ.length - 1,
        Math.max(0, Math.floor(clampFinite(normPitch, 0, 0.999, 0.5) * PENTATONIC_HZ.length))
      );
      const osc = host.audio.createOscillator('triangle', PENTATONIC_HZ[idx]);
      if (!osc) return;

      const env = host.audio.trackNode(ctx.createGain());
      env.gain.setValueAtTime(0.0001, now);
      env.gain.exponentialRampToValueAtTime(clampFinite(gainPeak, 0.005, 0.15, 0.05), now + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

      osc.connect(env);
      env.connect(host.audio.masterGain);
      osc.onended = () => {
        try {
          osc.disconnect();
          env.disconnect();
        } catch (err) {
          warnOnce('boids-chime-end', 'Chime node disconnect failed onended', err);
        }
        host.audio.untrackNode(osc);
        host.audio.untrackNode(env);
      };
      osc.start(now);
      osc.stop(now + 0.3);
    }

    function applyPreset(presetId: string): void {
      if (presetId === 'classic') {
        boidCount = host.isPlus() ? 420 : 240;
        sepWeight = 1.6;
        aliWeight = 1.2;
        cohWeight = 1.0;
        maxSpeed = 190;
        tool = 'predator';
      } else if (presetId === 'school') {
        boidCount = host.isPlus() ? 480 : 300;
        sepWeight = 1.1;
        aliWeight = 2.4;
        cohWeight = 2.1;
        maxSpeed = 220;
        tool = 'food';
      } else if (presetId === 'chaos') {
        boidCount = host.isPlus() ? 520 : 320;
        sepWeight = 2.9;
        aliWeight = 0.4;
        cohWeight = 0.5;
        maxSpeed = 300;
        tool = 'scatter';
      } else if (presetId === 'hunt') {
        boidCount = host.isPlus() ? 460 : 260;
        sepWeight = 1.9;
        aliWeight = 1.5;
        cohWeight = 1.4;
        maxSpeed = 240;
        tool = 'predator';
        if (host.isPlus()) {
          plusRegime = 'hawkhunt';
          activeRegime = 'hawkhunt';
          host.setParam('regime', 'hawkhunt');
          reseed();
        }
      }
      host.setParam('boidCount', boidCount);
      host.setParam('separation', sepWeight);
      host.setParam('alignment', aliWeight);
      host.setParam('cohesion', cohWeight);
      host.setParam('maxSpeed', maxSpeed);
      host.setParam('tool', tool);
      host.setReadout('count', String(boidCount), 'yellow');
    }

    reseed();

    return {
      resize(next) {
        if (next.width > 0 && next.height > 0) {
          const wasUnset = width <= 0 || height <= 0;
          width = next.width;
          height = next.height;
          if (wasUnset) reseed();
        }
      },

      onControl(id, value) {
        switch (id) {
          case 'boidCount':
            boidCount = Math.round(clampFinite(value, 40, MAX_BOIDS, 240));
            host.setReadout('count', String(boidCount), 'yellow');
            break;
          case 'separation':
            sepWeight = clampFinite(value, 0, 3.5, 1.6);
            break;
          case 'alignment':
            aliWeight = clampFinite(value, 0, 3.5, 1.2);
            break;
          case 'cohesion':
            cohWeight = clampFinite(value, 0, 3.5, 1.0);
            break;
          case 'maxSpeed':
            maxSpeed = clampFinite(value, 80, 360, 190);
            break;
          case 'trails':
            trails = Boolean(value);
            break;
          case 'tool': {
            const rawTool = String(value);
            if (rawTool === 'predator' || rawTool === 'food' || rawTool === 'scatter' || rawTool === 'obstacle') {
              tool = rawTool;
            }
            break;
          }
          case 'regime': {
            const rawRegime = String(value);
            if (
              rawRegime === 'starlings' ||
              rawRegime === 'hawkhunt' ||
              rawRegime === 'abyssal' ||
              rawRegime === 'thermal' ||
              rawRegime === 'multibiome'
            ) {
              plusRegime = rawRegime;
              if (host.isPlus()) {
                activeRegime = plusRegime;
                reseed();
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
        if (id === 'clearObstacles') {
          obstacles.length = 0;
        }
      },

      onReset() {
        obstacles.length = 0;
        reseed();
      },

      onPlusChange(active) {
        activeRegime = active ? plusRegime : 'standard';
        boidCount = active ? Math.max(boidCount, 420) : Math.min(boidCount, 300);
        host.setParam('boidCount', boidCount);
        host.setStatus(active ? 'PLUS' : 'LIVE', active ? 'pink' : 'cyan');
        reseed();
      },

      onPointerDown(p) {
        pointerSnapshot = p;
        if (tool === 'obstacle') {
          if (obstacles.length >= 16) obstacles.shift();
          obstacles.push({ x: p.x, y: p.y, r: 28 });
          triggerChime(p.u, 0.07);
        } else if (tool === 'scatter') {
          triggerChime(1 - p.v, 0.08);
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

      onKeyDown(k) {
        if (k.code === 'Space') {
          k.preventDefault();
          host.setPaused(!host.isPaused());
        } else if (k.key === 'r' || k.key === 'R') {
          obstacles.length = 0;
          reseed();
        } else if (k.key === 'c' || k.key === 'C') {
          obstacles.length = 0;
        }
      },

      update(dt, elapsed) {
        const n = Math.min(boidCount, MAX_BOIDS);
        if (width <= 0 || height <= 0 || n <= 0) return;

        flock.ensureGrid(width, height);
        const { x, y, px, py, vx, vy, ax, ay, species, flare, head, next, cols, rows } = flock;

        // Build spatial hash linked list in O(N)
        for (let i = 0; i < n; i++) {
          const cx = Math.min(cols - 1, Math.max(0, Math.floor(x[i] / CELL_SIZE)));
          const cy = Math.min(rows - 1, Math.max(0, Math.floor(y[i] / CELL_SIZE)));
          const cell = cy * cols + cx;
          next[i] = head[cell];
          head[cell] = i;
        }

        const percSq = perception * perception;
        const sepSq = desiredSep * desiredSep;
        const maxForce = maxSpeed * 2.4;
        const margin = 40;
        const useTopoK7 = activeRegime === 'starlings';

        let sumVx = 0;
        let sumVy = 0;
        let sumSpeed = 0;

        for (let i = 0; i < n; i++) {
          const xi = x[i];
          const yi = y[i];
          const vxi = vx[i];
          const vyi = vy[i];
          const spi = species[i];

          let sepX = 0;
          let sepY = 0;
          let sepCount = 0;
          let aliX = 0;
          let aliY = 0;
          let cohX = 0;
          let cohY = 0;
          let neiCount = 0;
          let fleeX = 0;
          let fleeY = 0;
          let chaseX = 0;
          let chaseY = 0;
          let closestPreySq = 180 * 180;

          if (useTopoK7) {
            kDist.fill(1e12);
            kIdx.fill(-1);
          }

          const gcx = Math.min(cols - 1, Math.max(0, Math.floor(xi / CELL_SIZE)));
          const gcy = Math.min(rows - 1, Math.max(0, Math.floor(yi / CELL_SIZE)));

          for (let oy = -1; oy <= 1; oy++) {
            const ny = gcy + oy;
            if (ny < 0 || ny >= rows) continue;
            const rowOff = ny * cols;
            for (let ox = -1; ox <= 1; ox++) {
              const nx = gcx + ox;
              if (nx < 0 || nx >= cols) continue;
              let j = head[rowOff + nx];
              while (j !== -1) {
                if (j !== i) {
                  const dx = xi - x[j];
                  const dy = yi - y[j];
                  const d2 = dx * dx + dy * dy;

                  if (useTopoK7) {
                    if (d2 > 0.001 && d2 < kDist[6]) {
                      let pos = 6;
                      while (pos > 0 && d2 < kDist[pos - 1]) {
                        kDist[pos] = kDist[pos - 1];
                        kIdx[pos] = kIdx[pos - 1];
                        pos--;
                      }
                      kDist[pos] = d2;
                      kIdx[pos] = j;
                    }
                  } else if (d2 > 0.001 && d2 < percSq) {
                    const spj = species[j];
                    if (activeRegime === 'hawkhunt') {
                      if (spi === 0 && spj === 2) {
                        const inv = 1 / Math.sqrt(d2);
                        fleeX += dx * inv * 2.5;
                        fleeY += dy * inv * 2.5;
                      } else if (spi === 2 && spj === 0 && d2 < closestPreySq) {
                        closestPreySq = d2;
                        chaseX = x[j] - xi;
                        chaseY = y[j] - yi;
                      } else if (spi === 1 && spj === 2) {
                        chaseX += x[j] - xi;
                        chaseY += y[j] - yi;
                      }
                    }

                    const sameSpecies = activeRegime !== 'multibiome' || spi === spj;
                    if (d2 < sepSq || !sameSpecies) {
                      const invD = 1 / (Math.sqrt(d2) + 0.01);
                      const repelBoost = sameSpecies ? 1 : 1.6;
                      sepX += dx * invD * repelBoost;
                      sepY += dy * invD * repelBoost;
                      sepCount++;
                    }
                    if (sameSpecies && (activeRegime !== 'hawkhunt' || spi === spj)) {
                      aliX += vx[j];
                      aliY += vy[j];
                      cohX += x[j];
                      cohY += y[j];
                      neiCount++;
                    }
                  }
                }
                j = next[j];
              }
            }
          }

          if (useTopoK7) {
            for (let k = 0; k < 7; k++) {
              const j = kIdx[k];
              if (j === -1) break;
              const d2 = kDist[k];
              if (d2 < sepSq) {
                const invD = 1 / (Math.sqrt(d2) + 0.01);
                sepX += (xi - x[j]) * invD;
                sepY += (yi - y[j]) * invD;
                sepCount++;
              }
              aliX += vx[j];
              aliY += vy[j];
              cohX += x[j];
              cohY += y[j];
              neiCount++;
            }
          }

          let fx = 0;
          let fy = 0;

          if (sepCount > 0) {
            const len = Math.hypot(sepX, sepY) || 1;
            fx += ((sepX / len) * maxSpeed - vxi) * sepWeight;
            fy += ((sepY / len) * maxSpeed - vyi) * sepWeight;
          }

          if (neiCount > 0) {
            const aLen = Math.hypot(aliX, aliY) || 1;
            fx += ((aliX / aLen) * maxSpeed - vxi) * aliWeight;
            fy += ((aliY / aLen) * maxSpeed - vyi) * aliWeight;

            const tx = cohX / neiCount - xi;
            const ty = cohY / neiCount - yi;
            const cLen = Math.hypot(tx, ty) || 1;
            fx += ((tx / cLen) * maxSpeed - vxi) * cohWeight;
            fy += ((ty / cLen) * maxSpeed - vyi) * cohWeight;
          }

          if (fleeX !== 0 || fleeY !== 0) {
            fx += fleeX * maxSpeed * 1.4;
            fy += fleeY * maxSpeed * 1.4;
          }
          if (chaseX !== 0 || chaseY !== 0) {
            const chLen = Math.hypot(chaseX, chaseY) || 1;
            fx += (chaseX / chLen) * maxSpeed * 2.1;
            fy += (chaseY / chLen) * maxSpeed * 2.1;
          }

          // Regime-specific environmental fields
          if (activeRegime === 'starlings') {
            const cx = width * 0.5 + Math.cos(elapsed * 0.55) * width * 0.16;
            const cy = height * 0.5 + Math.sin(elapsed * 0.7) * height * 0.14;
            const dx = cx - xi;
            const dy = cy - yi;
            fx += dx * 0.45 - dy * 0.25;
            fy += dy * 0.45 + dx * 0.25;
          } else if (activeRegime === 'thermal') {
            const chimney1X = width * 0.3;
            const chimney2X = width * 0.72;
            const d1 = Math.abs(xi - chimney1X);
            const d2 = Math.abs(xi - chimney2X);
            const lift = Math.exp(-(d1 * d1) / 4800) + Math.exp(-(d2 * d2) / 4800);
            fx += Math.sin(yi * 0.015 + elapsed * 1.5) * 95;
            fy += -lift * 260 + 35;
          } else if (activeRegime === 'abyssal') {
            fx += Math.cos(yi * 0.01 + elapsed * 0.8) * 35;
            fy += Math.sin(xi * 0.01 + elapsed * 0.6) * 35;
          }

          // Interactive pointer forces
          if (pointerSnapshot.inside && (pointerSnapshot.down || tool !== 'obstacle')) {
            const dx = xi - pointerSnapshot.x;
            const dy = yi - pointerSnapshot.y;
            const d2 = dx * dx + dy * dy;
            const activeRadius = pointerSnapshot.down ? 175 : 110;
            if (d2 > 1 && d2 < activeRadius * activeRadius) {
              const dist = Math.sqrt(d2);
              const falloff = 1 - dist / activeRadius;
              if (tool === 'predator') {
                const power = pointerSnapshot.down ? 950 : 460;
                fx += (dx / dist) * power * falloff;
                fy += (dy / dist) * power * falloff;
              } else if (tool === 'food') {
                const power = pointerSnapshot.down ? 640 : 280;
                fx -= (dx / dist) * power * falloff;
                fy -= (dy / dist) * power * falloff;
              } else if (tool === 'scatter' && pointerSnapshot.down) {
                fx += (dx / dist) * 1450 * falloff;
                fy += (dy / dist) * 1450 * falloff;
              }
            }
          }

          // Obstacle avoidance
          for (let o = 0; o < obstacles.length; o++) {
            const obs = obstacles[o];
            const dx = xi - obs.x;
            const dy = yi - obs.y;
            const avoidR = obs.r + 30;
            const d2 = dx * dx + dy * dy;
            if (d2 > 0.01 && d2 < avoidR * avoidR) {
              const dist = Math.sqrt(d2);
              const push = ((avoidR - dist) / avoidR) * 1200;
              fx += (dx / dist) * push;
              fy += (dy / dist) * push;
            }
          }

          // Soft arena boundary turn-back
          if (xi < margin) fx += (margin - xi) * 14;
          else if (xi > width - margin) fx -= (xi - (width - margin)) * 14;
          if (yi < margin) fy += (margin - yi) * 14;
          else if (yi > height - margin) fy -= (yi - (height - margin)) * 14;

          // Clamp steering force
          const fMag = Math.hypot(fx, fy);
          if (fMag > maxForce) {
            const s = maxForce / fMag;
            fx *= s;
            fy *= s;
          }

          ax[i] = fx;
          ay[i] = fy;
        }

        // Integrate velocities & positions
        const speedLimit = activeRegime === 'abyssal' ? maxSpeed * 0.75 : maxSpeed;
        for (let i = 0; i < n; i++) {
          px[i] = x[i];
          py[i] = y[i];

          const oldAngle = Math.atan2(vy[i], vx[i]);
          let nvx = vx[i] + ax[i] * dt;
          let nvy = vy[i] + ay[i] * dt;

          const limit = activeRegime === 'hawkhunt' && species[i] === 2 ? speedLimit * 1.25 : speedLimit;
          const minSpeed = limit * 0.35;
          const sp = Math.hypot(nvx, nvy) || 1;
          if (sp > limit) {
            nvx = (nvx / sp) * limit;
            nvy = (nvy / sp) * limit;
          } else if (sp < minSpeed) {
            nvx = (nvx / sp) * minSpeed;
            nvy = (nvy / sp) * minSpeed;
          }

          vx[i] = nvx;
          vy[i] = nvy;
          x[i] = clampFinite(x[i] + nvx * dt, 2, width - 2, width * 0.5);
          y[i] = clampFinite(y[i] + nvy * dt, 2, height - 2, height * 0.5);

          const newAngle = Math.atan2(nvy, nvx);
          let dAng = Math.abs(newAngle - oldAngle);
          if (dAng > Math.PI) dAng = Math.PI * 2 - dAng;
          flare[i] = Math.min(1, flare[i] * 0.92 + dAng * 2.2);

          sumVx += nvx;
          sumVy += nvy;
          sumSpeed += Math.hypot(nvx, nvy);
        }

        polarization = sumSpeed > 0.001 ? Math.hypot(sumVx, sumVy) / sumSpeed : 0;

        if (elapsed - lastReadoutTime >= 0.2) {
          lastReadoutTime = elapsed;
          host.setReadout('order', polarization.toFixed(2), polarization > 0.72 ? 'lime' : 'cyan');
          if (polarization > 0.85 && Math.random() < 0.25) {
            triggerChime(polarization, 0.035);
          }
        }
      },

      render(elapsed) {
        const ctx = host.ctx2d;
        if (!ctx || width <= 0 || height <= 0) return;

        // Crisp dark stage with optional trail fade
        if (trails) {
          ctx.fillStyle = activeRegime === 'abyssal' ? 'rgba(3, 8, 18, 0.18)' : 'rgba(5, 6, 8, 0.24)';
          ctx.fillRect(0, 0, width, height);
        } else {
          ctx.fillStyle = activeRegime === 'abyssal' ? '#030812' : '#050608';
          ctx.fillRect(0, 0, width, height);
        }

        // Subtle technical grid backdrop
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let gx = 48; gx < width; gx += 48) {
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, height);
        }
        for (let gy = 48; gy < height; gy += 48) {
          ctx.moveTo(0, gy);
          ctx.lineTo(width, gy);
        }
        ctx.stroke();

        // Thermal updraft chimneys overlay
        if (activeRegime === 'thermal') {
          for (const cx of [width * 0.3, width * 0.72]) {
            const grad = ctx.createLinearGradient(cx - 50, 0, cx + 50, 0);
            grad.addColorStop(0, 'rgba(255, 230, 0, 0)');
            grad.addColorStop(0.5, 'rgba(255, 230, 0, 0.08)');
            grad.addColorStop(1, 'rgba(255, 230, 0, 0)');
            ctx.fillStyle = grad;
            ctx.fillRect(cx - 50, 0, 100, height);
          }
        }

        // Obstacles
        for (const obs of obstacles) {
          ctx.fillStyle = '#18181b';
          ctx.strokeStyle = '#ffe600';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(obs.x, obs.y, obs.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // Pointer influence ring
        if (pointerSnapshot.inside) {
          const ringR = pointerSnapshot.down ? 120 : 64;
          ctx.save();
          ctx.strokeStyle =
            tool === 'predator'
              ? 'rgba(255, 42, 133, 0.65)'
              : tool === 'food'
                ? 'rgba(16, 185, 129, 0.7)'
                : tool === 'scatter'
                  ? 'rgba(255, 230, 0, 0.75)'
                  : 'rgba(0, 240, 255, 0.6)';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.arc(pointerSnapshot.x, pointerSnapshot.y, ringR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Draw boids as directional brutalist chevrons
        const n = Math.min(boidCount, MAX_BOIDS);
        const { x, y, vx, vy, species, flare } = flock;

        for (let i = 0; i < n; i++) {
          const xi = x[i];
          const yi = y[i];
          const vxi = vx[i];
          const vyi = vy[i];
          const sp = Math.hypot(vxi, vyi) || 1;
          const dirX = vxi / sp;
          const dirY = vyi / sp;
          const perpX = -dirY;
          const perpY = dirX;

          const isHawk = activeRegime === 'hawkhunt' && species[i] === 2;
          const size = isHawk ? 10 : 6;
          const wing = isHawk ? 5.5 : 3.2;

          if (activeRegime === 'abyssal') {
            const glow = Math.min(1, flare[i]);
            const r = Math.round(16 + glow * 239);
            const g = Math.round(210 - glow * 140);
            const b = Math.round(255);
            ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
          } else if (activeRegime === 'starlings') {
            const bank = 0.55 + 0.45 * Math.sin(elapsed * 2 + i * 0.13);
            ctx.fillStyle = `rgba(226, 232, 240, ${bank.toFixed(2)})`;
          } else if (activeRegime === 'hawkhunt' || activeRegime === 'multibiome') {
            ctx.fillStyle = SPECIES_COLORS[species[i] % 3];
          } else {
            ctx.fillStyle = sp > maxSpeed * 0.85 ? '#ffe600' : '#00f0ff';
          }

          ctx.beginPath();
          ctx.moveTo(xi + dirX * size, yi + dirY * size);
          ctx.lineTo(xi - dirX * size * 0.65 + perpX * wing, yi - dirY * size * 0.65 + perpY * wing);
          ctx.lineTo(xi - dirX * size * 0.25, yi - dirY * size * 0.25);
          ctx.lineTo(xi - dirX * size * 0.65 - perpX * wing, yi - dirY * size * 0.65 - perpY * wing);
          ctx.closePath();
          ctx.fill();
        }
      },

      dispose() {
        obstacles.length = 0;
      },
    };
  },
};

export default boidsPlugin;
