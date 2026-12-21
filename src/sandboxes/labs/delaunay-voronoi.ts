/**
 * Greenroom Computational Geometry Lab — Bowyer-Watson Delaunay & Dual Voronoi.
 * Ground-up exact geometric kernel on the Greenroom Engine:
 * - Exact Bowyer-Watson incremental Delaunay triangulation with super-triangle stripping
 * - Exact stage-clipped dual Voronoi polygons via Sutherland-Hodgman bisector half-plane clipping
 * - Exact polygon area & centroid computation for one-step and continuous Lloyd relaxation
 * - Interactive tools: Drag/Add seeds, Stamp seeds, Repel force field, and Circumcircle Inspector
 * - Live hover highlighting of nearest Voronoi cell, Delaunay triangle, and empty circumcircle
 * - Optional organic buoyant drift animation with zero per-frame typed-buffer thrashing
 */

import { clampFinite } from '../engine/diagnostics.ts';
import type {
  CanvasSize,
  ControlSpec,
  PointerInput,
  SandboxHostApi,
  SandboxPlugin,
} from '../engine/types.ts';

type SeedPresetId = 'random' | 'phyllotaxis' | 'hex' | 'concentric';
type GeoTool = 'drag' | 'add' | 'repel' | 'inspect';
type CellStyle = 'area' | 'valence' | 'neon' | 'wireframe';

const VALID_PRESETS = new Set<SeedPresetId>(['random', 'phyllotaxis', 'hex', 'concentric']);
const VALID_TOOLS = new Set<GeoTool>(['drag', 'add', 'repel', 'inspect']);
const VALID_STYLES = new Set<CellStyle>(['area', 'valence', 'neon', 'wireframe']);

const MAX_SITES = 200;
const MAX_TRIS = MAX_SITES * 4 + 64;
const MAX_EDGES = MAX_TRIS * 3;

interface PolyBuffers {
  xA: Float64Array;
  yA: Float64Array;
  xB: Float64Array;
  yB: Float64Array;
}

const DELAUNAY_CONTROLS: readonly ControlSpec[] = [
  {
    kind: 'readout',
    id: 'telemetry',
    columns: 3,
    items: [
      { id: 'sites', label: { tr: 'TOHUM', en: 'SITES' }, value: '64', tone: 'yellow' },
      { id: 'tris', label: { tr: 'ÜÇGEN', en: 'TRIANGLES' }, value: '0', tone: 'cyan' },
      { id: 'valence', label: { tr: 'ORT. DERECE', en: 'AVG DEGREE' }, value: '0.0', tone: 'lime' },
    ],
  },
  {
    kind: 'preset',
    id: 'preset',
    label: { tr: 'TOHUM DAĞILIMI', en: 'SEED TOPOLOGY' },
    activeId: 'phyllotaxis',
    columns: 2,
    options: [
      { id: 'phyllotaxis', label: { tr: 'FİLOTAKSİ SPİRAL', en: 'PHYLLOTAXIS' }, accent: '#ffe600' },
      { id: 'random', label: { tr: 'POISSON RASTGELE', en: 'RANDOM SCATTER' } },
      { id: 'hex', label: { tr: 'ALTIGEN KAFES', en: 'HEX LATTICE' } },
      { id: 'concentric', label: { tr: 'EŞMERKEZLİ HALKA', en: 'CONCENTRIC' } },
    ],
  },
  {
    kind: 'select',
    id: 'tool',
    label: { tr: 'ETKİLEŞİM ARACI', en: 'INTERACTION TOOL' },
    value: 'drag',
    options: [
      { value: 'drag', label: { tr: '✋ Sürükle / Boşluğa Ekle', en: '✋ Drag / Click to Add' } },
      { value: 'add', label: { tr: '➕ Tohum Damgala', en: '➕ Stamp Seeds' } },
      { value: 'repel', label: { tr: '🧲 İtici Alan (Repel)', en: '🧲 Repel Field' } },
      { value: 'inspect', label: { tr: '🔍 Çevre Çemberi İncele', en: '🔍 Inspect Circumcircle' } },
    ],
  },
  {
    kind: 'select',
    id: 'cellStyle',
    label: { tr: 'HÜCRE RENKLENDİRME', en: 'VORONOI SHADING' },
    value: 'area',
    options: [
      { value: 'area', label: { tr: 'Alan Yoğunluğu', en: 'Cell Area Heatmap' } },
      { value: 'valence', label: { tr: 'Komşu Sayısı (Derece)', en: 'Polygon Valence' } },
      { value: 'neon', label: { tr: 'Siber Spektrum', en: 'Cyber Spectrum' } },
      { value: 'wireframe', label: { tr: 'Saf Tel Kafes', en: 'Pure Wireframe' } },
    ],
  },
  {
    kind: 'slider',
    id: 'siteCount',
    label: { tr: 'TOHUM SAYISI', en: 'SEED COUNT' },
    min: 12,
    max: 160,
    step: 4,
    value: 64,
  },
  {
    kind: 'toggle',
    id: 'showVoronoi',
    label: { tr: 'VORONOİ HÜCRELERİ', en: 'VORONOI DUAL CELLS' },
    value: true,
  },
  {
    kind: 'toggle',
    id: 'showDelaunay',
    label: { tr: 'DELAUNAY ÜÇGENLEME', en: 'DELAUNAY MESH' },
    value: true,
  },
  {
    kind: 'toggle',
    id: 'showCircumcircles',
    label: { tr: 'ÇEVRE ÇEMBERLERİ', en: 'CIRCUMCIRCLES' },
    value: false,
  },
  {
    kind: 'toggle',
    id: 'autoLloyd',
    label: { tr: 'SÜREKLİ LLOYD YUMUŞATMA', en: 'CONTINUOUS LLOYD RELAX' },
    value: false,
  },
  {
    kind: 'toggle',
    id: 'drift',
    label: { tr: 'YÜZER SÜRÜKLENME', en: 'BUOYANT DRIFT' },
    value: true,
  },
  {
    kind: 'slider',
    id: 'driftSpeed',
    label: { tr: 'SÜRÜKLENME HIZI', en: 'DRIFT SPEED' },
    min: 5,
    max: 80,
    step: 5,
    value: 25,
  },
  {
    kind: 'button',
    id: 'lloydStep',
    label: { tr: '✨ 1× LLOYD GEVŞETME', en: '✨ 1× LLOYD RELAX STEP' },
    variant: 'accent',
  },
];

