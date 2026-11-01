/**
 * Pure Functional Core for Softbody Jelly Spring-Mass Lattice with Ideal Gas Internal Pressure.
 * Implements:
 * - Contiguous Float32Array arrays for node dynamics and spring tensors
 * - Structural + Shear diagonal Hookean elastic springs
 * - Perimeter loop with signed shoelace area A
 * - Ideal gas volume-conserving internal pressure: P = kP * (A0 / A - 1)
 *   applied along outward edge normals to prevent pancake collapse on impact
 * - Floor and wall restitution + friction boundary solver
 *
 * Zero DOM / Zero Window dependencies. Fully Node-erasable TypeScript.
 */

export interface SoftbodyState {
  cols: number;
  rows: number;
  nodeCount: number;
  x: Float32Array;
  y: Float32Array;
  vx: Float32Array;
  vy: Float32Array;
  fx: Float32Array;
  fy: Float32Array;
  mass: Float32Array;
  springCount: number;
  springA: Int32Array;
  springB: Int32Array;
  springRestLen: Float32Array;
  perimeterIndices: Int32Array;
  restArea: number;
}

export function createSoftbodyMesh(
  cols: number,
  rows: number,
  centerX: number,
  centerY: number,
  spacing: number
): SoftbodyState {
  const nodeCount = cols * rows;
  const x = new Float32Array(nodeCount);
  const y = new Float32Array(nodeCount);
  const vx = new Float32Array(nodeCount);
  const vy = new Float32Array(nodeCount);
  const fx = new Float32Array(nodeCount);
  const fy = new Float32Array(nodeCount);
  const mass = new Float32Array(nodeCount);

  const startX = centerX - ((cols - 1) * spacing) / 2;
  const startY = centerY - ((rows - 1) * spacing) / 2;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      x[idx] = startX + c * spacing;
      y[idx] = startY + r * spacing;
      vx[idx] = 0;
      vy[idx] = 0;
      mass[idx] = 1.0;
    }
  }

  // Springs: structural horizontal/vertical + cross-braced shear diagonals
  const springsA: number[] = [];
  const springsB: number[] = [];
  const restLens: number[] = [];

  function addSpring(a: number, b: number) {
    springsA.push(a);
    springsB.push(b);
    const dx = x[b] - x[a];
    const dy = y[b] - y[a];
    restLens.push(Math.hypot(dx, dy));
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      // Structural horizontal
      if (c < cols - 1) addSpring(idx, idx + 1);
      // Structural vertical
      if (r < rows - 1) addSpring(idx, idx + cols);
      // Shear down-right
      if (c < cols - 1 && r < rows - 1) addSpring(idx, idx + cols + 1);
      // Shear down-left
      if (c > 0 && r < rows - 1) addSpring(idx, idx + cols - 1);
    }
  }

  // Clockwise perimeter loop in screen (y-down) coordinates
  const perimeter: number[] = [];
  // Top edge: (0,0) -> (cols-1, 0)
  for (let c = 0; c < cols; c++) perimeter.push(c);
  // Right edge: (cols-1, 1) -> (cols-1, rows-1)
  for (let r = 1; r < rows; r++) perimeter.push(r * cols + (cols - 1));
  // Bottom edge: (cols-2, rows-1) down to (0, rows-1)
  for (let c = cols - 2; c >= 0; c--) perimeter.push((rows - 1) * cols + c);
  // Left edge: (0, rows-2) down to (0, 1)
  for (let r = rows - 2; r >= 1; r--) perimeter.push(r * cols);

  const springCount = springsA.length;
  const springA = new Int32Array(springsA);
  const springB = new Int32Array(springsB);
  const springRestLen = new Float32Array(restLens);
  const perimeterIndices = new Int32Array(perimeter);

  // Initial rest area via shoelace formula
  let a0 = 0;
  const pLen = perimeter.length;
  for (let i = 0; i < pLen; i++) {
    const i1 = perimeter[i];
    const i2 = perimeter[(i + 1) % pLen];
    a0 += x[i1] * y[i2] - x[i2] * y[i1];
  }
  const restArea = Math.max(1.0, Math.abs(a0) * 0.5);

  return {
    cols,
    rows,
    nodeCount,
    x,
    y,
    vx,
    vy,
    fx,
    fy,
    mass,
    springCount,
    springA,
    springB,
    springRestLen,
    perimeterIndices,
    restArea
  };
}

