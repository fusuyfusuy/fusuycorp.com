/**
 * Delaunay Triangulation & Voronoi Dual Graph Pure Functional Core.
 * - Bowyer-Watson incremental Delaunay triangulation algorithm
 * - Exact circumcircle and circumcenter calculation
 * - Super-triangle vertex pruning
 * - Lloyd centroid relaxation via Shoelace polygon centroiding
 */

export interface DelaunayResult {
  triangles: Uint32Array; // triCount * 3 site indices
  circumcenters: Float32Array; // triCount * 2 circumcenter coordinates [cx, cy]
  triCount: number;
}

interface InternalTriangle {
  p1: number;
  p2: number;
  p3: number;
  cx: number;
  cy: number;
  rSq: number;
}

function calcCircumcircle(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  x3: number,
  y3: number,
): { cx: number; cy: number; rSq: number } {
  const d = 2 * (x1 * (y2 - y3) + x2 * (y3 - y1) + x3 * (y1 - y2));
  if (Math.abs(d) < 1e-8) {
    return { cx: 0, cy: 0, rSq: Infinity };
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
 * Computes Delaunay triangulation and triangle circumcenters using Bowyer-Watson.
 */
export function computeDelaunayTriangulation(
  px: Float32Array,
  py: Float32Array,
  count: number,
  width: number,
  height: number,
): DelaunayResult {
  if (count < 3) {
    return {
      triangles: new Uint32Array(0),
      circumcenters: new Float32Array(0),
      triCount: 0,
    };
  }

  // Extend point arrays conceptually with super-triangle vertices
  const st0X = -width * 2, st0Y = -height * 2;
  const st1X = width * 4, st1Y = -height * 2;
  const st2X = width * 0.5, st2Y = height * 4;

  const getX = (idx: number) => {
    if (idx < count) return px[idx];
    if (idx === count) return st0X;
    if (idx === count + 1) return st1X;
    return st2X;
  };

  const getY = (idx: number) => {
    if (idx < count) return py[idx];
    if (idx === count) return st0Y;
    if (idx === count + 1) return st1Y;
    return st2Y;
  };

  const stCircle = calcCircumcircle(st0X, st0Y, st1X, st1Y, st2X, st2Y);
  let triList: InternalTriangle[] = [
    {
      p1: count,
      p2: count + 1,
      p3: count + 2,
      cx: stCircle.cx,
      cy: stCircle.cy,
      rSq: stCircle.rSq,
    },
  ];

  for (let i = 0; i < count; i++) {
    const curX = px[i];
    const curY = py[i];

    const badTriangles: InternalTriangle[] = [];
    const validTriangles: InternalTriangle[] = [];

    for (let t = 0; t < triList.length; t++) {
      const tri = triList[t];
      const dx = curX - tri.cx;
      const dy = curY - tri.cy;
      if (dx * dx + dy * dy <= tri.rSq) {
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

  // Remove triangles connected to supertriangle vertices
  const finalTriangles = triList.filter(
    (t) => t.p1 < count && t.p2 < count && t.p3 < count,
  );

  const triCount = finalTriangles.length;
  const triangles = new Uint32Array(triCount * 3);
  const circumcenters = new Float32Array(triCount * 2);

  for (let i = 0; i < triCount; i++) {
    const t = finalTriangles[i];
    triangles[i * 3] = t.p1;
    triangles[i * 3 + 1] = t.p2;
    triangles[i * 3 + 2] = t.p3;

    circumcenters[i * 2] = t.cx;
    circumcenters[i * 2 + 1] = t.cy;
  }

  return { triangles, circumcenters, triCount };
}

/**
 * Relaxes generator sites toward their dual Voronoi cell centroids (Lloyd step).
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
  alpha = 0.5,
): number {
  if (count === 0 || triCount === 0) return 0;

  // Group circumcenters by incident site
  const siteCircum: Array<Array<{ cx: number; cy: number }>> = Array.from(
    { length: count },
    () => [],
  );

  for (let t = 0; t < triCount; t++) {
    const p1 = triangles[t * 3];
    const p2 = triangles[t * 3 + 1];
    const p3 = triangles[t * 3 + 2];

    const cx = Math.max(0, Math.min(width, circumcenters[t * 2]));
    const cy = Math.max(0, Math.min(height, circumcenters[t * 2 + 1]));

    if (p1 < count) siteCircum[p1].push({ cx, cy });
    if (p2 < count) siteCircum[p2].push({ cx, cy });
    if (p3 < count) siteCircum[p3].push({ cx, cy });
  }

  let totalSqDisp = 0;

  for (let i = 0; i < count; i++) {
    const pts = siteCircum[i];
    if (pts.length < 3) continue;

    const sx = px[i];
    const sy = py[i];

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

    if (Math.abs(signedArea) > 1e-4) {
      const targetX = centroidX / (6 * signedArea);
      const targetY = centroidY / (6 * signedArea);

      const clampedX = Math.max(10, Math.min(width - 10, targetX));
      const clampedY = Math.max(10, Math.min(height - 10, targetY));

      const dx = (clampedX - sx) * alpha;
      const dy = (clampedY - sy) * alpha;

      px[i] = sx + dx;
      py[i] = sy + dy;

      totalSqDisp += dx * dx + dy * dy;
    }
  }

  return Math.sqrt(totalSqDisp / Math.max(1, count));
}
