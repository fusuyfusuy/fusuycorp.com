/**
 * Greenroom Automata Lab — Physarum Slime Mold Multi-Species Transport Network.
 * Ground-up pure TypedArray implementation of Jeff Jones (2010) chemotaxis model:
 * - Up to 50,000 Struct-of-Arrays (SoA) agents (zero per-frame heap allocations)
 * - Up to 3 interacting slime mold species with own-trail attraction & cross-species repulsion
 * - Fast 320x200 3x3 box-filter diffusion + exponential decay trail maps
 * - Interactive food attractors, toxic repellers, agent bursts, and Tokyo Rail Network preset
 * - Direct Uint32Array ImageData blitting with 4 curated trail palettes
 */

import { clampFinite } from '../engine/diagnostics.ts';
import type {
  AuxCanvasHandle,
  ControlSpec,
  PointerInput,
  SandboxHostApi,
  SandboxPlugin,
} from '../engine/types.ts';

type CursorTool = 'attract' | 'repel' | 'spawn';
type PaletteId = 'biolum' | 'amber' | 'cyber' | 'xray';

interface FieldNode {
  x: number; // grid coords [0..MAP_W)
  y: number; // grid coords [0..MAP_H)
  kind: 'food' | 'repel';
  radius: number;
}

const MAP_W = 320;
const MAP_H = 200;
const MAP_N = MAP_W * MAP_H;
const MAX_AGENTS = 50_000;
const MAX_NODES = 18;
const TWO_PI = Math.PI * 2;

function packRGBA(r: number, g: number, b: number, a = 255): number {
  return ((a & 255) << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255);
}

function buildSingleSpeciesLUT(palette: PaletteId): Uint32Array {
  const lut = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    if (palette === 'biolum') {
      const r = Math.round(5 + 160 * Math.pow(t, 1.4));
      const g = Math.round(9 + 246 * Math.pow(t, 0.72));
      const b = Math.round(12 + 125 * Math.pow(t, 1.8) + 40 * Math.sin(t * Math.PI));
      lut[i] = packRGBA(Math.min(255, r), Math.min(255, g), Math.min(255, b));
    } else if (palette === 'amber') {
      const r = Math.round(8 + 247 * Math.pow(t, 0.65));
      const g = Math.round(6 + 225 * Math.pow(t, 1.15));
      const b = Math.round(5 + 140 * Math.pow(t, 2.8));
      lut[i] = packRGBA(Math.min(255, r), Math.min(255, g), Math.min(255, b));
    } else if (palette === 'cyber') {
      const r = Math.round(7 + 248 * Math.pow(t, 1.85));
      const g = Math.round(9 + 235 * Math.sin(t * Math.PI * 0.85));
      const b = Math.round(18 + 237 * Math.pow(t, 0.7));
      lut[i] = packRGBA(Math.min(255, r), Math.min(255, g), Math.min(255, b));
    } else {
      // xray
      const v = Math.round(6 + 249 * Math.pow(t, 0.78));
      lut[i] = packRGBA(v, Math.min(255, Math.round(v * 1.02)), Math.min(255, Math.round(v * 1.06)));
    }
  }
  return lut;
}

