/**
 * Delaunay Triangulation & Voronoi Dual Graph Pure Functional Core.
 * - Bowyer-Watson incremental Delaunay triangulation algorithm
 * - Exact circumcircle and circumcenter calculation
 * - Super-triangle vertex pruning
 * - Dual Voronoi shared-edge extraction
 * - Lloyd centroid relaxation via Shoelace polygon centroiding
 * - Proximity Graph Subgraphs: Gabriel Graph, Urquhart Graph, Euclidean Minimum Spanning Tree (EMST)
 * - Circumcircle Empty-Circle Inspector (hover triangle lookup & circumradius)
 * - Spatial seed presets (Random, Hexagonal Lattice, Fibonacci Phyllotaxis, Ring / Cluster, Uniform Grid)
 */

export interface DelaunayResult {
  triangles: Uint32Array; // triCount * 3 site indices
  circumcenters: Float32Array; // triCount * 2 circumcenter coordinates [cx, cy]
  circumradiiSq: Float32Array; // triCount squared circumradii [rSq]
  voronoiEdges: Float32Array; // voronoiEdgeCount * 4 coordinates [x1, y1, x2, y2]
  voronoiEdgeCount: number;
  triCount: number;
}

export interface ProximitySubgraphs {
  gabrielEdges: Uint32Array; // gabrielCount * 2 site indices [u, v]
  gabrielCount: number;
  urquhartEdges: Uint32Array; // urquhartCount * 2 site indices [u, v]
  urquhartCount: number;
  emstEdges: Uint32Array; // emstCount * 2 site indices [u, v]
  emstCount: number;
  emstTotalLength: number;
}

export interface CircumcircleInspection {
  triIndex: number;
  p1: number;
  p2: number;
  p3: number;
  cx: number;
  cy: number;
  radius: number;
  minAngleDeg: number;
}

export type SeedPreset = 'random' | 'hex' | 'spiral' | 'ring' | 'grid';

interface InternalTriangle {
  p1: number;
  p2: number;
  p3: number;
  cx: number;
  cy: number;
  rSq: number;
}

export function calcCircumcircle(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  x3: number,
  y3: number,
): { cx: number; cy: number; rSq: number } {
  const d = 2 * (x1 * (y2 - y3) + x2 * (y3 - y1) + x3 * (y1 - y2));
  if (!Number.isFinite(d) || Math.abs(d) < 1e-8) {
    const fallbackCx = (x1 + x2 + x3) / 3;
    const fallbackCy = (y1 + y2 + y3) / 3;
    return {
      cx: Number.isFinite(fallbackCx) ? fallbackCx : 0,
      cy: Number.isFinite(fallbackCy) ? fallbackCy : 0,
      rSq: -1,
    };
  }

  const p1Sq = x1 * x1 + y1 * y1;
  const p2Sq = x2 * x2 + y2 * y2;
  const p3Sq = x3 * x3 + y3 * y3;

  const cx = (p1Sq * (y2 - y3) + p2Sq * (y3 - y1) + p3Sq * (y1 - y2)) / d;
  const cy = (p1Sq * (x3 - x2) + p2Sq * (x1 - x3) + p3Sq * (x2 - x1)) / d;
  const rSq = (x1 - cx) * (x1 - cx) + (y1 - cy) * (y1 - cy);

  return { cx, cy, rSq };
}

/**
 * Computes Delaunay triangulation, circumcenters, circumradii, and dual Voronoi edges using Bowyer-Watson.
 */
