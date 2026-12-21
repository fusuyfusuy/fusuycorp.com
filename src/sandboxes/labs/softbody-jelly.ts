/**
 * Greenroom Physics Lab — Soft-Body Jelly Mesh & Elastic Verlet Lattice.
 * Ground-up pure TypedArray Position-Based Verlet implementation:
 * - Contiguous Float32Array Verlet nodes + Int32Array/Float32Array Hooke's spring network
 * - True Shoelace signed-area internal pressure (PV = nRT) for pressurized jelly blobs
 * - Interactive FUSUY jelly letters, pressurized blobs, stacked jello tower, and trampoline bridge
 * - Tactile tools: Grab & Fling, Laser Slice (segment intersection spring severing), Spawn Blob, Impulse Blast
 * - O(N) spatial-hash node collision impulses + wheel stiffness control.
 */

import { clampFinite } from '../engine/diagnostics.ts';
import type { ControlSpec, PointerInput, SandboxHostApi, SandboxPlugin } from '../engine/types.ts';

type JellyTool = 'grab' | 'slice' | 'spawn' | 'blast';

interface PressureRing {
  nodeIndices: number[];
  restArea: number;
  fillColor: string;
  strokeColor: string;
  bodyId: number;
  broken: boolean;
}

interface MeshQuad {
  a: number;
  b: number;
  c: number;
  d: number;
  fillColor: string;
  broken: boolean;
}

const MAX_NODES = 640;
const MAX_SPRINGS = 2600;
const MAX_RINGS = 24;
const NODE_RADIUS = 9;
const HASH_CELL = 24;

const NEON_FILLS = [
  'rgba(255, 230, 0, 0.24)',
  'rgba(0, 240, 255, 0.24)',
  'rgba(255, 42, 133, 0.24)',
  'rgba(163, 230, 53, 0.24)',
  'rgba(168, 85, 247, 0.24)',
] as const;

const NEON_STROKES = ['#ffe600', '#00f0ff', '#ff2a85', '#a3e635', '#c084fc'] as const;

// 5x5 bitmap patterns for deformable FUSUY jelly letters
const LETTER_MASKS: Record<string, readonly string[]> = {
  F: ['111', '100', '110', '100', '100'],
  U: ['101', '101', '101', '101', '111'],
  S: ['111', '100', '111', '001', '111'],
  Y: ['101', '101', '010', '010', '010'],
};

const JELLY_CONTROLS: readonly ControlSpec[] = [
  {
    kind: 'readout',
    id: 'telemetry',
    columns: 3,
    items: [
      { id: 'nodes', label: { tr: 'DÜĞÜM', en: 'NODES' }, value: '0', tone: 'yellow' },
      { id: 'springs', label: { tr: 'YAY', en: 'SPRINGS' }, value: '0', tone: 'cyan' },
      { id: 'strain', label: { tr: 'GERİLİM', en: 'STRAIN' }, value: '0.0%', tone: 'pink' },
    ],
  },
  {
    kind: 'preset',
    id: 'preset',
    label: { tr: 'JÖLE SAHNELERİ', en: 'JELLY SCENES' },
    activeId: 'fusuy',
    columns: 2,
    options: [
      { id: 'fusuy', label: { tr: 'FUSUY HARFLERİ', en: 'FUSUY LETTERS' } },
      { id: 'blob', label: { tr: 'BASINÇLI JÖLELER', en: 'PRESSURE BLOBS' } },
      { id: 'tower', label: { tr: 'ELASTİK KULE', en: 'JELLO TOWER' } },
      { id: 'bridge', label: { tr: 'TRAMBOLİN KÖPRÜ', en: 'JELLY BRIDGE' } },
    ],
  },
  {
    kind: 'select',
    id: 'tool',
    label: { tr: 'İMLEÇ ARACI', en: 'POINTER TOOL' },
    value: 'grab',
    options: [
      { value: 'grab', label: { tr: '✋ Tut & Fırlat', en: '✋ Grab & Fling' } },
      { value: 'slice', label: { tr: '✂️ Lazerle Kes', en: '✂️ Laser Slice' } },
      { value: 'spawn', label: { tr: '🫧 Jöle Doğur', en: '🫧 Spawn Jelly Blob' } },
      { value: 'blast', label: { tr: '💥 İtme Patlaması', en: '💥 Impulse Blast' } },
    ],
  },
  {
    kind: 'slider',
    id: 'stiffness',
    label: { tr: 'YAY SERTLİĞİ (k)', en: 'STIFFNESS (k)' },
    min: 0.15,
    max: 1.0,
    step: 0.05,
    value: 0.65,
    precision: 2,
  },
  {
    kind: 'slider',
    id: 'pressure',
    label: { tr: 'İÇ BASINÇ (PV)', en: 'PRESSURE (PV)' },
    min: 0,
    max: 2.5,
    step: 0.1,
    value: 1.2,
    precision: 1,
  },
  {
    kind: 'slider',
    id: 'gravity',
    label: { tr: 'YERÇEKİMİ', en: 'GRAVITY' },
    min: -600,
    max: 1400,
    step: 50,
    value: 760,
  },
  {
    kind: 'slider',
    id: 'damping',
    label: { tr: 'SÖNÜMLEME', en: 'DAMPING' },
    min: 0.94,
    max: 0.998,
    step: 0.002,
    value: 0.988,
    precision: 3,
  },
  {
    kind: 'toggle',
    id: 'showStress',
    label: { tr: 'GERİLİM HARİTASI', en: 'STRESS HEATMAP' },
    value: true,
  },
  {
    kind: 'button',
    id: 'dropBlob',
    label: { tr: '🫧 YENİ JÖLE BIRAK', en: '🫧 DROP JELLY BLOB' },
    variant: 'accent',
  },
  {
    kind: 'button',
    id: 'quake',
    label: { tr: '🌋 ZEMİN SARSINTISI', en: '🌋 FLOOR QUAKE' },
    variant: 'default',
  },
];