const PHYSARUM_CONTROLS: readonly ControlSpec[] = [
  {
    kind: 'readout',
    id: 'telemetry',
    columns: 3,
    items: [
      { id: 'agents', label: { tr: 'AJAN', en: 'AGENTS' }, value: '30.0K', tone: 'lime' },
      { id: 'species', label: { tr: 'TÜR', en: 'SPECIES' }, value: '1', tone: 'cyan' },
      { id: 'nodes', label: { tr: 'DÜĞÜM', en: 'NODES' }, value: '0', tone: 'yellow' },
    ],
  },
  {
    kind: 'preset',
    id: 'preset',
    label: { tr: 'KOLONİ PRESETLERİ', en: 'COLONY PRESETS' },
    activeId: 'tokyo',
    columns: 2,
    options: [
      { id: 'tokyo', label: { tr: 'TOKYO AĞI', en: 'TOKYO RAIL' } },
      { id: 'vascular', label: { tr: 'DAMAR AĞI', en: 'VASCULAR WEB' } },
      { id: 'symbiosis', label: { tr: '3-TÜR SİMBİYOZ', en: '3-SPECIES' } },
      { id: 'coral', label: { tr: 'MERCAN LABİRENT', en: 'CORAL MAZE' } },
    ],
  },
  {
    kind: 'select',
    id: 'tool',
    label: { tr: 'İMLEÇ ARACI', en: 'POINTER TOOL' },
    value: 'attract',
    options: [
      { value: 'attract', label: { tr: '🍯 Besin Çekici Ekle', en: '🍯 Place Food Attractor' } },
      { value: 'repel', label: { tr: '☠️ İtici Bariyer Ekle', en: '☠️ Place Toxic Repeller' } },
      { value: 'spawn', label: { tr: '🦠 Ajan Püskürt', en: '🦠 Inject Agent Burst' } },
    ],
  },
  {
    kind: 'slider',
    id: 'agentCount',
    label: { tr: 'AJAN SAYISI', en: 'AGENT COUNT' },
    min: 20000,
    max: MAX_AGENTS,
    step: 2500,
    value: 30000,
    format: (v) => `${(v / 1000).toFixed(1)}K`,
  },
  {
    kind: 'slider',
    id: 'speciesCount',
    label: { tr: 'TÜR SAYISI', en: 'SPECIES COUNT' },
    min: 1,
    max: 3,
    step: 1,
    value: 1,
  },
  {
    kind: 'slider',
    id: 'senseAngle',
    label: { tr: 'SENSÖR AÇISI (°)', en: 'SENSE ANGLE (°)' },
    min: 10,
    max: 90,
    step: 1,
    value: 32,
    unit: '°',
  },
  {
    kind: 'slider',
    id: 'senseDist',
    label: { tr: 'SENSÖR MESAFESİ', en: 'SENSE DISTANCE' },
    min: 3,
    max: 28,
    step: 1,
    value: 11,
  },
  {
    kind: 'slider',
    id: 'turnAngle',
    label: { tr: 'DÖNÜŞ AÇISI (°)', en: 'TURN ANGLE (°)' },
    min: 10,
    max: 90,
    step: 1,
    value: 36,
    unit: '°',
  },
  {
    kind: 'slider',
    id: 'decay',
    label: { tr: 'İZ SÖNÜMÜ', en: 'TRAIL DECAY' },
    min: 0.85,
    max: 0.99,
    step: 0.005,
    value: 0.955,
    precision: 3,
  },
  {
    kind: 'select',
    id: 'palette',
    label: { tr: 'İZ PALETİ', en: 'TRAIL PALETTE' },
    value: 'biolum',
    options: [
      { value: 'biolum', label: { tr: 'Biyo-Yeşil', en: 'Bio-Lime' } },
      { value: 'amber', label: { tr: 'Altın Mantar', en: 'Golden Amber' } },
      { value: 'cyber', label: { tr: 'Siber Neon', en: 'Cyber Neon' } },
      { value: 'xray', label: { tr: 'Klinik X-Ray', en: 'Clinical X-Ray' } },
    ],
  },
  {
    kind: 'button',
    id: 'clearNodes',
    label: { tr: '🧹 BESİN DÜĞÜMLERİNİ SİL', en: '🧹 CLEAR NODES' },
    variant: 'default',
  },
];