export function computeSignedArea(state: SoftbodyState): number {
  const { x, y, perimeterIndices } = state;
  const pLen = perimeterIndices.length;
  let a = 0;
  for (let i = 0; i < pLen; i++) {
    const i1 = perimeterIndices[i];
    const i2 = perimeterIndices[(i + 1) % pLen];
    a += x[i1] * y[i2] - x[i2] * y[i1];
  }
  return a * 0.5;
}

export function stepSoftbodyPhysics(
  state: SoftbodyState,
  dt: number,
  stiffness: number,
  damping: number,
  pressureCoeff: number,
  gravityY: number,
  boundsW: number,
  boundsH: number,
  draggedNode: number,
  dragX: number,
  dragY: number
): { areaRatio: number; kineticEnergy: number } {
  const {
    nodeCount,
    x,
    y,
    vx,
    vy,
    fx,
    fy,
    mass,
    springCount,
    springA,
    springB,
    springRestLen,
    perimeterIndices,
    restArea
  } = state;

  // 1. Reset forces with gravity
  for (let i = 0; i < nodeCount; i++) {
    fx[i] = 0;
    fy[i] = mass[i] * gravityY;
  }

  // 2. Hookean elastic springs + relative axial damping
  for (let s = 0; s < springCount; s++) {
    const iA = springA[s];
    const iB = springB[s];
    const dx = x[iB] - x[iA];
    const dy = y[iB] - y[iA];
    const dist = Math.hypot(dx, dy) || 1e-6;
    const delta = dist - springRestLen[s];
    const springForce = stiffness * delta;

    const dvx = vx[iB] - vx[iA];
    const dvy = vy[iB] - vy[iA];
    const dampForce = damping * ((dvx * dx + dvy * dy) / dist);

    const totalF = springForce + dampForce;
    const forceX = (totalF * dx) / dist;
    const forceY = (totalF * dy) / dist;

    fx[iA] += forceX;
    fy[iA] += forceY;
    fx[iB] -= forceX;
    fy[iB] -= forceY;
  }

  // 3. Ideal Gas Internal Pressure: P = k_P * (A0 / A - 1)
  const currentArea = computeSignedArea(state);
  const minArea = restArea * 0.1;
  const safeArea = Math.max(minArea, currentArea);
  const pressure = pressureCoeff * (restArea / safeArea - 1);

  // Apply outward normal force along perimeter edges
  const pLen = perimeterIndices.length;
  for (let i = 0; i < pLen; i++) {
    const i1 = perimeterIndices[i];
    const i2 = perimeterIndices[(i + 1) % pLen];
    const dx = x[i2] - x[i1];
    const dy = y[i2] - y[i1];
    // Outward normal in clockwise y-down is (dy, -dx)
    const normX = dy;
    const normY = -dx;
    const fX = 0.5 * pressure * normX;
    const fY = 0.5 * pressure * normY;
    fx[i1] += fX;
    fy[i1] += fY;
    fx[i2] += fX;
    fy[i2] += fY;
  }

  // 4. Dragged node kinematic pin
  if (draggedNode >= 0 && draggedNode < nodeCount) {
    x[draggedNode] = dragX;
    y[draggedNode] = dragY;
    vx[draggedNode] = 0;
    vy[draggedNode] = 0;
    fx[draggedNode] = 0;
    fy[draggedNode] = 0;
  }

  // 5. Integrate velocity & position (Semi-implicit Euler / Verlet)
  const restitution = 0.35;
  const friction = 0.82;
  const radius = 8;
  let kineticEnergy = 0;

  for (let i = 0; i < nodeCount; i++) {
    if (i === draggedNode) continue;

    vx[i] += (fx[i] / mass[i]) * dt;
    vy[i] += (fy[i] / mass[i]) * dt;

    // Atmospheric damping
    vx[i] *= 0.998;
    vy[i] *= 0.998;

    x[i] += vx[i] * dt;
    y[i] += vy[i] * dt;

    // Boundary constraints
    if (x[i] < radius) {
      x[i] = radius;
      vx[i] = -vx[i] * restitution;
    } else if (x[i] > boundsW - radius) {
      x[i] = boundsW - radius;
      vx[i] = -vx[i] * restitution;
    }

    if (y[i] < radius) {
      y[i] = radius;
      vy[i] = -vy[i] * restitution;
    } else if (y[i] > boundsH - radius) {
      y[i] = boundsH - radius;
      vy[i] = -vy[i] * restitution;
      vx[i] *= friction; // Floor contact friction
    }

    kineticEnergy += 0.5 * mass[i] * (vx[i] * vx[i] + vy[i] * vy[i]);
  }

  const finalArea = computeSignedArea(state);
  const areaRatio = finalArea / restArea;

  return { areaRatio, kineticEnergy };
}