function isJellyTool(v: string): v is JellyTool {
  return v === 'grab' || v === 'slice' || v === 'spawn' || v === 'blast';
}

function segmentsIntersect(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  dx: number,
  dy: number
): boolean {
  const ccw = (p1x: number, p1y: number, p2x: number, p2y: number, p3x: number, p3y: number): boolean =>
    (p3y - p1y) * (p2x - p1x) > (p2y - p1y) * (p3x - p1x);
  return (
    ccw(ax, ay, cx, cy, dx, dy) !== ccw(bx, by, cx, cy, dx, dy) &&
    ccw(ax, ay, bx, by, cx, cy) !== ccw(ax, ay, bx, by, dx, dy)
  );
}

const softbodyJellyPlugin: SandboxPlugin = {
  slug: 'softbody-jelly',
  backend: 'canvas2d',
  hudTitle: { tr: 'JÖLE FİZİĞİ HUD', en: 'SOFTBODY JELLY HUD' },
  tip: {
    tr: '💡 İPUCU: Jöleleri tutup fırlatın, Lazerle Kes ile yayları biçin, tekerlekle yay sertliğini değiştirin.',
    en: '💡 TIP: Grab and fling jelly bodies, sever springs with Laser Slice, scroll wheel to tune stiffness.',
  },
  accentColor: '#ffe600',
  controls: JELLY_CONTROLS,
  cursor: 'grab',
  maxDpr: 2,
  maxDt: 0.033,
  showTransport: true,
  showAudioToggle: false,

  create(host: SandboxHostApi) {
    // Verlet particle SoA
    const x = new Float32Array(MAX_NODES);
    const y = new Float32Array(MAX_NODES);
    const ox = new Float32Array(MAX_NODES);
    const oy = new Float32Array(MAX_NODES);
    const invMass = new Float32Array(MAX_NODES);
    const pinned = new Uint8Array(MAX_NODES);
    const bodyId = new Int32Array(MAX_NODES);
    const colorIdx = new Uint8Array(MAX_NODES);

    // Hooke's elastic spring network SoA
    const spA = new Int32Array(MAX_SPRINGS);
    const spB = new Int32Array(MAX_SPRINGS);
    const spRest = new Float32Array(MAX_SPRINGS);
    const spStiff = new Float32Array(MAX_SPRINGS);
    const spBroken = new Uint8Array(MAX_SPRINGS);

    // Spatial hash for O(N) inter-body node collisions
    const hashNext = new Int32Array(MAX_NODES);
    let hashCols = 1;
    let hashRows = 1;
    let hashHead = new Int32Array(1);

    const pressureRings: PressureRing[] = [];
    const meshQuads: MeshQuad[] = [];

    let nodeCount = 0;
    let springCount = 0;
    let activeSpringCount = 0;
    let nextBodyId = 1;

    let width = Math.max(320, host.getSize().width || 800);
    let height = Math.max(240, host.getSize().height || 600);
    let stiffness = 0.65;
    let pressure = 1.2;
    let gravity = 760;
    let damping = 0.988;
    let showStress = true;
    let tool: JellyTool = 'grab';
    let currentScene = 'fusuy';

    let pointerSnapshot: PointerInput = { ...host.getPointer() };
    let grabNode = -1;
    let sliceStartX = 0;
    let sliceStartY = 0;
    let slicing = false;
    let avgStrain = 0;
    let lastReadoutTime = 0;

    function clearWorld(): void {
      nodeCount = 0;
      springCount = 0;
      activeSpringCount = 0;
      nextBodyId = 1;
      pressureRings.length = 0;
      meshQuads.length = 0;
      grabNode = -1;
      slicing = false;
    }

    function addNode(nx: number, ny: number, bId: number, cIdx: number, isPinned = false): number {
      if (nodeCount >= MAX_NODES) return -1;
      const idx = nodeCount++;
      x[idx] = nx;
      y[idx] = ny;
      ox[idx] = nx;
      oy[idx] = ny;
      invMass[idx] = isPinned ? 0 : 1;
      pinned[idx] = isPinned ? 1 : 0;
      bodyId[idx] = bId;
      colorIdx[idx] = cIdx % NEON_STROKES.length;
      return idx;
    }

    function addSpring(a: number, b: number, stiffMul = 1.0): void {
      if (a < 0 || b < 0 || a === b || springCount >= MAX_SPRINGS) return;
      const idx = springCount++;
      spA[idx] = a;
      spB[idx] = b;
      spRest[idx] = Math.max(2, Math.hypot(x[b] - x[a], y[b] - y[a]));
      spStiff[idx] = stiffMul;
      spBroken[idx] = 0;
      activeSpringCount++;
    }

    function polygonSignedArea(indices: readonly number[]): number {
      let area2 = 0;
      const len = indices.length;
      for (let i = 0; i < len; i++) {
        const a = indices[i];
        const b = indices[(i + 1) % len];
        area2 += x[a] * y[b] - x[b] * y[a];
      }
      return area2 * 0.5;
    }

    /** Spawn a closed pressurized jelly blob (radial ring + optional inner hub). */
    function spawnPressureBlob(cx: number, cy: number, radius: number, segments: number, cIdx: number): void {
      if (nodeCount + segments + 1 > MAX_NODES || pressureRings.length >= MAX_RINGS) return;
      const bId = nextBodyId++;
      const ring: number[] = [];
      for (let i = 0; i < segments; i++) {
        const ang = (i / segments) * Math.PI * 2;
        const idx = addNode(cx + Math.cos(ang) * radius, cy + Math.sin(ang) * radius, bId, cIdx);
        if (idx >= 0) ring.push(idx);
      }
      const center = addNode(cx, cy, bId, cIdx);
      const len = ring.length;
      for (let i = 0; i < len; i++) {
        addSpring(ring[i], ring[(i + 1) % len], 1.0);
        addSpring(ring[i], ring[(i + 2) % len], 0.55);
        if (center >= 0) {
          addSpring(ring[i], center, 0.32);
        }
      }
      pressureRings.push({
        nodeIndices: ring,
        restArea: Math.abs(polygonSignedArea(ring)),
        fillColor: NEON_FILLS[cIdx % NEON_FILLS.length],
        strokeColor: NEON_STROKES[cIdx % NEON_STROKES.length],
        bodyId: bId,
        broken: false,
      });
    }

    /** Spawn a deformable rectangular lattice block with shear cross-braces. */
    function spawnLatticeBlock(
      startX: number,
      startY: number,
      cols: number,
      rows: number,
      spacing: number,
      cIdx: number,
      pinEnds = false
    ): void {
      if (nodeCount + cols * rows > MAX_NODES) return;
      const bId = nextBodyId++;
      const grid: number[][] = [];
      for (let r = 0; r < rows; r++) {
        const rowArr: number[] = [];
        for (let c = 0; c < cols; c++) {
          const isPin = pinEnds && (c === 0 || c === cols - 1) && r === 0;
          rowArr.push(addNode(startX + c * spacing, startY + r * spacing, bId, cIdx, isPin));
        }
        grid.push(rowArr);
      }
      const fill = NEON_FILLS[cIdx % NEON_FILLS.length];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const cur = grid[r][c];
          if (c + 1 < cols) addSpring(cur, grid[r][c + 1], 1.0);
          if (r + 1 < rows) addSpring(cur, grid[r + 1][c], 1.0);
          if (c + 1 < cols && r + 1 < rows) {
            addSpring(cur, grid[r + 1][c + 1], 0.85);
            addSpring(grid[r][c + 1], grid[r + 1][c], 0.85);
            meshQuads.push({
              a: cur,
              b: grid[r][c + 1],
              c: grid[r + 1][c + 1],
              d: grid[r + 1][c],
              fillColor: fill,
              broken: false,
            });
          }
          // Bending resistance skip-springs
          if (c + 2 < cols) addSpring(cur, grid[r][c + 2], 0.35);
          if (r + 2 < rows) addSpring(cur, grid[r + 2][c], 0.35);
        }
      }
    }

    /** Spawn a single deformable F/U/S/Y jelly letter built from connected quad cells. */
    function spawnJellyLetter(ch: string, originX: number, originY: number, cell: number, cIdx: number): void {
      const mask = LETTER_MASKS[ch];
      if (!mask) return;
      const rows = mask.length;
      const cols = mask[0].length;
      const bId = nextBodyId++;
      const vertexMap = new Map<string, number>();
      const fill = NEON_FILLS[cIdx % NEON_FILLS.length];

      const getV = (gx: number, gy: number): number => {
        const key = `${gx},${gy}`;
        const existing = vertexMap.get(key);
        if (existing !== undefined) return existing;
        const idx = addNode(originX + gx * cell, originY + gy * cell, bId, cIdx);
        vertexMap.set(key, idx);
        return idx;
      };

      const addedEdge = new Set<string>();
      const connect = (a: number, b: number, stiffMul: number): void => {
        if (a < 0 || b < 0 || a === b) return;
        const lo = a < b ? a : b;
        const hi = a < b ? b : a;
        const k = `${lo}:${hi}`;
        if (addedEdge.has(k)) return;
        addedEdge.add(k);
        addSpring(lo, hi, stiffMul);
      };

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (mask[r][c] !== '1') continue;
          const tl = getV(c, r);
          const tr = getV(c + 1, r);
          const br = getV(c + 1, r + 1);
          const bl = getV(c, r + 1);
          connect(tl, tr, 1.0);
          connect(tr, br, 1.0);
          connect(br, bl, 1.0);
          connect(bl, tl, 1.0);
          connect(tl, br, 0.9);
          connect(tr, bl, 0.9);
          meshQuads.push({ a: tl, b: tr, c: br, d: bl, fillColor: fill, broken: false });
        }
      }

      // Add stabilizing long-range braces between letter corners so letters keep silhouette while squishing
      const verts = Array.from(vertexMap.values());
      for (let i = 0; i < verts.length; i++) {
        for (let j = i + 1; j < verts.length; j++) {
          const a = verts[i];
          const b = verts[j];
          const dist = Math.hypot(x[b] - x[a], y[b] - y[a]);
          if (dist > cell * 1.6 && dist < cell * 2.55) {
            connect(a, b, 0.32);
          }
        }
      }
    }

    function buildScene(sceneId: string): void {
      currentScene = sceneId;
      clearWorld();
      const cx = width * 0.5;
      const cy = height * 0.45;

      if (sceneId === 'fusuy') {
        const letters = ['F', 'U', 'S', 'U', 'Y'];
        const cell = clampFinite(Math.min(width / 24, height / 14), 16, 30, 22);
        const letterW = cell * 3;
        const gap = cell * 1.1;
        const totalW = letters.length * letterW + (letters.length - 1) * gap;
        const startX = Math.max(24, (width - totalW) * 0.5);
        const startY = Math.max(48, height * 0.16);
        for (let i = 0; i < letters.length; i++) {
          spawnJellyLetter(letters[i], startX + i * (letterW + gap), startY + (i % 2) * 14, cell, i);
        }
      } else if (sceneId === 'blob') {
        const rad = clampFinite(Math.min(width, height) * 0.11, 34, 68, 48);
        spawnPressureBlob(cx - rad * 1.9, cy - 40, rad, 18, 0);
        spawnPressureBlob(cx, cy - 95, rad * 1.08, 20, 1);
        spawnPressureBlob(cx + rad * 1.9, cy - 30, rad * 0.94, 16, 2);
      } else if (sceneId === 'tower') {
        const sp = clampFinite(Math.min(width, height) * 0.055, 22, 34, 28);
        const boxW = sp * 3;
        spawnLatticeBlock(cx - boxW * 0.5, height - 48 - sp * 3, 4, 4, sp, 0);
        spawnLatticeBlock(cx - boxW * 0.5 + 8, height - 56 - sp * 6.4, 4, 4, sp, 1);
        spawnLatticeBlock(cx - boxW * 0.5 - 6, height - 64 - sp * 9.8, 4, 4, sp, 2);
      } else if (sceneId === 'bridge') {
        const cols = 13;
        const sp = clampFinite((width * 0.72) / (cols - 1), 24, 48, 34);
        const startX = (width - (cols - 1) * sp) * 0.5;
        const bridgeY = height * 0.58;
        spawnLatticeBlock(startX, bridgeY, cols, 2, sp, 1, true);
        const rad = clampFinite(Math.min(width, height) * 0.085, 28, 48, 36);
        spawnPressureBlob(cx - rad * 1.4, bridgeY - rad * 2.7, rad, 16, 0);
        spawnPressureBlob(cx + rad * 1.3, bridgeY - rad * 3.4, rad * 0.9, 14, 2);
      }

      host.setReadout('nodes', String(nodeCount), 'yellow');
      host.setReadout('springs', String(activeSpringCount), 'cyan');
    }

    function applyRadialBlast(bx: number, by: number, power = 22): void {
      for (let i = 0; i < nodeCount; i++) {
        if (pinned[i]) continue;
        const dx = x[i] - bx;
        const dy = y[i] - by;
        const d2 = dx * dx + dy * dy + 100;
        if (d2 < 240 * 240) {
          const dist = Math.sqrt(d2);
          const falloff = 1 - dist / 240;
          const kick = power * falloff;
          ox[i] -= (dx / dist) * kick;
          oy[i] -= (dy / dist) * kick;
        }
      }
    }

    function ensureSpatialHash(): void {
      const c = Math.max(1, Math.ceil(width / HASH_CELL));
      const r = Math.max(1, Math.ceil(height / HASH_CELL));
      if (c !== hashCols || r !== hashRows) {
        hashCols = c;
        hashRows = r;
        hashHead = new Int32Array(c * r);
      }
      hashHead.fill(-1);
    }

    function severSpringsAlong(ax: number, ay: number, bx: number, by: number): void {
      let cut = 0;
      for (let s = 0; s < springCount; s++) {
        if (spBroken[s]) continue;
        const i = spA[s];
        const j = spB[s];
        if (segmentsIntersect(ax, ay, bx, by, x[i], y[i], x[j], y[j])) {
          spBroken[s] = 1;
          activeSpringCount = Math.max(0, activeSpringCount - 1);
          cut++;

          for (let r = 0; r < pressureRings.length; r++) {
            const ring = pressureRings[r];
            if (ring.broken) continue;
            const pts = ring.nodeIndices;
            const len = pts.length;
            for (let k = 0; k < len; k++) {
              const a = pts[k];
              const b = pts[(k + 1) % len];
              if ((a === i && b === j) || (a === j && b === i)) {
                ring.broken = true;
                break;
              }
            }
          }

          for (let q = 0; q < meshQuads.length; q++) {
            const mq = meshQuads[q];
            if (mq.broken) continue;
            const hasI = i === mq.a || i === mq.b || i === mq.c || i === mq.d;
            const hasJ = j === mq.a || j === mq.b || j === mq.c || j === mq.d;
            if (hasI && hasJ) {
              mq.broken = true;
            }
          }
        }
      }
      if (cut > 0) {
        host.setReadout('springs', String(activeSpringCount), 'cyan');
      }
    }

    buildScene('fusuy');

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
            const uniformScale = Math.sqrt(sx * sy);
            for (let s = 0; s < springCount; s++) {
              const a = spA[s];
              const b = spB[s];
              const dx = x[b] - x[a];
              const dy = y[b] - y[a];
              const prevD = Math.hypot(dx, dy);
              const scale = prevD > 1e-4 ? Math.hypot(dx * sx, dy * sy) / prevD : uniformScale;
              spRest[s] = Math.max(2, spRest[s] * scale);
            }
            for (let i = 0; i < nodeCount; i++) {
              x[i] = clampFinite(x[i] * sx, NODE_RADIUS, width - NODE_RADIUS, width * 0.5);
              y[i] = clampFinite(y[i] * sy, NODE_RADIUS, height - NODE_RADIUS, height * 0.5);
              ox[i] = clampFinite(ox[i] * sx, NODE_RADIUS, width - NODE_RADIUS, x[i]);
              oy[i] = clampFinite(oy[i] * sy, NODE_RADIUS, height - NODE_RADIUS, y[i]);
            }
            const areaScale = sx * sy;
            for (let r = 0; r < pressureRings.length; r++) {
              pressureRings[r].restArea = Math.max(16, pressureRings[r].restArea * areaScale);
            }
          }
        }
      },

      onControl(id, value) {
        switch (id) {
          case 'stiffness':
            stiffness = clampFinite(value, 0.15, 1.0, 0.65);
            break;
          case 'pressure':
            pressure = clampFinite(value, 0, 2.5, 1.2);
            break;
          case 'gravity':
            gravity = clampFinite(value, -600, 1400, 760);
            break;
          case 'damping':
            damping = clampFinite(value, 0.94, 0.998, 0.988);
            break;
          case 'showStress':
            showStress = Boolean(value);
            break;
          case 'tool': {
            const raw = String(value);
            if (isJellyTool(raw)) tool = raw;
            break;
          }
        }
      },

      onPreset(controlId, presetId) {
        if (controlId === 'preset') {
          buildScene(presetId);
        }
      },

      onAction(id) {
        if (id === 'dropBlob') {
          const rad = clampFinite(Math.min(width, height) * 0.08, 26, 46, 36);
          spawnPressureBlob(
            width * (0.25 + Math.random() * 0.5),
            Math.max(rad + 14, height * 0.16),
            rad,
            16,
            nextBodyId
          );
          host.setReadout('nodes', String(nodeCount), 'yellow');
          host.setReadout('springs', String(activeSpringCount), 'cyan');
        } else if (id === 'quake') {
          for (let i = 0; i < nodeCount; i++) {
            if (pinned[i]) continue;
            oy[i] += 10 + Math.random() * 14;
            ox[i] += (Math.random() - 0.5) * 14;
          }
        }
      },

      onReset() {
        buildScene(currentScene);
      },

      onPointerDown(p) {
        pointerSnapshot = p;
        if (tool === 'grab') {
          let best = -1;
          let bestD2 = 72 * 72;
          for (let i = 0; i < nodeCount; i++) {
            if (pinned[i]) continue;
            const dx = x[i] - p.x;
            const dy = y[i] - p.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < bestD2) {
              bestD2 = d2;
              best = i;
            }
          }
          grabNode = best;
        } else if (tool === 'slice') {
          slicing = true;
          sliceStartX = p.x;
          sliceStartY = p.y;
        } else if (tool === 'spawn') {
          const rad = clampFinite(Math.min(width, height) * 0.075, 24, 44, 34);
          spawnPressureBlob(p.x, p.y, rad, 16, nextBodyId);
          host.setReadout('nodes', String(nodeCount), 'yellow');
          host.setReadout('springs', String(activeSpringCount), 'cyan');
        } else if (tool === 'blast') {
          applyRadialBlast(p.x, p.y, 26);
        }
      },

      onPointerMove(p) {
        if (tool === 'slice' && slicing && p.down) {
          severSpringsAlong(pointerSnapshot.x, pointerSnapshot.y, p.x, p.y);
        } else if (tool === 'blast' && p.down) {
          applyRadialBlast(p.x, p.y, 9);
        }
        pointerSnapshot = p;
      },

      onPointerUp(p) {
        if (tool === 'slice' && slicing) {
          severSpringsAlong(sliceStartX, sliceStartY, p.x, p.y);
        }
        pointerSnapshot = p;
        grabNode = -1;
        slicing = false;
      },

      onPointerLeave(p) {
        pointerSnapshot = p;
        grabNode = -1;
        slicing = false;
      },

      onWheel(w) {
        stiffness = clampFinite(stiffness - Math.sign(w.deltaY) * 0.05, 0.15, 1.0, 0.65);
        host.setParam('stiffness', Number(stiffness.toFixed(2)));
      },

      onKeyDown(k) {
        if (k.code === 'Space') {
          k.preventDefault();
          host.setPaused(!host.isPaused());
        } else if (k.key === 'r' || k.key === 'R') {
          buildScene(currentScene);
        }
      },

      update(dt, elapsed) {
        if (width <= 0 || height <= 0 || nodeCount === 0) return;

        const simDt = clampFinite(dt, 0.002, 0.025, 0.016);
        const dt2 = simDt * simDt;
        const dampFrame = Math.pow(damping, simDt * 60);

        // 1. Position-Based Verlet integration
        for (let i = 0; i < nodeCount; i++) {
          if (pinned[i]) continue;
          const vx = clampFinite((x[i] - ox[i]) * dampFrame, -38, 38, 0);
          const vy = clampFinite((y[i] - oy[i]) * dampFrame, -38, 38, 0);
          ox[i] = x[i];
          oy[i] = y[i];
          x[i] += vx;
          y[i] += vy + gravity * dt2;
        }

        // Interactive grab tether pulls grabbed node smoothly (imparts fling velocity on release!)
        if (grabNode >= 0 && grabNode < nodeCount && pointerSnapshot.down) {
          const dx = pointerSnapshot.x - x[grabNode];
          const dy = pointerSnapshot.y - y[grabNode];
          x[grabNode] += dx * 0.42;
          y[grabNode] += dy * 0.42;
          // Damp old pos slightly so fling feels weighty and crisp
          ox[grabNode] = x[grabNode] - clampFinite(dx * 0.32, -26, 26, 0);
          oy[grabNode] = y[grabNode] - clampFinite(dy * 0.32, -26, 26, 0);
        }

        // 2. Internal pressure forces for closed jelly blobs (Shoelace signed-area conservation)
        if (pressure > 0.01 && pressureRings.length > 0) {
          for (let r = 0; r < pressureRings.length; r++) {
            const ring = pressureRings[r];
            if (ring.broken) continue;
            const pts = ring.nodeIndices;
            const len = pts.length;
            if (len < 3) continue;
            const signedArea = polygonSignedArea(pts);
            const areaRatio = clampFinite((ring.restArea - signedArea) / Math.max(100, ring.restArea), -0.65, 1.4, 0);
            const pStrength = areaRatio * pressure * 18.5;

            for (let k = 0; k < len; k++) {
              const a = pts[k];
              const b = pts[(k + 1) % len];
              const ex = x[b] - x[a];
              const ey = y[b] - y[a];
              const eLen = Math.hypot(ex, ey) + 0.001;
              // Fixed positive orientation outward normal (+1) so inverted blobs self-right
              const nx = ey / eLen;
              const ny = -ex / eLen;
              const pushX = nx * pStrength * 0.5;
              const pushY = ny * pStrength * 0.5;
              if (!pinned[a]) {
                x[a] += pushX;
                y[a] += pushY;
              }
              if (!pinned[b]) {
                x[b] += pushX;
                y[b] += pushY;
              }
            }
          }
        }

        // 3. Iterative Hooke's spring constraint solver + floor/wall collision
        const solverIters = 7;
        let strainAcc = 0;
        let strainSamples = 0;

        for (let iter = 0; iter < solverIters; iter++) {
          for (let s = 0; s < springCount; s++) {
            if (spBroken[s]) continue;
            const a = spA[s];
            const b = spB[s];
            const wA = invMass[a];
            const wB = invMass[b];
            const wSum = wA + wB;
            if (wSum <= 0) continue;

            const dx = x[b] - x[a];
            const dy = y[b] - y[a];
            const dist = Math.hypot(dx, dy) + 1e-5;
            const rest = spRest[s];
            const diff = (dist - rest) / dist;
            const corr = diff * stiffness * spStiff[s] * 0.55;

            if (iter === solverIters - 1) {
              strainAcc += Math.abs(dist - rest) / rest;
              strainSamples++;
            }

            const cx = dx * corr;
            const cy = dy * corr;
            if (wA > 0) {
              x[a] += cx * (wA / wSum) * 2;
              y[a] += cy * (wA / wSum) * 2;
            }
            if (wB > 0) {
              x[b] -= cx * (wB / wSum) * 2;
              y[b] -= cy * (wB / wSum) * 2;
            }
          }

          // Stage wall & floor containment with elastic bounce + friction
          const pad = NODE_RADIUS;
          const maxX = width - pad;
          const maxY = height - pad;
          for (let i = 0; i < nodeCount; i++) {
            if (pinned[i]) continue;
            if (x[i] < pad) {
              const vx = x[i] - ox[i];
              x[i] = pad;
              ox[i] = pad + vx * 0.55;
            } else if (x[i] > maxX) {
              const vx = x[i] - ox[i];
              x[i] = maxX;
              ox[i] = maxX + vx * 0.55;
            }
            if (y[i] < pad) {
              const vy = y[i] - oy[i];
              y[i] = pad;
              oy[i] = pad + vy * 0.55;
            } else if (y[i] > maxY) {
              const vx = x[i] - ox[i];
              const vy = y[i] - oy[i];
              y[i] = maxY;
              oy[i] = maxY + vy * 0.45;
              ox[i] = x[i] - vx * 0.86; // floor friction
            }
          }
        }

        // 4. O(N) spatial-hash collision impulses between nodes of distinct bodies
        ensureSpatialHash();
        for (let i = 0; i < nodeCount; i++) {
          const cx = Math.min(hashCols - 1, Math.max(0, Math.floor(x[i] / HASH_CELL)));
          const cy = Math.min(hashRows - 1, Math.max(0, Math.floor(y[i] / HASH_CELL)));
          const cell = cy * hashCols + cx;
          hashNext[i] = hashHead[cell];
          hashHead[cell] = i;
        }

        const minSep = NODE_RADIUS * 1.95;
        const minSep2 = minSep * minSep;
        for (let i = 0; i < nodeCount; i++) {
          const gcx = Math.min(hashCols - 1, Math.max(0, Math.floor(x[i] / HASH_CELL)));
          const gcy = Math.min(hashRows - 1, Math.max(0, Math.floor(y[i] / HASH_CELL)));
          const bI = bodyId[i];
          for (let oyOff = -1; oyOff <= 1; oyOff++) {
            const ny = gcy + oyOff;
            if (ny < 0 || ny >= hashRows) continue;
            const row = ny * hashCols;
            for (let oxOff = -1; oxOff <= 1; oxOff++) {
              const nx = gcx + oxOff;
              if (nx < 0 || nx >= hashCols) continue;
              let j = hashHead[row + nx];
              while (j !== -1) {
                if (j > i && bodyId[j] !== bI) {
                  const dx = x[j] - x[i];
                  const dy = y[j] - y[i];
                  const d2 = dx * dx + dy * dy;
                  if (d2 > 0.001 && d2 < minSep2) {
                    const dist = Math.sqrt(d2);
                    const overlap = (minSep - dist) * 0.45;
                    const ux = (dx / dist) * overlap;
                    const uy = (dy / dist) * overlap;
                    if (!pinned[i]) {
                      x[i] -= ux;
                      y[i] -= uy;
                    }
                    if (!pinned[j]) {
                      x[j] += ux;
                      y[j] += uy;
                    }
                  }
                }
                j = hashNext[j];
              }
            }
          }
        }

        avgStrain = strainSamples > 0 ? (strainAcc / strainSamples) * 100 : 0;

        if (elapsed - lastReadoutTime >= 0.18) {
          lastReadoutTime = elapsed;
          host.setReadout('strain', `${avgStrain.toFixed(1)}%`, avgStrain > 14 ? 'pink' : 'cyan');
        }
      },

      render(_elapsed) {
        const ctx = host.ctx2d;
        if (!ctx || width <= 0 || height <= 0) return;

        ctx.fillStyle = '#06070a';
        ctx.fillRect(0, 0, width, height);

        // Brutalist technical grid
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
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

        // Floor baseline rail
        ctx.strokeStyle = 'rgba(255, 230, 0, 0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, height - 2);
        ctx.lineTo(width, height - 2);
        ctx.stroke();

        // Fill lattice mesh quads
        for (let q = 0; q < meshQuads.length; q++) {
          const mq = meshQuads[q];
          if (mq.broken) continue;
          ctx.fillStyle = mq.fillColor;
          ctx.beginPath();
          ctx.moveTo(x[mq.a], y[mq.a]);
          ctx.lineTo(x[mq.b], y[mq.b]);
          ctx.lineTo(x[mq.c], y[mq.c]);
          ctx.lineTo(x[mq.d], y[mq.d]);
          ctx.closePath();
          ctx.fill();
        }

        // Fill pressurized jelly blobs
        for (let r = 0; r < pressureRings.length; r++) {
          const ring = pressureRings[r];
          if (ring.broken) continue;
          const pts = ring.nodeIndices;
          if (pts.length < 3) continue;
          ctx.fillStyle = ring.fillColor;
          ctx.strokeStyle = ring.strokeColor;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(x[pts[0]], y[pts[0]]);
          for (let k = 1; k < pts.length; k++) {
            ctx.lineTo(x[pts[k]], y[pts[k]]);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        // Draw springs with optional stress heatmap coloring
        ctx.lineWidth = 1.5;
        for (let s = 0; s < springCount; s++) {
          if (spBroken[s]) continue;
          const a = spA[s];
          const b = spB[s];
          if (showStress) {
            const dist = Math.hypot(x[b] - x[a], y[b] - y[a]);
            const ratio = Math.abs(dist - spRest[s]) / Math.max(1, spRest[s]);
            if (ratio > 0.22) ctx.strokeStyle = '#ff2a85';
            else if (ratio > 0.08) ctx.strokeStyle = '#ffe600';
            else ctx.strokeStyle = 'rgba(0, 240, 255, 0.55)';
          } else {
            ctx.strokeStyle = NEON_STROKES[colorIdx[a]];
          }
          ctx.beginPath();
          ctx.moveTo(x[a], y[a]);
          ctx.lineTo(x[b], y[b]);
          ctx.stroke();
        }

        // Draw vertex joints
        for (let i = 0; i < nodeCount; i++) {
          ctx.fillStyle = pinned[i] ? '#ff2a85' : NEON_STROKES[colorIdx[i]];
          ctx.beginPath();
          ctx.arc(x[i], y[i], pinned[i] ? 5.2 : 3.0, 0, Math.PI * 2);
          ctx.fill();
        }

        // Active grab tether visualization
        if (grabNode >= 0 && grabNode < nodeCount && pointerSnapshot.down) {
          ctx.save();
          ctx.strokeStyle = '#ffe600';
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.moveTo(x[grabNode], y[grabNode]);
          ctx.lineTo(pointerSnapshot.x, pointerSnapshot.y);
          ctx.stroke();
          ctx.fillStyle = '#ffe600';
          ctx.beginPath();
          ctx.arc(pointerSnapshot.x, pointerSnapshot.y, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Active laser slice beam
        if (slicing && tool === 'slice') {
          ctx.save();
          ctx.strokeStyle = '#ff2a85';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.moveTo(sliceStartX, sliceStartY);
          ctx.lineTo(pointerSnapshot.x, pointerSnapshot.y);
          ctx.stroke();
          ctx.restore();
        }
      },

      dispose() {
        clearWorld();
      },
    };
  },
};

export default softbodyJellyPlugin;