const physarumPlugin: SandboxPlugin = {
  slug: 'physarum',
  backend: 'canvas2d',
  hudTitle: { tr: 'PHYSARUM KOLONİ HUD', en: 'PHYSARUM COLONY HUD' },
  tip: {
    tr: '💡 İPUCU: Tuvale tıklayarak besin çekicisi veya itici bariyer yerleştirin; Space duraklatır.',
    en: '💡 TIP: Click canvas to place food attractors or repellers; drag to paint trail bursts.',
  },
  accentColor: '#a3e635',
  controls: PHYSARUM_CONTROLS,
  cursor: 'crosshair',
  maxDpr: 2,
  maxDt: 0.05,
  showTransport: true,
  showAudioToggle: false,

  create(host: SandboxHostApi) {
    // SoA agent buffers (preallocated for MAX_AGENTS)
    const ax = new Float32Array(MAX_AGENTS);
    const ay = new Float32Array(MAX_AGENTS);
    const angle = new Float32Array(MAX_AGENTS);
    const species = new Uint8Array(MAX_AGENTS);

    // 3 double-buffered species trail maps
    let trails: [Float32Array, Float32Array, Float32Array] = [
      new Float32Array(MAP_N),
      new Float32Array(MAP_N),
      new Float32Array(MAP_N),
    ];
    let nextTrails: [Float32Array, Float32Array, Float32Array] = [
      new Float32Array(MAP_N),
      new Float32Array(MAP_N),
      new Float32Array(MAP_N),
    ];

    const aux: AuxCanvasHandle | null = host.createAuxCanvas(MAP_W, MAP_H);
    const imgData: ImageData | null = aux ? aux.ctx.createImageData(MAP_W, MAP_H) : null;
    const pixels: Uint32Array | null = imgData ? new Uint32Array(imgData.data.buffer) : null;

    const nodes: FieldNode[] = [];

    let width = Math.max(0, host.getSize().width || 0);
    let height = Math.max(0, host.getSize().height || 0);

    let agentCount = 30_000;
    let speciesCount = 1;
    let senseAngleDeg = 32;
    let senseDist = 11;
    let turnAngleDeg = 36;
    let moveSpeed = 1.25;
    let decay = 0.955;
    let tool: CursorTool = 'attract';
    let paletteId: PaletteId = 'biolum';
    let singleLUT = buildSingleSpeciesLUT(paletteId);
    let pointer: PointerInput = { ...host.getPointer() };

    function updateReadouts(): void {
      host.setReadout('agents', `${(agentCount / 1000).toFixed(1)}K`, 'lime');
      host.setReadout('species', String(speciesCount), speciesCount > 1 ? 'pink' : 'cyan');
      host.setReadout('nodes', String(nodes.length), 'yellow');
    }

    function clearTrails(): void {
      trails[0].fill(0);
      trails[1].fill(0);
      trails[2].fill(0);
    }

    function seedAgents(pattern: 'ring' | 'center' | 'scatter'): void {
      clearTrails();
      const cx = MAP_W * 0.5;
      const cy = MAP_H * 0.5;
      const maxR = Math.min(MAP_W, MAP_H) * 0.38;

      for (let i = 0; i < MAX_AGENTS; i++) {
        const sp = i % speciesCount;
        species[i] = sp;

        if (pattern === 'center') {
          const theta = Math.random() * TWO_PI;
          const r = Math.sqrt(Math.random()) * 24;
          ax[i] = cx + Math.cos(theta) * r;
          ay[i] = cy + Math.sin(theta) * r;
          angle[i] = theta;
        } else if (pattern === 'ring') {
          const theta = Math.random() * TWO_PI;
          const r = maxR * (0.35 + Math.random() * 0.62);
          ax[i] = cx + Math.cos(theta) * r;
          ay[i] = cy + Math.sin(theta) * r;
          angle[i] = theta + Math.PI + (Math.random() - 0.5) * 0.6;
        } else {
          ax[i] = Math.random() * MAP_W;
          ay[i] = Math.random() * MAP_H;
          angle[i] = Math.random() * TWO_PI;
        }
      }
      updateReadouts();
    }

    function applyPreset(presetId: string): void {
      nodes.length = 0;
      if (presetId === 'tokyo') {
        speciesCount = 1;
        senseAngleDeg = 30;
        senseDist = 11;
        turnAngleDeg = 34;
        decay = 0.955;
        moveSpeed = 1.25;
        paletteId = 'biolum';
        singleLUT = buildSingleSpeciesLUT(paletteId);
        // Central Tokyo hub + surrounding satellite stations
        nodes.push({ x: MAP_W * 0.5, y: MAP_H * 0.5, kind: 'food', radius: 7 });
        const ringStations = 8;
        for (let k = 0; k < ringStations; k++) {
          const a = (k / ringStations) * TWO_PI + 0.2;
          const rx = MAP_W * 0.5 + Math.cos(a) * MAP_W * 0.33;
          const ry = MAP_H * 0.5 + Math.sin(a) * MAP_H * 0.34;
          nodes.push({ x: rx, y: ry, kind: 'food', radius: 5.5 });
        }
        seedAgents('ring');
      } else if (presetId === 'vascular') {
        speciesCount = 1;
        senseAngleDeg = 40;
        senseDist = 14;
        turnAngleDeg = 42;
        decay = 0.96;
        moveSpeed = 1.35;
        paletteId = 'amber';
        singleLUT = buildSingleSpeciesLUT(paletteId);
        seedAgents('scatter');
      } else if (presetId === 'symbiosis') {
        speciesCount = 3;
        senseAngleDeg = 34;
        senseDist = 12;
        turnAngleDeg = 38;
        decay = 0.95;
        moveSpeed = 1.2;
        paletteId = 'cyber';
        singleLUT = buildSingleSpeciesLUT(paletteId);
        seedAgents('ring');
      } else if (presetId === 'coral') {
        speciesCount = 2;
        senseAngleDeg = 68;
        senseDist = 7;
        turnAngleDeg = 72;
        decay = 0.94;
        moveSpeed = 1.1;
        paletteId = 'cyber';
        singleLUT = buildSingleSpeciesLUT(paletteId);
        seedAgents('center');
      } else {
        return;
      }

      host.setParam('speciesCount', speciesCount);
      host.setParam('senseAngle', senseAngleDeg);
      host.setParam('senseDist', senseDist);
      host.setParam('turnAngle', turnAngleDeg);
      host.setParam('decay', decay);
      host.setParam('palette', paletteId);
      updateReadouts();
    }

    function depositCircle(gx: number, gy: number, radius: number, amount: number, clearMode = false): void {
      const rInt = Math.ceil(radius);
      const rSq = radius * radius;
      for (let dy = -rInt; dy <= rInt; dy++) {
        const y = gy + dy;
        if (y < 0 || y >= MAP_H) continue;
        const rowOff = y * MAP_W;
        for (let dx = -rInt; dx <= rInt; dx++) {
          const x = gx + dx;
          if (x < 0 || x >= MAP_W) continue;
          const d2 = dx * dx + dy * dy;
          if (d2 <= rSq) {
            const idx = rowOff + x;
            const falloff = 1 - Math.sqrt(d2) / (radius + 0.001);
            for (let s = 0; s < speciesCount; s++) {
              if (clearMode) {
                trails[s][idx] *= 0.15;
              } else {
                const v = trails[s][idx] + amount * falloff;
                trails[s][idx] = v > 1.8 ? 1.8 : v;
              }
            }
          }
        }
      }
    }

    function spawnAgentBurst(gx: number, gy: number): void {
      const burst = 1400;
      const offset = Math.floor(Math.random() * Math.max(1, agentCount - burst));
      for (let i = 0; i < burst; i++) {
        const idx = (offset + i) % agentCount;
        const a = Math.random() * TWO_PI;
        const r = Math.random() * 8;
        ax[idx] = ((gx + Math.cos(a) * r) % MAP_W + MAP_W) % MAP_W;
        ay[idx] = ((gy + Math.sin(a) * r) % MAP_H + MAP_H) % MAP_H;
        angle[idx] = a;
      }
    }

    function sampleTrail(sp: number, sx: number, sy: number): number {
      const ix = ((sx | 0) % MAP_W + MAP_W) % MAP_W;
      const iy = ((sy | 0) % MAP_H + MAP_H) % MAP_H;
      const idx = iy * MAP_W + ix;
      if (speciesCount === 1) {
        return trails[0][idx];
      }
      let score = trails[sp][idx];
      for (let other = 0; other < speciesCount; other++) {
        if (other !== sp) score -= trails[other][idx] * 0.45;
      }
      return score;
    }

    function stepSimulation(): void {
      const n = Math.min(agentCount, MAX_AGENTS);
      const sa = (senseAngleDeg * Math.PI) / 180;
      const ra = (turnAngleDeg * Math.PI) / 180;
      const sd = senseDist;
      const step = moveSpeed;
      const depositAmt = 0.24;

      // 1. Apply persistent food attractors & repellers to trail field
      for (let k = 0; k < nodes.length; k++) {
        const node = nodes[k];
        if (node.kind === 'food') {
          depositCircle(Math.round(node.x), Math.round(node.y), node.radius, 0.42, false);
        } else {
          depositCircle(Math.round(node.x), Math.round(node.y), node.radius * 1.4, 0, true);
        }
      }

      // Live pointer drag interaction
      if (pointer.inside && pointer.down) {
        const pgx = Math.round(clampFinite(pointer.u, 0, 0.999, 0.5) * MAP_W);
        const pgy = Math.round(clampFinite(pointer.v, 0, 0.999, 0.5) * MAP_H);
        if (tool === 'attract') {
          depositCircle(pgx, pgy, 9, 0.55, false);
        } else if (tool === 'repel') {
          depositCircle(pgx, pgy, 13, 0, true);
        } else if (tool === 'spawn') {
          spawnAgentBurst(pgx, pgy);
        }
      }

      // 2. Sense -> Rotate -> Move -> Deposit for all active agents
      for (let i = 0; i < n; i++) {
        const x = ax[i];
        const y = ay[i];
        let h = angle[i];
        const sp = speciesCount === 1 ? 0 : species[i] % speciesCount;

        const wF = sampleTrail(sp, x + Math.cos(h) * sd, y + Math.sin(h) * sd);
        const wL = sampleTrail(sp, x + Math.cos(h - sa) * sd, y + Math.sin(h - sa) * sd);
        const wR = sampleTrail(sp, x + Math.cos(h + sa) * sd, y + Math.sin(h + sa) * sd);

        if (wF > wL && wF > wR) {
          // Keep heading
        } else if (wF < wL && wF < wR) {
          h += (Math.random() < 0.5 ? -ra : ra);
        } else if (wL > wR) {
          h -= ra;
        } else if (wR > wL) {
          h += ra;
        }

        // Mild repulsion from toxic repeller nodes
        for (let k = 0; k < nodes.length; k++) {
          const nd = nodes[k];
          if (nd.kind !== 'repel') continue;
          const dx = x - nd.x;
          const dy = y - nd.y;
          const rr = nd.radius * 2.2;
          if (dx * dx + dy * dy < rr * rr) {
            h = Math.atan2(dy, dx);
          }
        }

        let nx = x + Math.cos(h) * step;
        let ny = y + Math.sin(h) * step;

        // Toroidal wrap
        if (nx < 0) nx += MAP_W;
        else if (nx >= MAP_W) nx -= MAP_W;
        if (ny < 0) ny += MAP_H;
        else if (ny >= MAP_H) ny -= MAP_H;

        ax[i] = nx;
        ay[i] = ny;
        angle[i] = h;

        const idx = (ny | 0) * MAP_W + (nx | 0);
        const cur = trails[sp][idx] + depositAmt;
        trails[sp][idx] = cur > 1.6 ? 1.6 : cur;
      }

      // 3. Diffuse (3x3 box blur) + Decay on active species trail maps
      const decayFactor = decay * (1 / 9);
      for (let s = 0; s < speciesCount; s++) {
        const src = trails[s];
        const dst = nextTrails[s];

        for (let y = 0; y < MAP_H; y++) {
          const ym = (y === 0 ? MAP_H - 1 : y - 1) * MAP_W;
          const yc = y * MAP_W;
          const yp = (y === MAP_H - 1 ? 0 : y + 1) * MAP_W;

          for (let x = 0; x < MAP_W; x++) {
            const xm = x === 0 ? MAP_W - 1 : x - 1;
            const xp = x === MAP_W - 1 ? 0 : x + 1;
            const sum =
              src[ym + xm] + src[ym + x] + src[ym + xp] +
              src[yc + xm] + src[yc + x] + src[yc + xp] +
              src[yp + xm] + src[yp + x] + src[yp + xp];
            const val = sum * decayFactor;
            dst[yc + x] = val < 0.002 ? 0 : val;
          }
        }

        trails[s] = dst;
        nextTrails[s] = src;
      }
    }

    applyPreset('tokyo');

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
          case 'agentCount':
            agentCount = Math.round(clampFinite(value, 20000, MAX_AGENTS, 30000));
            updateReadouts();
            break;
          case 'speciesCount': {
            const nextSp = Math.round(clampFinite(value, 1, 3, 1));
            if (nextSp !== speciesCount) {
              speciesCount = nextSp;
              for (let i = 0; i < MAX_AGENTS; i++) {
                species[i] = i % speciesCount;
              }
              updateReadouts();
            }
            break;
          }
          case 'senseAngle':
            senseAngleDeg = clampFinite(value, 10, 90, 32);
            break;
          case 'senseDist':
            senseDist = clampFinite(value, 3, 28, 11);
            break;
          case 'turnAngle':
            turnAngleDeg = clampFinite(value, 10, 90, 36);
            break;
          case 'decay':
            decay = clampFinite(value, 0.85, 0.99, 0.955);
            break;
          case 'tool': {
            const raw = String(value);
            if (raw === 'attract' || raw === 'repel' || raw === 'spawn') {
              tool = raw;
            }
            break;
          }
          case 'palette': {
            const raw = String(value);
            if (raw === 'biolum' || raw === 'amber' || raw === 'cyber' || raw === 'xray') {
              paletteId = raw;
              singleLUT = buildSingleSpeciesLUT(paletteId);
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
        if (id === 'clearNodes') {
          nodes.length = 0;
          updateReadouts();
        }
      },

      onReset() {
        applyPreset('tokyo');
      },

      onPointerDown(p) {
        pointer = p;
        const gx = clampFinite(p.u, 0, 0.999, 0.5) * MAP_W;
        const gy = clampFinite(p.v, 0, 0.999, 0.5) * MAP_H;
        if (tool === 'attract' || tool === 'repel') {
          if (nodes.length >= MAX_NODES) nodes.shift();
          nodes.push({
            x: gx,
            y: gy,
            kind: tool === 'attract' ? 'food' : 'repel',
            radius: tool === 'attract' ? 6 : 8,
          });
          updateReadouts();
        } else if (tool === 'spawn') {
          spawnAgentBurst(gx, gy);
        }
      },

      onPointerMove(p) {
        pointer = p;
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
          seedAgents('ring');
        } else if (k.key === 'c' || k.key === 'C') {
          nodes.length = 0;
          updateReadouts();
        }
      },

      update() {
        stepSimulation();
      },

      render() {
        const ctx = host.ctx2d;
        if (!ctx || width <= 0 || height <= 0) return;

        if (aux && imgData && pixels) {
          if (speciesCount === 1) {
            const t0 = trails[0];
            for (let i = 0; i < MAP_N; i++) {
              const v = Math.min(255, (t0[i] * 255) | 0);
              pixels[i] = singleLUT[v];
            }
          } else {
            const t0 = trails[0];
            const t1 = trails[1];
            const t2 = trails[2];
            for (let i = 0; i < MAP_N; i++) {
              const v0 = t0[i];
              const v1 = t1[i];
              const v2 = speciesCount === 3 ? t2[i] : 0;
              // Species 0: Lime/Cyan, Species 1: Magenta/Pink, Species 2: Electric Gold
              const r = Math.min(255, (6 + v0 * 40 + v1 * 255 + v2 * 255) | 0);
              const g = Math.min(255, (8 + v0 * 245 + v1 * 48 + v2 * 220) | 0);
              const b = Math.min(255, (14 + v0 * 165 + v1 * 175 + v2 * 25) | 0);
              pixels[i] = packRGBA(r, g, b);
            }
          }
          aux.ctx.putImageData(imgData, 0, 0);
          ctx.imageSmoothingEnabled = true;
          ctx.drawImage(aux.canvas, 0, 0, width, height);
        } else {
          ctx.fillStyle = '#06080e';
          ctx.fillRect(0, 0, width, height);
        }

        // Render food attractor / toxic repeller beacon rings
        const sx = width / MAP_W;
        const sy = height / MAP_H;
        for (let k = 0; k < nodes.length; k++) {
          const nd = nodes[k];
          const px = nd.x * sx;
          const py = nd.y * sy;
          const r = nd.radius * Math.min(sx, sy);

          ctx.beginPath();
          ctx.arc(px, py, Math.max(5, r), 0, TWO_PI);
          if (nd.kind === 'food') {
            ctx.strokeStyle = '#ffe600';
            ctx.fillStyle = 'rgba(255, 230, 0, 0.22)';
          } else {
            ctx.strokeStyle = '#ff2a85';
            ctx.fillStyle = 'rgba(255, 42, 133, 0.18)';
          }
          ctx.lineWidth = 2;
          ctx.fill();
          ctx.stroke();
        }
      },

      dispose() {
        clearTrails();
        nodes.length = 0;
      },
    };
  },
};

export default physarumPlugin;