export function computeDelaunayTriangulation(
  px: Float32Array,
  py: Float32Array,
  count: number,
  width: number,
  height: number,
): DelaunayResult {
  const safeCount =
    Number.isFinite(count) && count > 0 ? Math.min(Math.floor(count), px.length, py.length) : 0;
  if (safeCount < 3) {
    return {
      triangles: new Uint32Array(0),
      circumcenters: new Float32Array(0),
      circumradiiSq: new Float32Array(0),
      voronoiEdges: new Float32Array(0),
      voronoiEdgeCount: 0,
      triCount: 0,
    };
  }

  let minX = 0;
  let maxX = Number.isFinite(width) && width > 0 ? Math.min(1e7, width) : 1;
  let minY = 0;
  let maxY = Number.isFinite(height) && height > 0 ? Math.min(1e7, height) : 1;
  for (let i = 0; i < safeCount; i++) {
    const x = px[i];
    const y = py[i];
    if (Number.isFinite(x) && Number.isFinite(y) && Math.abs(x) <= 1e7 && Math.abs(y) <= 1e7) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  const span = Math.max(10, maxX - minX, maxY - minY) * 10;
  const midX = (minX + maxX) * 0.5;
  const midY = (minY + maxY) * 0.5;

  // Extend point arrays conceptually with enclosing super-triangle vertices
  const st0X = midX - span * 2, st0Y = midY - span;
  const st1X = midX + span * 2, st1Y = midY - span;
  const st2X = midX, st2Y = midY + span * 2;

  const getX = (idx: number) => {
    if (idx < safeCount) return px[idx];
    if (idx === safeCount) return st0X;
    if (idx === safeCount + 1) return st1X;
    return st2X;
  };

  const getY = (idx: number) => {
    if (idx < safeCount) return py[idx];
    if (idx === safeCount) return st0Y;
    if (idx === safeCount + 1) return st1Y;
    return st2Y;
  };

  const stCircle = calcCircumcircle(st0X, st0Y, st1X, st1Y, st2X, st2Y);
  let triList: InternalTriangle[] = [
    {
      p1: safeCount,
      p2: safeCount + 1,
      p3: safeCount + 2,
      cx: stCircle.cx,
      cy: stCircle.cy,
      rSq: stCircle.rSq,
    },
  ];

  const insertedIndices: number[] = [];

  for (let i = 0; i < safeCount; i++) {
    const curX = px[i];
    const curY = py[i];
    if (!Number.isFinite(curX) || !Number.isFinite(curY)) continue;

    let isDuplicate = false;
    for (let k = 0; k < insertedIndices.length; k++) {
      const prevIdx = insertedIndices[k];
      const dxDup = curX - px[prevIdx];
      const dyDup = curY - py[prevIdx];
      if (dxDup * dxDup + dyDup * dyDup < 1e-8) {
        isDuplicate = true;
        break;
      }
    }
    if (isDuplicate) continue;
    insertedIndices.push(i);

    const badTriangles: InternalTriangle[] = [];
    const validTriangles: InternalTriangle[] = [];

    for (let t = 0; t < triList.length; t++) {
      const tri = triList[t];
      const dx = curX - tri.cx;
      const dy = curY - tri.cy;
      if (tri.rSq >= 0 && dx * dx + dy * dy <= tri.rSq) {
        badTriangles.push(tri);
      } else {
        validTriangles.push(tri);
      }
    }

    // Find boundary of the polygonal hole
    const edges: Array<{ a: number; b: number }> = [];
    for (let b = 0; b < badTriangles.length; b++) {
      const bt = badTriangles[b];
      const triEdges = [
        { a: bt.p1, b: bt.p2 },
        { a: bt.p2, b: bt.p3 },
        { a: bt.p3, b: bt.p1 },
      ];

      for (let e = 0; e < 3; e++) {
        const edge = triEdges[e];
        let shared = false;
        for (let other = 0; other < badTriangles.length; other++) {
          if (b === other) continue;
          const ot = badTriangles[other];
          if (
            (ot.p1 === edge.a && ot.p2 === edge.b) || (ot.p1 === edge.b && ot.p2 === edge.a) ||
            (ot.p2 === edge.a && ot.p3 === edge.b) || (ot.p2 === edge.b && ot.p3 === edge.a) ||
            (ot.p3 === edge.a && ot.p1 === edge.b) || (ot.p3 === edge.b && ot.p1 === edge.a)
          ) {
            shared = true;
            break;
          }
        }
        if (!shared) {
          edges.push(edge);
        }
      }
    }

    triList = validTriangles;

    for (let e = 0; e < edges.length; e++) {
      const edge = edges[e];
      const cc = calcCircumcircle(
        getX(edge.a),
        getY(edge.a),
        getX(edge.b),
        getY(edge.b),
        curX,
        curY,
      );
      triList.push({
        p1: edge.a,
        p2: edge.b,
        p3: i,
        cx: cc.cx,
        cy: cc.cy,
        rSq: cc.rSq,
      });
    }
  }

  // Remove triangles connected to supertriangle vertices or degenerate collinear slivers
  const finalTriangles = triList.filter(
    (t) => t.p1 < safeCount && t.p2 < safeCount && t.p3 < safeCount && t.rSq > 0 && Number.isFinite(t.rSq),
  );

  const triCount = finalTriangles.length;
  const triangles = new Uint32Array(triCount * 3);
  const circumcenters = new Float32Array(triCount * 2);
  const circumradiiSq = new Float32Array(triCount);

  for (let i = 0; i < triCount; i++) {
    const t = finalTriangles[i];
    triangles[i * 3] = t.p1;
    triangles[i * 3 + 1] = t.p2;
    triangles[i * 3 + 2] = t.p3;

    circumcenters[i * 2] = t.cx;
    circumcenters[i * 2 + 1] = t.cy;
    circumradiiSq[i] = t.rSq;
  }

  // Extract dual Voronoi edges (connecting circumcenters of triangles sharing an edge)
  const voronoiList: number[] = [];
  for (let i = 0; i < triCount; i++) {
    const t1 = finalTriangles[i];
    for (let j = i + 1; j < triCount; j++) {
      const t2 = finalTriangles[j];
      let sharedCount = 0;
      if (t1.p1 === t2.p1 || t1.p1 === t2.p2 || t1.p1 === t2.p3) sharedCount++;
      if (t1.p2 === t2.p1 || t1.p2 === t2.p2 || t1.p2 === t2.p3) sharedCount++;
      if (t1.p3 === t2.p1 || t1.p3 === t2.p2 || t1.p3 === t2.p3) sharedCount++;
      if (sharedCount === 2) {
        voronoiList.push(t1.cx, t1.cy, t2.cx, t2.cy);
      }
    }
  }

  const voronoiEdges = new Float32Array(voronoiList);
  const voronoiEdgeCount = voronoiList.length >>> 2;

  return {
    triangles,
    circumcenters,
    circumradiiSq,
    voronoiEdges,
    voronoiEdgeCount,
    triCount,
  };
}

/**
 * Relaxes generator sites toward their dual Voronoi cell centroids (Lloyd step).
 * Uses exact Shoelace polygon centroiding with arithmetic mean fallback for thin cells,
 * and damps velocity vectors (vx, vy) if provided.
 * Returns RMS displacement.
 */
export function stepLloydRelaxation(
  px: Float32Array,
  py: Float32Array,
  count: number,
  triangles: Uint32Array,
  circumcenters: Float32Array,
  triCount: number,
  width: number,
  height: number,
  alpha = 0.75,
  vx?: Float32Array,
  vy?: Float32Array,
): number {
  if (
    !Number.isFinite(count) ||
    !Number.isFinite(triCount) ||
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0
  ) {
    return 0;
  }
  const safeCount = Math.min(Math.floor(count), px.length, py.length);
  const safeTriCount = Math.min(
    Math.floor(triCount),
    Math.floor(triangles.length / 3),
    Math.floor(circumcenters.length / 2),
  );
  if (safeCount <= 0 || safeTriCount <= 0) return 0;
  const safeAlpha = Number.isFinite(alpha) ? alpha : 0.75;
  const padX = Math.min(20, width * 0.25);
  const padY = Math.min(20, height * 0.25);

  // Group circumcenters by incident site
  const siteCircum: Array<Array<{ cx: number; cy: number }>> = Array.from(
    { length: safeCount },
    () => [],
  );

  for (let t = 0; t < safeTriCount; t++) {
    const p1 = triangles[t * 3];
    const p2 = triangles[t * 3 + 1];
    const p3 = triangles[t * 3 + 2];
    const rawCx = circumcenters[t * 2];
    const rawCy = circumcenters[t * 2 + 1];
    if (!Number.isFinite(rawCx) || !Number.isFinite(rawCy)) continue;

    const cx = Math.max(0, Math.min(width, rawCx));
    const cy = Math.max(0, Math.min(height, rawCy));

    if (p1 < safeCount) siteCircum[p1].push({ cx, cy });
    if (p2 < safeCount) siteCircum[p2].push({ cx, cy });
    if (p3 < safeCount) siteCircum[p3].push({ cx, cy });
  }

  let totalSqDisp = 0;

  for (let i = 0; i < safeCount; i++) {
    const pts = siteCircum[i];
    if (pts.length < 3) continue;

    const sx = px[i];
    const sy = py[i];
    if (!Number.isFinite(sx) || !Number.isFinite(sy)) continue;

    // Sort radially around site
    pts.sort((a, b) => Math.atan2(a.cy - sy, a.cx - sx) - Math.atan2(b.cy - sy, b.cx - sx));

    // Polygon centroid via Shoelace formula
    let signedArea = 0;
    let centroidX = 0;
    let centroidY = 0;
    const n = pts.length;

    for (let j = 0; j < n; j++) {
      const x0 = pts[j].cx;
      const y0 = pts[j].cy;
      const x1 = pts[(j + 1) % n].cx;
      const y1 = pts[(j + 1) % n].cy;
      const cross = x0 * y1 - x1 * y0;
      signedArea += cross;
      centroidX += (x0 + x1) * cross;
      centroidY += (y0 + y1) * cross;
    }

    signedArea *= 0.5;

    let targetX = sx;
    let targetY = sy;

    if (Math.abs(signedArea) > 1e-4) {
      targetX = centroidX / (6 * signedArea);
      targetY = centroidY / (6 * signedArea);
    } else {
      let sumX = 0;
      let sumY = 0;
      for (let j = 0; j < n; j++) {
        sumX += pts[j].cx;
        sumY += pts[j].cy;
      }
      targetX = sumX / n;
      targetY = sumY / n;
    }

    const clampedX = Math.max(padX, Math.min(width - padX, targetX));
    const clampedY = Math.max(padY, Math.min(height - padY, targetY));

    if (Number.isFinite(clampedX) && Number.isFinite(clampedY)) {
      const dx = (clampedX - sx) * safeAlpha;
      const dy = (clampedY - sy) * safeAlpha;

      px[i] = sx + dx;
      py[i] = sy + dy;

      totalSqDisp += dx * dx + dy * dy;
    }

    if (vx && vy && i < vx.length && i < vy.length) {
      vx[i] *= 0.2;
      vy[i] *= 0.2;
    }
  }

  return Math.sqrt(totalSqDisp / Math.max(1, safeCount));
}

/**
 * Computes classical computational-geometry subgraphs of the Delaunay triangulation:
 * 1. Urquhart Graph: obtained by removing the longest edge from every Delaunay triangle.
 * 2. Gabriel Graph: subset of Delaunay edges (u,v) whose diametral circle contains no other site.
 * 3. Euclidean Minimum Spanning Tree (EMST): Kruskal's algorithm on the Delaunay edge set.
 */
export function computeProximitySubgraphs(
  px: Float32Array,
  py: Float32Array,
  count: number,
  triangles: Uint32Array,
  triCount: number,
): ProximitySubgraphs {
  const safeCount =
    Number.isFinite(count) && count > 0 ? Math.min(Math.floor(count), px.length, py.length) : 0;
  const safeTriCount =
    Number.isFinite(triCount) && triCount > 0
      ? Math.min(Math.floor(triCount), Math.floor(triangles.length / 3))
      : 0;
  if (safeCount < 2 || safeTriCount <= 0) {
    return {
      gabrielEdges: new Uint32Array(0),
      gabrielCount: 0,
      urquhartEdges: new Uint32Array(0),
      urquhartCount: 0,
      emstEdges: new Uint32Array(0),
      emstCount: 0,
      emstTotalLength: 0,
    };
  }
  count = safeCount;
  triCount = safeTriCount;

  const edgeKey = (u: number, v: number) => (u < v ? (u << 16) | v : (v << 16) | u);
  const uniqueEdgeMap = new Map<number, { u: number; v: number; dSq: number }>();
  const longestInSomeTri = new Set<number>();

  for (let t = 0; t < triCount; t++) {
    const a = triangles[t * 3];
    const b = triangles[t * 3 + 1];
    const c = triangles[t * 3 + 2];
    if (a >= count || b >= count || c >= count) continue;

    const dab = (px[a] - px[b]) * (px[a] - px[b]) + (py[a] - py[b]) * (py[a] - py[b]);
    const dbc = (px[b] - px[c]) * (px[b] - px[c]) + (py[b] - py[c]) * (py[b] - py[c]);
    const dca = (px[c] - px[a]) * (px[c] - px[a]) + (py[c] - py[a]) * (py[c] - py[a]);

    const kab = edgeKey(a, b);
    const kbc = edgeKey(b, c);
    const kca = edgeKey(c, a);

    if (!uniqueEdgeMap.has(kab)) uniqueEdgeMap.set(kab, { u: Math.min(a, b), v: Math.max(a, b), dSq: dab });
    if (!uniqueEdgeMap.has(kbc)) uniqueEdgeMap.set(kbc, { u: Math.min(b, c), v: Math.max(b, c), dSq: dbc });
    if (!uniqueEdgeMap.has(kca)) uniqueEdgeMap.set(kca, { u: Math.min(c, a), v: Math.max(c, a), dSq: dca });

    if (dab >= dbc && dab >= dca) {
      longestInSomeTri.add(kab);
    } else if (dbc >= dab && dbc >= dca) {
      longestInSomeTri.add(kbc);
    } else {
      longestInSomeTri.add(kca);
    }
  }

  const allEdges = Array.from(uniqueEdgeMap.entries());
  const urquhartList: number[] = [];
  const gabrielList: number[] = [];

  for (let i = 0; i < allEdges.length; i++) {
    const [key, e] = allEdges[i];
    if (!longestInSomeTri.has(key)) {
      urquhartList.push(e.u, e.v);
    }

    // Gabriel test: diametral disk centered at midpoint of (u, v) with radius^2 = dSq / 4
    const mx = 0.5 * (px[e.u] + px[e.v]);
    const my = 0.5 * (py[e.u] + py[e.v]);
    const radSq = e.dSq * 0.25 - 1e-4;
    let emptyDisk = true;
    for (let k = 0; k < count; k++) {
      if (k === e.u || k === e.v) continue;
      const dx = px[k] - mx;
      const dy = py[k] - my;
      if (dx * dx + dy * dy < radSq) {
        emptyDisk = false;
        break;
      }
    }
    if (emptyDisk) {
      gabrielList.push(e.u, e.v);
    }
  }

  // Kruskal's algorithm for Euclidean Minimum Spanning Tree (EMST is a subgraph of Delaunay)
  const sortedEdges = allEdges.map((entry) => entry[1]).sort((a, b) => a.dSq - b.dSq);
  const parent = new Int32Array(count);
  for (let i = 0; i < count; i++) parent[i] = i;

  const find = (x: number): number => {
    let root = x;
    while (parent[root] !== root) root = parent[root];
    let curr = x;
    while (curr !== root) {
      const nxt = parent[curr];
      parent[curr] = root;
      curr = nxt;
    }
    return root;
  };

  const emstList: number[] = [];
  let emstTotalLength = 0;
  for (let i = 0; i < sortedEdges.length; i++) {
    const e = sortedEdges[i];
    const ru = find(e.u);
    const rv = find(e.v);
    if (ru !== rv) {
      parent[ru] = rv;
      emstList.push(e.u, e.v);
      emstTotalLength += Math.sqrt(e.dSq);
      if (emstList.length >= (count - 1) * 2) break;
    }
  }

  return {
    gabrielEdges: new Uint32Array(gabrielList),
    gabrielCount: gabrielList.length >>> 1,
    urquhartEdges: new Uint32Array(urquhartList),
    urquhartCount: urquhartList.length >>> 1,
    emstEdges: new Uint32Array(emstList),
    emstCount: emstList.length >>> 1,
    emstTotalLength,
  };
}

/**
 * Finds the Delaunay triangle containing (hx, hy) (or closest circumcenter/centroid)
 * and returns its Empty-Circle circumcircle geometry and minimum interior angle.
 */
export function inspectHoveredTriangle(
  px: Float32Array,
  py: Float32Array,
  count: number,
  triangles: Uint32Array,
  circumcenters: Float32Array,
  circumradiiSq: Float32Array,
  triCount: number,
  hx: number,
  hy: number,
): CircumcircleInspection | null {
  const safeCount =
    Number.isFinite(count) && count > 0 ? Math.min(Math.floor(count), px.length, py.length) : 0;
  const safeTriCount =
    Number.isFinite(triCount) && triCount > 0
      ? Math.min(
          Math.floor(triCount),
          Math.floor(triangles.length / 3),
          Math.floor(circumcenters.length / 2),
          circumradiiSq.length,
        )
      : 0;
  if (safeTriCount <= 0 || safeCount < 3 || !Number.isFinite(hx) || !Number.isFinite(hy)) {
    return null;
  }
  count = safeCount;
  triCount = safeTriCount;

  let foundTri = -1;

  // Point-in-triangle barycentric test
  for (let t = 0; t < triCount; t++) {
    const p1 = triangles[t * 3];
    const p2 = triangles[t * 3 + 1];
    const p3 = triangles[t * 3 + 2];
    if (p1 >= count || p2 >= count || p3 >= count) continue;

    const x1 = px[p1], y1 = py[p1];
    const x2 = px[p2], y2 = py[p2];
    const x3 = px[p3], y3 = py[p3];

    const d1 = (hx - x2) * (y1 - y2) - (x1 - x2) * (hy - y2);
    const d2 = (hx - x3) * (y2 - y3) - (x2 - x3) * (hy - y3);
    const d3 = (hx - x1) * (y3 - y1) - (x3 - x1) * (hy - y1);

    const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
    const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
    if (!(hasNeg && hasPos)) {
      foundTri = t;
      break;
    }
  }

  if (foundTri === -1) return null;

  const p1 = triangles[foundTri * 3];
  const p2 = triangles[foundTri * 3 + 1];
  const p3 = triangles[foundTri * 3 + 2];
  const cx = circumcenters[foundTri * 2];
  const cy = circumcenters[foundTri * 2 + 1];
  const rSq = circumradiiSq[foundTri];

  const aSq = (px[p2] - px[p3]) ** 2 + (py[p2] - py[p3]) ** 2;
  const bSq = (px[p1] - px[p3]) ** 2 + (py[p1] - py[p3]) ** 2;
  const cSq = (px[p1] - px[p2]) ** 2 + (py[p1] - py[p2]) ** 2;
  const a = Math.sqrt(aSq);
  const b = Math.sqrt(bSq);
  const c = Math.sqrt(cSq);

  const cosA = Math.max(-1, Math.min(1, (bSq + cSq - aSq) / Math.max(1e-8, 2 * b * c)));
  const cosB = Math.max(-1, Math.min(1, (aSq + cSq - bSq) / Math.max(1e-8, 2 * a * c)));
  const cosC = Math.max(-1, Math.min(1, (aSq + bSq - cSq) / Math.max(1e-8, 2 * a * b)));

  const minRad = Math.min(Math.acos(cosA), Math.acos(cosB), Math.acos(cosC));
  const minAngleDeg = (minRad * 180) / Math.PI;

  return {
    triIndex: foundTri,
    p1,
    p2,
    p3,
    cx,
    cy,
    radius: Math.sqrt(Math.max(0, rSq)),
    minAngleDeg,
  };
}

/**
 * Populates generator site coordinates for deterministic/structured geometric presets.
 */
export function generateSeedPreset(
  preset: SeedPreset,
  targetCount: number,
  width: number,
  height: number,
  px: Float32Array,
  py: Float32Array,
  vx: Float32Array,
  vy: Float32Array,
  maxSites: number,
): number {
  const rawCap = Number.isFinite(maxSites) ? Math.max(0, Math.floor(maxSites)) : 0;
  const capacity = Math.min(rawCap, px.length, py.length, vx.length, vy.length);
  if (capacity < 1) return 0;
  const rawTarget = Number.isFinite(targetCount) ? Math.floor(targetCount) : 3;
  const n = Math.min(capacity, Math.max(Math.min(3, capacity), rawTarget));
  const w = Number.isFinite(width) && width > 0 ? Math.max(100, width) : 400;
  const h = Number.isFinite(height) && height > 0 ? Math.max(100, height) : 400;
  maxSites = capacity;
  const pad = 28;
  const cx = w * 0.5;
  const cy = h * 0.5;

  let actualCount = 0;

  if (preset === 'hex') {
    const cols = Math.max(3, Math.round(Math.sqrt(n * (w / h))));
    const rows = Math.max(3, Math.ceil(n / cols));
    const dx = (w - pad * 2) / Math.max(1, cols - 1);
    const dy = (h - pad * 2) / Math.max(1, rows - 1);
    for (let r = 0; r < rows && actualCount < maxSites; r++) {
      for (let c = 0; c < cols && actualCount < n; c++) {
        const offset = (r % 2) * (dx * 0.48);
        const x = Math.min(w - pad, Math.max(pad, pad + c * dx + offset + (Math.random() - 0.5) * 1.5));
        const y = Math.min(h - pad, Math.max(pad, pad + r * dy + (Math.random() - 0.5) * 1.5));
        px[actualCount] = x;
        py[actualCount] = y;
        vx[actualCount] = (Math.random() - 0.5) * 1.2;
        vy[actualCount] = (Math.random() - 0.5) * 1.2;
        actualCount++;
      }
    }
    return actualCount;
  }

  if (preset === 'grid') {
    const cols = Math.max(3, Math.round(Math.sqrt(n * (w / h))));
    const rows = Math.max(3, Math.ceil(n / cols));
    const dx = (w - pad * 2) / Math.max(1, cols - 1);
    const dy = (h - pad * 2) / Math.max(1, rows - 1);
    for (let r = 0; r < rows && actualCount < maxSites; r++) {
      for (let c = 0; c < cols && actualCount < n; c++) {
        // Tiny jitter prevents degenerate 4-cocircular point configurations
        px[actualCount] = pad + c * dx + (Math.random() - 0.5) * 2.5;
        py[actualCount] = pad + r * dy + (Math.random() - 0.5) * 2.5;
        vx[actualCount] = (Math.random() - 0.5) * 1.2;
        vy[actualCount] = (Math.random() - 0.5) * 1.2;
        actualCount++;
      }
    }
    return actualCount;
  }

  if (preset === 'spiral') {
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const maxR = Math.min(w, h) * 0.43;
    for (let i = 0; i < n; i++) {
      const r = maxR * Math.sqrt((i + 0.5) / n);
      const theta = i * goldenAngle;
      px[actualCount] = cx + r * Math.cos(theta);
      py[actualCount] = cy + r * Math.sin(theta);
      vx[actualCount] = -Math.sin(theta) * 0.9;
      vy[actualCount] = Math.cos(theta) * 0.9;
      actualCount++;
    }
    return actualCount;
  }

  if (preset === 'ring') {
    const outerR = Math.min(w, h) * 0.4;
    const innerR = outerR * 0.45;
    const outerCount = Math.floor(n * 0.65);
    const innerCount = n - outerCount;
    for (let i = 0; i < outerCount; i++) {
      const a = (i / outerCount) * Math.PI * 2;
      px[actualCount] = cx + Math.cos(a) * outerR + (Math.random() - 0.5) * 4;
      py[actualCount] = cy + Math.sin(a) * outerR + (Math.random() - 0.5) * 4;
      vx[actualCount] = -Math.sin(a) * 1.0;
      vy[actualCount] = Math.cos(a) * 1.0;
      actualCount++;
    }
    for (let i = 0; i < innerCount; i++) {
      const a = (i / Math.max(1, innerCount)) * Math.PI * 2 + 0.3;
      px[actualCount] = cx + Math.cos(a) * innerR + (Math.random() - 0.5) * 4;
      py[actualCount] = cy + Math.sin(a) * innerR + (Math.random() - 0.5) * 4;
      vx[actualCount] = Math.sin(a) * 0.8;
      vy[actualCount] = -Math.cos(a) * 0.8;
      actualCount++;
    }
    return actualCount;
  }

  // Default: random distribution with minimum separation guard
  const minDistSq = 16;
  let guard = 0;
  while (actualCount < n && guard < n * 25) {
    guard++;
    const x = Math.random() * (w - pad * 2) + pad;
    const y = Math.random() * (h - pad * 2) + pad;
    let tooClose = false;
    for (let j = 0; j < actualCount; j++) {
      const dx = px[j] - x;
      const dy = py[j] - y;
      if (dx * dx + dy * dy < minDistSq) {
        tooClose = true;
        break;
      }
    }
    if (!tooClose) {
      px[actualCount] = x;
      py[actualCount] = y;
      vx[actualCount] = (Math.random() - 0.5) * 1.5;
      vy[actualCount] = (Math.random() - 0.5) * 1.5;
      actualCount++;
    }
  }
  return actualCount;
}