const delaunayVoronoiPlugin: SandboxPlugin = {
  slug: 'delaunay-voronoi',
  backend: 'canvas2d',
  hudTitle: { tr: 'DELAUNAY // VORONOİ HUD', en: 'DELAUNAY // VORONOI HUD' },
  tip: {
    tr: '💡 İPUCU: Noktaları sürükleyin, boşluğa tıklayarak yeni tohum ekleyin; L tuşu 1× Lloyd gevşetmesi uygular.',
    en: '💡 TIP: Drag seeds or click empty space to insert sites; press L for a single Lloyd relaxation step.',
  },
  accentColor: '#ffe600',
  controls: DELAUNAY_CONTROLS,
  cursor: 'crosshair',
  maxDpr: 2,
  maxDt: 0.05,
  showTransport: true,
  showAudioToggle: false,

  create(host: SandboxHostApi) {
    let width = Math.max(0, host.getSize().width);
    let height = Math.max(0, host.getSize().height);

    // Site coordinates & drift velocities (extra 3 slots reserved for Bowyer-Watson super-triangle)
    const sx = new Float64Array(MAX_SITES + 3);
    const sy = new Float64Array(MAX_SITES + 3);
    const vx = new Float64Array(MAX_SITES);
    const vy = new Float64Array(MAX_SITES);
    const cellCx = new Float64Array(MAX_SITES);
    const cellCy = new Float64Array(MAX_SITES);
    const cellArea = new Float64Array(MAX_SITES);
    const valence = new Uint16Array(MAX_SITES);

    // Preallocated Bowyer-Watson triangulation buffers (zero per-frame allocs)
    const triA = new Int32Array(MAX_TRIS);
    const triB = new Int32Array(MAX_TRIS);
    const triC = new Int32Array(MAX_TRIS);
    const triCx = new Float64Array(MAX_TRIS);
    const triCy = new Float64Array(MAX_TRIS);
    const triR2 = new Float64Array(MAX_TRIS);
    const triAlive = new Uint8Array(MAX_TRIS);
    const badList = new Int32Array(MAX_TRIS);
    const freeTris = new Int32Array(MAX_TRIS);
    const polyEdgeU = new Int32Array(MAX_EDGES);
    const polyEdgeV = new Int32Array(MAX_EDGES);

    // Adjacency storage for exact Voronoi half-plane clipping (up to 32 neighbors per site)
    const MAX_NEI = 32;
    const neiIdx = new Int32Array(MAX_SITES * MAX_NEI);
    const neiCount = new Uint8Array(MAX_SITES);

    // Scratch polygon buffers for Sutherland-Hodgman half-plane clipping
    const poly: PolyBuffers = {
      xA: new Float64Array(64),
      yA: new Float64Array(64),
      xB: new Float64Array(64),
      yB: new Float64Array(64),
    };

    let siteCount = 64;
    let triCount = 0;
    let avgDegree = 0;
    let activePreset: SeedPresetId = 'phyllotaxis';
    let tool: GeoTool = 'drag';
    let cellStyle: CellStyle = 'area';
    let showVoronoi = true;
    let showDelaunay = true;
    let showCircumcircles = false;
    let autoLloyd = false;
    let drift = true;
    let driftSpeed = 25;

    let draggedSite = -1;
    let hoveredSite = -1;
    let hoveredTri = -1;
    let pointerSnapshot: PointerInput = { ...host.getPointer() };
    let lastStampX = -999;
    let lastStampY = -999;
    let lastReadoutTime = -1;
    let rngState = 0x243f6a88;

    function nextRand(): number {
      let x = rngState | 0;
      x ^= x << 13;
      x ^= x >>> 17;
      x ^= x << 5;
      rngState = x;
      return (x >>> 0) * 2.3283064365386963e-10;
    }

    function computeCircumcircle(idx: number, a: number, b: number, c: number): boolean {
      const ax = sx[a];
      const ay = sy[a];
      const bx = sx[b];
      const by = sy[b];
      const cx = sx[c];
      const cy = sy[c];

      const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
      if (Math.abs(d) < 1e-8) {
        return false;
      }
      const a2 = ax * ax + ay * ay;
      const b2 = bx * bx + by * by;
      const c2 = cx * cx + cy * cy;
      const ux = (a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / d;
      const uy = (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / d;
      const dx = ax - ux;
      const dy = ay - uy;
      triA[idx] = a;
      triB[idx] = b;
      triC[idx] = c;
      triCx[idx] = ux;
      triCy[idx] = uy;
      triR2[idx] = dx * dx + dy * dy;
      triAlive[idx] = 1;
      return true;
    }

    function addNeighbor(u: number, v: number): void {
      if (u >= siteCount || v >= siteCount || u === v) return;
      const base = u * MAX_NEI;
      const cnt = neiCount[u];
      for (let i = 0; i < cnt; i++) {
        if (neiIdx[base + i] === v) return;
      }
      if (cnt < MAX_NEI) {
        neiIdx[base + cnt] = v;
        neiCount[u] = cnt + 1;
      }
    }

    function computeDelaunay(): void {
      const n = siteCount;
      neiCount.fill(0);
      valence.fill(0);
      if (n < 3 || width <= 0 || height <= 0) {
        triCount = 0;
        avgDegree = 0;
        return;
      }

      // Super-triangle vastly enclosing the stage
      const span = Math.max(width, height, 400) * 16;
      const midX = width * 0.5;
      const midY = height * 0.5;
      const s0 = n;
      const s1 = n + 1;
      const s2 = n + 2;
      sx[s0] = midX - span;
      sy[s0] = midY - span * 0.6;
      sx[s1] = midX + span;
      sy[s1] = midY - span * 0.6;
      sx[s2] = midX;
      sy[s2] = midY + span * 1.4;

      let tLen = 0;
      let freeTop = 0;
      if (computeCircumcircle(0, s0, s1, s2)) {
        tLen = 1;
      }

      for (let p = 0; p < n; p++) {
        const px = sx[p];
        const py = sy[p];
        let badCount = 0;

        for (let t = 0; t < tLen; t++) {
          if (!triAlive[t]) continue;
          const dx = px - triCx[t];
          const dy = py - triCy[t];
          if (dx * dx + dy * dy < triR2[t] + 1e-6) {
            badList[badCount++] = t;
            triAlive[t] = 0;
            freeTris[freeTop++] = t;
          }
        }

        // Collect all edges of bad triangles
        let edgeCount = 0;
        for (let b = 0; b < badCount; b++) {
          const t = badList[b];
          const a = triA[t];
          const bb = triB[t];
          const c = triC[t];
          if (edgeCount + 3 <= MAX_EDGES) {
            polyEdgeU[edgeCount] = a;
            polyEdgeV[edgeCount++] = bb;
            polyEdgeU[edgeCount] = bb;
            polyEdgeV[edgeCount++] = c;
            polyEdgeU[edgeCount] = c;
            polyEdgeV[edgeCount++] = a;
          }
        }

        // Keep only boundary edges (not shared between two bad triangles)
        for (let i = 0; i < edgeCount; i++) {
          const u = polyEdgeU[i];
          const v = polyEdgeV[i];
          let shared = false;
          for (let j = 0; j < edgeCount; j++) {
            if (i === j) continue;
            if (
              (polyEdgeU[j] === u && polyEdgeV[j] === v) ||
              (polyEdgeU[j] === v && polyEdgeV[j] === u)
            ) {
              shared = true;
              break;
            }
          }
          if (!shared) {
            const fromFree = freeTop > 0;
            const slot = fromFree ? freeTris[--freeTop] : tLen < MAX_TRIS ? tLen : -1;
            if (slot >= 0) {
              if (computeCircumcircle(slot, u, v, p)) {
                if (!fromFree) tLen++;
              } else if (fromFree) {
                freeTris[freeTop++] = slot;
              }
            }
          }
        }
      }

      // Compact valid real-site triangles and populate neighbor adjacency
      let outCount = 0;
      for (let t = 0; t < tLen; t++) {
        if (!triAlive[t]) continue;
        const a = triA[t];
        const b = triB[t];
        const c = triC[t];
        if (a >= n || b >= n || c >= n) continue;

        if (outCount !== t) {
          triA[outCount] = a;
          triB[outCount] = b;
          triC[outCount] = c;
          triCx[outCount] = triCx[t];
          triCy[outCount] = triCy[t];
          triR2[outCount] = triR2[t];
          triAlive[outCount] = 1;
        }
        outCount++;

        addNeighbor(a, b);
        addNeighbor(b, a);
        addNeighbor(b, c);
        addNeighbor(c, b);
        addNeighbor(c, a);
        addNeighbor(a, c);
      }

      triCount = outCount;
      let degSum = 0;
      for (let i = 0; i < n; i++) {
        valence[i] = neiCount[i];
        degSum += neiCount[i];
      }
      avgDegree = n > 0 ? degSum / n : 0;
    }

    /**
     * Exact Voronoi cell for site `i`: clip stage rectangle [0, W] x [0, H] against
     * the perpendicular bisector half-plane of every Delaunay neighbor of site `i`.
     * Returns vertex count in `poly.xA / poly.yA`.
     */
    function buildClippedVoronoiCell(siteIdx: number): number {
      const pad = 2;
      poly.xA[0] = pad;
      poly.yA[0] = pad;
      poly.xA[1] = width - pad;
      poly.yA[1] = pad;
      poly.xA[2] = width - pad;
      poly.yA[2] = height - pad;
      poly.xA[3] = pad;
      poly.yA[3] = height - pad;
      let len = 4;

      const ax = sx[siteIdx];
      const ay = sy[siteIdx];
      const base = siteIdx * MAX_NEI;
      const cnt = neiCount[siteIdx];

      for (let k = 0; k < cnt && len >= 3; k++) {
        const j = neiIdx[base + k];
        const bx = sx[j];
        const by = sy[j];
        const nx = bx - ax;
        const ny = by - ay;
        const mx = (ax + bx) * 0.5;
        const my = (ay + by) * 0.5;

        let outLen = 0;
        let prevX = poly.xA[len - 1];
        let prevY = poly.yA[len - 1];
        let prevD = (prevX - mx) * nx + (prevY - my) * ny;

        for (let v = 0; v < len; v++) {
          const curX = poly.xA[v];
          const curY = poly.yA[v];
          const curD = (curX - mx) * nx + (curY - my) * ny;

          const prevIn = prevD <= 1e-7;
          const curIn = curD <= 1e-7;

          if (curIn !== prevIn && outLen < 62) {
            const denom = prevD - curD;
            const t = Math.abs(denom) > 1e-12 ? prevD / denom : 0.5;
            poly.xB[outLen] = prevX + t * (curX - prevX);
            poly.yB[outLen] = prevY + t * (curY - prevY);
            outLen++;
          }
          if (curIn && outLen < 62) {
            poly.xB[outLen] = curX;
            poly.yB[outLen] = curY;
            outLen++;
          }

          prevX = curX;
          prevY = curY;
          prevD = curD;
        }

        for (let v = 0; v < outLen; v++) {
          poly.xA[v] = poly.xB[v];
          poly.yA[v] = poly.yB[v];
        }
        len = outLen;
      }

      return len;
    }

    function computeCellCentroids(): void {
      for (let i = 0; i < siteCount; i++) {
        const vLen = buildClippedVoronoiCell(i);
        if (vLen < 3) {
          cellCx[i] = sx[i];
          cellCy[i] = sy[i];
          cellArea[i] = 0;
          continue;
        }
        let area2 = 0;
        let cx = 0;
        let cy = 0;
        for (let v = 0; v < vLen; v++) {
          const nv = v + 1 === vLen ? 0 : v + 1;
          const x0 = poly.xA[v];
          const y0 = poly.yA[v];
          const x1 = poly.xA[nv];
          const y1 = poly.yA[nv];
          const cross = x0 * y1 - x1 * y0;
          area2 += cross;
          cx += (x0 + x1) * cross;
          cy += (y0 + y1) * cross;
        }
        if (Math.abs(area2) > 1e-5) {
          cellArea[i] = Math.abs(area2) * 0.5;
          cellCx[i] = clampFinite(cx / (3 * area2), 6, Math.max(6, width - 6), sx[i]);
          cellCy[i] = clampFinite(cy / (3 * area2), 6, Math.max(6, height - 6), sy[i]);
        } else {
          cellArea[i] = 0;
          cellCx[i] = sx[i];
          cellCy[i] = sy[i];
        }
      }
    }

    function performLloydRelax(blend: number): void {
      if (siteCount < 3 || width <= 0 || height <= 0) return;
      computeDelaunay();
      computeCellCentroids();
      for (let i = 0; i < siteCount; i++) {
        if (i === draggedSite) continue;
        sx[i] += (cellCx[i] - sx[i]) * blend;
        sy[i] += (cellCy[i] - sy[i]) * blend;
      }
      computeDelaunay();
    }

    function seedSites(preset: SeedPresetId, targetCount: number): void {
      draggedSite = -1;
      hoveredSite = -1;
      hoveredTri = -1;
      const w = Math.max(320, width || 800);
      const h = Math.max(240, height || 600);
      const n = Math.min(MAX_SITES, Math.max(3, Math.round(targetCount)));
      siteCount = n;

      const pad = 28;
      const cx = w * 0.5;
      const cy = h * 0.5;
      const maxR = Math.min(w, h) * 0.44;

      if (preset === 'phyllotaxis') {
        const goldenAngle = Math.PI * (3 - Math.sqrt(5));
        for (let i = 0; i < n; i++) {
          const r = maxR * Math.sqrt((i + 0.5) / n);
          const theta = i * goldenAngle;
          sx[i] = clampFinite(cx + Math.cos(theta) * r * (w / Math.min(w, h) * 0.82), pad, w - pad, cx);
          sy[i] = clampFinite(cy + Math.sin(theta) * r, pad, h - pad, cy);
        }
      } else if (preset === 'hex') {
        const aspect = w / h;
        const rows = Math.max(2, Math.round(Math.sqrt(n / aspect)));
        const cols = Math.max(2, Math.ceil(n / rows));
        const dx = (w - pad * 2) / Math.max(1, cols - 0.5);
        const dy = (h - pad * 2) / Math.max(1, rows - 1 || 1);
        let idx = 0;
        for (let r = 0; r < rows && idx < n; r++) {
          for (let c = 0; c < cols && idx < n; c++) {
            const ox = (r % 2) * dx * 0.5;
            sx[idx] = clampFinite(pad + c * dx + ox + (nextRand() - 0.5) * dx * 0.14, pad, w - pad, cx);
            sy[idx] = clampFinite(pad + r * dy + (nextRand() - 0.5) * dy * 0.14, pad, h - pad, cy);
            idx++;
          }
        }
      } else if (preset === 'concentric') {
        sx[0] = cx;
        sy[0] = cy;
        let idx = 1;
        let ring = 1;
        while (idx < n) {
          const ringCount = Math.min(n - idx, ring * 6);
          const r = (ring / Math.max(1, Math.ceil(Math.sqrt(n / 3)))) * maxR;
          for (let k = 0; k < ringCount && idx < n; k++) {
            const ang = (k / ringCount) * Math.PI * 2 + ring * 0.25;
            sx[idx] = clampFinite(cx + Math.cos(ang) * r, pad, w - pad, cx);
            sy[idx] = clampFinite(cy + Math.sin(ang) * r, pad, h - pad, cy);
            idx++;
          }
          ring++;
        }
      } else {
        for (let i = 0; i < n; i++) {
          sx[i] = pad + nextRand() * (w - pad * 2);
          sy[i] = pad + nextRand() * (h - pad * 2);
        }
      }

      for (let i = 0; i < n; i++) {
        const ang = nextRand() * Math.PI * 2;
        const spd = 0.5 + nextRand() * 0.7;
        vx[i] = Math.cos(ang) * spd;
        vy[i] = Math.sin(ang) * spd;
      }

      if (width > 0 && height > 0) {
        computeDelaunay();
      }
      host.setReadout('sites', String(siteCount), 'yellow');
    }

    function findNearestSite(px: number, py: number): number {
      let best = -1;
      let bestD2 = Infinity;
      for (let i = 0; i < siteCount; i++) {
        const dx = sx[i] - px;
        const dy = sy[i] - py;
        const d2 = dx * dx + dy * dy;
        if (d2 < bestD2) {
          bestD2 = d2;
          best = i;
        }
      }
      return best;
    }

    function pointInTriangle(px: number, py: number, t: number): boolean {
      const a = triA[t];
      const b = triB[t];
      const c = triC[t];
      const ax = sx[a];
      const ay = sy[a];
      const bx = sx[b];
      const by = sy[b];
      const cx = sx[c];
      const cy = sy[c];
      const d1 = (px - bx) * (ay - by) - (ax - bx) * (py - by);
      const d2 = (px - cx) * (by - cy) - (bx - cx) * (py - cy);
      const d3 = (px - ax) * (cy - ay) - (cx - ax) * (py - ay);
      const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
      const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
      return !(hasNeg && hasPos);
    }

    function addSiteAt(px: number, py: number): boolean {
      if (siteCount >= MAX_SITES || width <= 0 || height <= 0) return false;
      const x = clampFinite(px, 8, width - 8, width * 0.5);
      const y = clampFinite(py, 8, height - 8, height * 0.5);
      // Avoid exact duplicate coordinates
      for (let i = 0; i < siteCount; i++) {
        if (Math.hypot(sx[i] - x, sy[i] - y) < 6) return false;
      }
      const idx = siteCount++;
      sx[idx] = x;
      sy[idx] = y;
      const ang = nextRand() * Math.PI * 2;
      vx[idx] = Math.cos(ang) * 0.7;
      vy[idx] = Math.sin(ang) * 0.7;
      host.setParam('siteCount', Math.min(160, siteCount));
      host.setReadout('sites', String(siteCount), 'yellow');
      return true;
    }

    function applyPreset(id: string): void {
      if (!VALID_PRESETS.has(id as SeedPresetId)) return;
      activePreset = id as SeedPresetId;
      host.setActivePreset('preset', activePreset);
      seedSites(activePreset, siteCount);
    }

    seedSites('phyllotaxis', siteCount);

    return {
      resize(size: CanvasSize) {
        const hadSize = width > 0 && height > 0;
        const prevW = width || size.width;
        const prevH = height || size.height;
        width = size.width;
        height = size.height;
        if (width <= 0 || height <= 0) return;

        if (!hadSize) {
          seedSites(activePreset, siteCount);
        } else if (prevW > 0 && prevH > 0) {
          const rx = width / prevW;
          const ry = height / prevH;
          for (let i = 0; i < siteCount; i++) {
            sx[i] = clampFinite(sx[i] * rx, 8, width - 8, width * 0.5);
            sy[i] = clampFinite(sy[i] * ry, 8, height - 8, height * 0.5);
          }
          computeDelaunay();
        }
      },

      onControl(id, value) {
        switch (id) {
          case 'siteCount': {
            const next = Math.round(clampFinite(value, 12, MAX_SITES, 64));
            if (next !== siteCount) {
              seedSites(activePreset, next);
            }
            break;
          }
          case 'tool': {
            const raw = String(value);
            if (VALID_TOOLS.has(raw as GeoTool)) {
              tool = raw as GeoTool;
            }
            break;
          }
          case 'cellStyle': {
            const raw = String(value);
            if (VALID_STYLES.has(raw as CellStyle)) {
              cellStyle = raw as CellStyle;
            }
            break;
          }
          case 'showVoronoi':
            showVoronoi = Boolean(value);
            break;
          case 'showDelaunay':
            showDelaunay = Boolean(value);
            break;
          case 'showCircumcircles':
            showCircumcircles = Boolean(value);
            break;
          case 'autoLloyd':
            autoLloyd = Boolean(value);
            break;
          case 'drift':
            drift = Boolean(value);
            break;
          case 'driftSpeed':
            driftSpeed = clampFinite(value, 5, 80, 25);
            break;
        }
      },

      onPreset(controlId, presetId) {
        if (controlId === 'preset') {
          applyPreset(presetId);
        }
      },

      onAction(id) {
        if (id === 'lloydStep') {
          performLloydRelax(0.85);
        }
      },

      onReset() {
        draggedSite = -1;
        seedSites(activePreset, siteCount);
      },

      onPointerDown(p) {
        pointerSnapshot = p;
        if (width <= 0 || height <= 0) return;

        if (tool === 'drag') {
          const nearest = findNearestSite(p.x, p.y);
          if (nearest >= 0 && Math.hypot(sx[nearest] - p.x, sy[nearest] - p.y) < 24) {
            draggedSite = nearest;
          } else if (addSiteAt(p.x, p.y)) {
            draggedSite = siteCount - 1;
          } else {
            draggedSite = -1;
          }
        } else if (tool === 'add') {
          addSiteAt(p.x, p.y);
          lastStampX = p.x;
          lastStampY = p.y;
        }
      },

      onPointerMove(p) {
        pointerSnapshot = p;
        if (width <= 0 || height <= 0) return;

        if (draggedSite >= 0 && p.down) {
          sx[draggedSite] = clampFinite(p.x, 8, width - 8, width * 0.5);
          sy[draggedSite] = clampFinite(p.y, 8, height - 8, height * 0.5);
        } else if (tool === 'add' && p.down) {
          if (Math.hypot(p.x - lastStampX, p.y - lastStampY) > 26) {
            addSiteAt(p.x, p.y);
            lastStampX = p.x;
            lastStampY = p.y;
          }
        }
      },

      onPointerUp(p) {
        pointerSnapshot = p;
        draggedSite = -1;
      },

      onPointerLeave(p) {
        pointerSnapshot = p;
        draggedSite = -1;
        hoveredSite = -1;
        hoveredTri = -1;
      },

      onKeyDown(k) {
        if (k.code === 'Space') {
          k.preventDefault();
          host.setPaused(!host.isPaused());
        } else if (k.key === 'l' || k.key === 'L') {
          performLloydRelax(0.85);
        } else if (k.key === 'r' || k.key === 'R') {
          seedSites(activePreset, siteCount);
        }
      },

      update(dt, elapsed) {
        if (width <= 0 || height <= 0) return;
        const pad = 16;

        // Buoyant drift motion
        if (drift) {
          for (let i = 0; i < siteCount; i++) {
            if (i === draggedSite) continue;
            const swayX = Math.sin(elapsed * 0.7 + i * 1.13) * 0.25;
            const swayY = Math.cos(elapsed * 0.63 + i * 0.91) * 0.25;
            let nx = sx[i] + (vx[i] + swayX) * driftSpeed * dt;
            let ny = sy[i] + (vy[i] + swayY) * driftSpeed * dt;

            if (nx < pad) {
              nx = pad;
              vx[i] = Math.abs(vx[i]);
            } else if (nx > width - pad) {
              nx = width - pad;
              vx[i] = -Math.abs(vx[i]);
            }
            if (ny < pad) {
              ny = pad;
              vy[i] = Math.abs(vy[i]);
            } else if (ny > height - pad) {
              ny = height - pad;
              vy[i] = -Math.abs(vy[i]);
            }
            sx[i] = nx;
            sy[i] = ny;
          }
        }

        // Interactive cursor repeller force field
        if (tool === 'repel' && pointerSnapshot.inside && pointerSnapshot.down) {
          const radius = 150;
          const r2Max = radius * radius;
          for (let i = 0; i < siteCount; i++) {
            const dx = sx[i] - pointerSnapshot.x;
            const dy = sy[i] - pointerSnapshot.y;
            const d2 = dx * dx + dy * dy;
            if (d2 > 1 && d2 < r2Max) {
              const dist = Math.sqrt(d2);
              const push = ((1 - dist / radius) * 260) * dt;
              sx[i] = clampFinite(sx[i] + (dx / dist) * push, pad, width - pad, sx[i]);
              sy[i] = clampFinite(sy[i] + (dy / dist) * push, pad, height - pad, sy[i]);
            }
          }
        }

        computeDelaunay();

        if (autoLloyd) {
          computeCellCentroids();
          const blend = Math.min(0.35, dt * 4.2);
          for (let i = 0; i < siteCount; i++) {
            if (i === draggedSite) continue;
            sx[i] += (cellCx[i] - sx[i]) * blend;
            sy[i] += (cellCy[i] - sy[i]) * blend;
          }
          computeDelaunay();
        }

        // Track hovered site and enclosing Delaunay triangle for live inspection
        if (pointerSnapshot.inside) {
          hoveredSite = findNearestSite(pointerSnapshot.x, pointerSnapshot.y);
          hoveredTri = -1;
          for (let t = 0; t < triCount; t++) {
            if (pointInTriangle(pointerSnapshot.x, pointerSnapshot.y, t)) {
              hoveredTri = t;
              break;
            }
          }
        } else {
          hoveredSite = -1;
          hoveredTri = -1;
        }

        if (elapsed - lastReadoutTime >= 0.2) {
          lastReadoutTime = elapsed;
          host.setReadout('sites', String(siteCount), 'yellow');
          host.setReadout('tris', String(triCount), 'cyan');
          host.setReadout('valence', avgDegree.toFixed(2), 'lime');
        }
      },

      render() {
        const ctx = host.ctx2d;
        if (!ctx || width <= 0 || height <= 0) return;

        ctx.fillStyle = '#050608';
        ctx.fillRect(0, 0, width, height);

        const avgCellArea = Math.max(1, (width * height) / Math.max(1, siteCount));

        // 1. Clipped Dual Voronoi Polygons
        if (showVoronoi && siteCount >= 3) {
          for (let i = 0; i < siteCount; i++) {
            const vLen = buildClippedVoronoiCell(i);
            if (vLen < 3) continue;

            // Compute polygon area inline for shading
            let area2 = 0;
            for (let v = 0; v < vLen; v++) {
              const nv = v + 1 === vLen ? 0 : v + 1;
              area2 += poly.xA[v] * poly.yA[nv] - poly.xA[nv] * poly.yA[v];
            }
            const area = Math.abs(area2) * 0.5;
            const isHovered = i === hoveredSite;

            ctx.beginPath();
            ctx.moveTo(poly.xA[0], poly.yA[0]);
            for (let v = 1; v < vLen; v++) {
              ctx.lineTo(poly.xA[v], poly.yA[v]);
            }
            ctx.closePath();

            if (cellStyle !== 'wireframe') {
              if (cellStyle === 'area') {
                const ratio = clampFinite(area / (avgCellArea * 1.8), 0, 1, 0.5);
                const hue = 195 + ratio * 135;
                ctx.fillStyle = isHovered
                  ? 'rgba(255, 230, 0, 0.26)'
                  : `hsla(${hue.toFixed(0)}, 78%, ${Math.round(14 + (1 - ratio) * 14)}%, 0.42)`;
              } else if (cellStyle === 'valence') {
                const deg = valence[i];
                const hue = deg === 6 ? 165 : deg < 6 ? 330 : 48;
                ctx.fillStyle = isHovered
                  ? 'rgba(255, 230, 0, 0.28)'
                  : `hsla(${hue}, 82%, 22%, 0.42)`;
              } else {
                const hue = (i * 137.508) % 360;
                ctx.fillStyle = isHovered
                  ? 'rgba(255, 230, 0, 0.3)'
                  : `hsla(${hue.toFixed(0)}, 85%, 24%, 0.36)`;
              }
              ctx.fill();
            } else if (isHovered) {
              ctx.fillStyle = 'rgba(255, 230, 0, 0.16)';
              ctx.fill();
            }

            ctx.strokeStyle = isHovered ? '#ffe600' : 'rgba(255, 230, 0, 0.58)';
            ctx.lineWidth = isHovered ? 2.2 : 1.1;
            ctx.stroke();
          }
        }

        // 2. Delaunay Triangulation Mesh
        if (showDelaunay && triCount > 0) {
          ctx.strokeStyle = 'rgba(0, 240, 255, 0.42)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          for (let t = 0; t < triCount; t++) {
            const a = triA[t];
            const b = triB[t];
            const c = triC[t];
            ctx.moveTo(sx[a], sy[a]);
            ctx.lineTo(sx[b], sy[b]);
            ctx.lineTo(sx[c], sy[c]);
            ctx.lineTo(sx[a], sy[a]);
          }
          ctx.stroke();
        }

        // 3. Optional Global Circumcircles
        if (showCircumcircles && triCount > 0) {
          ctx.strokeStyle = 'rgba(255, 42, 133, 0.22)';
          ctx.lineWidth = 1;
          for (let t = 0; t < triCount; t++) {
            const r = Math.sqrt(triR2[t]);
            if (r > 1 && r < Math.max(width, height) * 1.5) {
              ctx.beginPath();
              ctx.arc(triCx[t], triCy[t], r, 0, Math.PI * 2);
              ctx.stroke();
            }
          }
        }

        // 4. Live Circumcircle Inspection (hovered triangle)
        if (hoveredTri >= 0 && (tool === 'inspect' || showCircumcircles)) {
          const t = hoveredTri;
          const a = triA[t];
          const b = triB[t];
          const c = triC[t];
          const r = Math.sqrt(triR2[t]);

          ctx.fillStyle = 'rgba(0, 240, 255, 0.14)';
          ctx.beginPath();
          ctx.moveTo(sx[a], sy[a]);
          ctx.lineTo(sx[b], sy[b]);
          ctx.lineTo(sx[c], sy[c]);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#00f0ff';
          ctx.lineWidth = 2;
          ctx.stroke();

          if (r > 1 && r < Math.max(width, height) * 3) {
            ctx.strokeStyle = '#ff2a85';
            ctx.lineWidth = 1.8;
            ctx.setLineDash([5, 4]);
            ctx.beginPath();
            ctx.arc(triCx[t], triCy[t], r, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);

            // Circumcenter cross
            ctx.fillStyle = '#ff2a85';
            ctx.fillRect(triCx[t] - 3, triCy[t] - 3, 6, 6);
          }
        }

        // 5. Seed Points
        for (let i = 0; i < siteCount; i++) {
          const isHot = i === hoveredSite || i === draggedSite;
          ctx.fillStyle = isHot ? '#ff2a85' : '#ffe600';
          ctx.beginPath();
          ctx.arc(sx[i], sy[i], isHot ? 5.2 : 3.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#050608';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }

        // Repel tool aura
        if (tool === 'repel' && pointerSnapshot.inside && pointerSnapshot.down) {
          ctx.strokeStyle = 'rgba(255, 42, 133, 0.65)';
          ctx.lineWidth = 1.8;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.arc(pointerSnapshot.x, pointerSnapshot.y, 150, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      },

      dispose() {
        draggedSite = -1;
        hoveredSite = -1;
        hoveredTri = -1;
      },
    };
  },
};

export default delaunayVoronoiPlugin;
