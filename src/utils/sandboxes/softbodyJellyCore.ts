/**
 * Pure Functional Core for Softbody Jelly Spring-Mass Lattice & Verlet Physics.
 * Implements:
 * - Contiguous Float32Array buffers for node positions, Verlet history, velocities, forces, and spring strain
 * - Structural (0), Shear (1), and Bend (2) Hookean/Verlet elastic spring networks
 * - Perimeter loop with signed Shoelace area A
 * - Ideal gas PV=nRT volume-conserving pneumatic inflation: P = kP * (A_target / A - 1)
 *   applied along outward edge normals to prevent pancake collapse and allow pneumatic inflation
 * - Multi-body soft collision solver (for Jello Tower & FUSUY Letters)
 * - Trampoline membrane & Pinball bumper impulse collisions
 *
 * Zero DOM / Zero Window dependencies. Fully Node-erasable TypeScript.
 */

export type JellyPresetShape = 'fusuy' | 'blob' | 'cubes' | 'wheel' | 'lattice' | 'tower';
export type JellyPlusRegime = 'standard' | 'pneumatic' | 'zerog' | 'tower' | 'pinball';
export type JellyRenderMode = 'skin' | 'wireframe' | 'stress';

export interface BumperObstacle {
  x: number;
  y: number;
  radius: number;
  bounce: number;
  color: string;
  pulse: number;
}

export interface SoftbodyState {
  cols: number;
  rows: number;
  nodeCount: number;
  x: Float32Array;
  y: Float32Array;
  oldX: Float32Array;
  oldY: Float32Array;
  vx: Float32Array;
  vy: Float32Array;
  fx: Float32Array;
  fy: Float32Array;
  mass: Float32Array;
  pinned: Uint8Array;
  springCount: number;
  springA: Int32Array;
  springB: Int32Array;
  springRestLen: Float32Array;
  springStiff: Float32Array;
  springType: Uint8Array; // 0 = structural, 1 = shear, 2 = bend
  springStrain: Float32Array;
  perimeterIndices: Int32Array;
  restArea: number;
  color: string;
  isRadial: boolean;
}

export function computeSignedArea(state: SoftbodyState): number {
  const { x, y, perimeterIndices } = state;
  const pLen = perimeterIndices.length;
  if (pLen < 3) return 1.0;
  let a = 0;
  for (let i = 0; i < pLen; i++) {
    const i1 = perimeterIndices[i];
    const i2 = perimeterIndices[(i + 1) % pLen];
    a += x[i1] * y[i2] - x[i2] * y[i1];
  }
  return a * 0.5;
}

export function createSoftbodyMesh(
  cols: number,
  rows: number,
  centerX: number,
  centerY: number,
  spacing: number,
  color = '#00f0ff'
): SoftbodyState {
  const nodeCount = cols * rows;
  const x = new Float32Array(nodeCount);
  const y = new Float32Array(nodeCount);
  const oldX = new Float32Array(nodeCount);
  const oldY = new Float32Array(nodeCount);
  const vx = new Float32Array(nodeCount);
  const vy = new Float32Array(nodeCount);
  const fx = new Float32Array(nodeCount);
  const fy = new Float32Array(nodeCount);
  const mass = new Float32Array(nodeCount);
  const pinned = new Uint8Array(nodeCount);

  const startX = centerX - ((cols - 1) * spacing) / 2;
  const startY = centerY - ((rows - 1) * spacing) / 2;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const px = startX + c * spacing;
      const py = startY + r * spacing;
      x[idx] = px;
      y[idx] = py;
      oldX[idx] = px;
      oldY[idx] = py;
      vx[idx] = 0;
      vy[idx] = 0;
      mass[idx] = 1.0;
    }
  }

  const springsA: number[] = [];
  const springsB: number[] = [];
  const restLens: number[] = [];
  const stiffs: number[] = [];
  const types: number[] = [];

  function addSpring(a: number, b: number, stiff: number, type: number) {
    springsA.push(a);
    springsB.push(b);
    const dx = x[b] - x[a];
    const dy = y[b] - y[a];
    restLens.push(Math.hypot(dx, dy));
    stiffs.push(stiff);
    types.push(type);
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      // 0: Structural horizontal & vertical
      if (c < cols - 1) addSpring(idx, idx + 1, 0.75, 0);
      if (r < rows - 1) addSpring(idx, idx + cols, 0.75, 0);
      // 1: Shear diagonals
      if (c < cols - 1 && r < rows - 1) addSpring(idx, idx + cols + 1, 0.55, 1);
      if (c > 0 && r < rows - 1) addSpring(idx, idx + cols - 1, 0.55, 1);
      // 2: Bend 2-hop springs
      if (c < cols - 2) addSpring(idx, idx + 2, 0.35, 2);
      if (r < rows - 2) addSpring(idx, idx + cols * 2, 0.35, 2);
    }
  }

  // Clockwise perimeter loop in screen (y-down) coordinates
  const perimeter: number[] = [];
  for (let c = 0; c < cols; c++) perimeter.push(c);
  for (let r = 1; r < rows; r++) perimeter.push(r * cols + (cols - 1));
  for (let c = cols - 2; c >= 0; c--) perimeter.push((rows - 1) * cols + c);
  for (let r = rows - 2; r >= 1; r--) perimeter.push(r * cols);

  const springCount = springsA.length;
  const springA = new Int32Array(springsA);
  const springB = new Int32Array(springsB);
  const springRestLen = new Float32Array(restLens);
  const springStiff = new Float32Array(stiffs);
  const springType = new Uint8Array(types);
  const springStrain = new Float32Array(springCount);
  const perimeterIndices = new Int32Array(perimeter);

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
    oldX,
    oldY,
    vx,
    vy,
    fx,
    fy,
    mass,
    pinned,
    springCount,
    springA,
    springB,
    springRestLen,
    springStiff,
    springType,
    springStrain,
    perimeterIndices,
    restArea,
    color,
    isRadial: false
  };
}

export function createRadialBlobMesh(
  cx: number,
  cy: number,
  radius = 70,
  numPoints = 16,
  color = '#ffe600'
): SoftbodyState {
  const nodeCount = numPoints + 1;
  const x = new Float32Array(nodeCount);
  const y = new Float32Array(nodeCount);
  const oldX = new Float32Array(nodeCount);
  const oldY = new Float32Array(nodeCount);
  const vx = new Float32Array(nodeCount);
  const vy = new Float32Array(nodeCount);
  const fx = new Float32Array(nodeCount);
  const fy = new Float32Array(nodeCount);
  const mass = new Float32Array(nodeCount);
  const pinned = new Uint8Array(nodeCount);

  // Node 0 is hub center
  x[0] = cx;
  y[0] = cy;
  oldX[0] = cx;
  oldY[0] = cy;
  mass[0] = 1.5;

  const springsA: number[] = [];
  const springsB: number[] = [];
  const restLens: number[] = [];
  const stiffs: number[] = [];
  const types: number[] = [];

  function addSpring(a: number, b: number, len: number | undefined, stiff: number, type: number) {
    springsA.push(a);
    springsB.push(b);
    const dx = x[b] - x[a];
    const dy = y[b] - y[a];
    restLens.push(len ?? Math.hypot(dx, dy));
    stiffs.push(stiff);
    types.push(type);
  }

  const perimeter: number[] = [];
  for (let i = 0; i < numPoints; i++) {
    const idx = i + 1;
    const theta = (i / numPoints) * Math.PI * 2;
    const px = cx + radius * Math.cos(theta);
    const py = cy + radius * Math.sin(theta);
    x[idx] = px;
    y[idx] = py;
    oldX[idx] = px;
    oldY[idx] = py;
    mass[idx] = 1.0;
    perimeter.push(idx);
    // 0: Structural radial spoke
    addSpring(0, idx, radius, 0.55, 0);
  }

  // 0: Structural perimeter rim springs
  for (let i = 1; i <= numPoints; i++) {
    const next = i === numPoints ? 1 : i + 1;
    addSpring(i, next, undefined, 0.85, 0);
  }

  // 1: Shear 2-step rim chord springs
  for (let i = 1; i <= numPoints; i++) {
    const next2 = ((i + 1) % numPoints) + 1;
    addSpring(i, next2, undefined, 0.45, 1);
  }

  // 2: Bend cross-diameter springs
  for (let i = 1; i <= numPoints; i++) {
    const opp = ((i + Math.floor(numPoints / 2) - 1) % numPoints) + 1;
    addSpring(i, opp, radius * 2, 0.3, 2);
  }

  const springCount = springsA.length;
  const perimeterIndices = new Int32Array(perimeter);

  let a0 = 0;
  const pLen = perimeter.length;
  for (let i = 0; i < pLen; i++) {
    const i1 = perimeter[i];
    const i2 = perimeter[(i + 1) % pLen];
    a0 += x[i1] * y[i2] - x[i2] * y[i1];
  }
  const restArea = Math.max(1.0, Math.abs(a0) * 0.5);

  return {
    cols: numPoints,
    rows: 1,
    nodeCount,
    x,
    y,
    oldX,
    oldY,
    vx,
    vy,
    fx,
    fy,
    mass,
    pinned,
    springCount,
    springA: new Int32Array(springsA),
    springB: new Int32Array(springsB),
    springRestLen: new Float32Array(restLens),
    springStiff: new Float32Array(stiffs),
    springType: new Uint8Array(types),
    springStrain: new Float32Array(springCount),
    perimeterIndices,
    restArea,
    color,
    isRadial: true
  };
}

export function createPresetBodies(
  shape: JellyPresetShape,
  width: number,
  height: number
): SoftbodyState[] {
  const w = Math.max(320, width);
  const h = Math.max(300, height);
  const bodies: SoftbodyState[] = [];

  if (shape === 'fusuy') {
    const colors = ['#ff2a85', '#ffe600', '#00f0ff', '#a3e635', '#a855f7'];
    const span = Math.min(110, (w * 0.72) / 4);
    const startX = w * 0.5 - span * 2;
    const startY = h * 0.32;
    for (let i = 0; i < 5; i++) {
      bodies.push(
        createRadialBlobMesh(
          startX + i * span,
          startY + (i % 2) * 28,
          Math.min(45, span * 0.42),
          14,
          colors[i]
        )
      );
    }
  } else if (shape === 'blob') {
    bodies.push(createRadialBlobMesh(w * 0.5, h * 0.35, 95, 24, '#ffe600'));
  } else if (shape === 'cubes') {
    const colors = ['#ff2a85', '#00f0ff', '#a3e635'];
    for (let i = 0; i < 3; i++) {
      bodies.push(createSoftbodyMesh(4, 4, w * 0.5 + (i - 1) * 8, h * 0.22 + i * 115, 24, colors[i]));
    }
  } else if (shape === 'wheel') {
    bodies.push(createRadialBlobMesh(w * 0.5, h * 0.3, 85, 20, '#00f0ff'));
  } else if (shape === 'lattice') {
    bodies.push(createSoftbodyMesh(6, 6, w * 0.5, h * 0.34, 24, '#00f0ff'));
  } else if (shape === 'tower') {
    const colors = ['#ff2a85', '#ffe600', '#00f0ff', '#a3e635'];
    for (let i = 0; i < 4; i++) {
      const cols = 5 - Math.floor(i / 2);
      bodies.push(
        createSoftbodyMesh(
          cols,
          3,
          w * 0.5 + (i % 2 === 0 ? -4 : 4),
          h * 0.16 + i * 95,
          22,
          colors[i % colors.length]
        )
      );
    }
  }

  return bodies;
}

export function createPinballBumpers(width: number, height: number): BumperObstacle[] {
  const cx = width * 0.5;
  const cy = height * 0.52;
  const spreadX = Math.min(180, width * 0.25);
  return [
    { x: cx - spreadX, y: cy - 40, radius: 28, bounce: 6.5, color: '#ff2a85', pulse: 0 },
    { x: cx + spreadX, y: cy - 40, radius: 28, bounce: 6.5, color: '#00f0ff', pulse: 0 },
    { x: cx, y: cy + 45, radius: 34, bounce: 7.5, color: '#ffe600', pulse: 0 }
  ];
}

export function stepVerletSoftbody(
  state: SoftbodyState,
  gravStep: number,
  stiffness: number,
  damping: number,
  pressureMult: number,
  boundsW: number,
  boundsH: number,
  draggedNode: number,
  dragX: number,
  dragY: number,
  bumpers: BumperObstacle[],
  trampolineActive: boolean
): { areaRatio: number; kineticEnergy: number; trampolineDeflection: number } {
  const {
    nodeCount,
    x,
    y,
    oldX,
    oldY,
    vx,
    vy,
    pinned,
    springCount,
    springA,
    springB,
    springRestLen,
    springStiff,
    springStrain,
    perimeterIndices,
    restArea
  } = state;

  const radius = 5;
  const floorY = trampolineActive ? boundsH - 42 : boundsH - radius;
  const trampLeft = boundsW * 0.1;
  const trampRight = boundsW * 0.9;
  let trampolineDeflection = 0;

  // 1. Position-based Verlet update
  for (let i = 0; i < nodeCount; i++) {
    if (pinned[i] || i === draggedNode) continue;
    const check = x[i] + y[i] + oldX[i] + oldY[i];
    if (!Number.isFinite(check)) {
      x[i] = oldX[i] = Math.max(radius, Math.min(boundsW - radius, boundsW * 0.5));
      y[i] = oldY[i] = Math.max(radius, Math.min(boundsH - radius, boundsH * 0.5));
      vx[i] = 0;
      vy[i] = 0;
      continue;
    }

    const curVx = (x[i] - oldX[i]) * damping;
    const curVy = (y[i] - oldY[i]) * damping + gravStep;
    oldX[i] = x[i];
    oldY[i] = y[i];
    x[i] += curVx;
    y[i] += curVy;
    vx[i] = curVx * 60;
    vy[i] = curVy * 60;
  }

  // 2. Hookean / Verlet spring relaxation (with pneumatic equilibrium tension scaling)
  const linearPressureScale = Math.sqrt(Math.max(0.5, pressureMult));
  for (let s = 0; s < springCount; s++) {
    const iA = springA[s];
    const iB = springB[s];
    const dx = x[iB] - x[iA];
    const dy = y[iB] - y[iA];
    const dist = Math.hypot(dx, dy);
    if (dist < 1e-6) continue;
    const baseRest = springRestLen[s];
    const effectiveRest = baseRest * (1 + (linearPressureScale - 1) * 0.65);
    const diff = (dist - effectiveRest) / dist;
    springStrain[s] = (dist - baseRest) / Math.max(1, baseRest);

    const factor = diff * 0.5 * springStiff[s] * stiffness;
    const offX = dx * factor;
    const offY = dy * factor;

    if (!pinned[iA] && iA !== draggedNode) {
      x[iA] += offX;
      y[iA] += offY;
    }
    if (!pinned[iB] && iB !== draggedNode) {
      x[iB] -= offX;
      y[iB] -= offY;
    }
  }

  // 3. Ideal Gas Law PV = nRT Pneumatic Internal Pressure
  const signedArea = computeSignedArea(state);
  const absArea = Math.max(restArea * 0.15, Math.abs(signedArea));
  const areaSign = signedArea >= 0 ? 1 : -1;
  const targetArea = restArea * pressureMult;
  const pressureRatio = (targetArea - absArea) / Math.max(1, absArea);
  // Apply pneumatic outward normal push along perimeter edges
  const pressureStrength = Math.max(-0.45, Math.min(1.2, pressureRatio)) * 0.22;

  const pLen = perimeterIndices.length;
  for (let i = 0; i < pLen; i++) {
    const i1 = perimeterIndices[i];
    const i2 = perimeterIndices[(i + 1) % pLen];
    const dx = x[i2] - x[i1];
    const dy = y[i2] - y[i1];
    const len = Math.hypot(dx, dy) || 1;
    // Outward normal for clockwise perimeter in y-down coords
    const nx = (dy / len) * areaSign;
    const ny = (-dx / len) * areaSign;
    const pushX = nx * pressureStrength * (len * 0.25);
    const pushY = ny * pressureStrength * (len * 0.25);

    if (!pinned[i1] && i1 !== draggedNode) {
      x[i1] += pushX;
      y[i1] += pushY;
    }
    if (!pinned[i2] && i2 !== draggedNode) {
      x[i2] += pushX;
      y[i2] += pushY;
    }
  }

  // 4. Dragged vertex constraint
  if (draggedNode >= 0 && draggedNode < nodeCount) {
    oldX[draggedNode] = x[draggedNode];
    oldY[draggedNode] = y[draggedNode];
    x[draggedNode] = Math.max(radius, Math.min(boundsW - radius, dragX));
    y[draggedNode] = Math.max(radius, Math.min(boundsH - radius, dragY));
  }

  // 5. Boundary, Trampoline & Pinball Bumper Collisions
  let kineticEnergy = 0;
  for (let i = 0; i < nodeCount; i++) {
    const curVx = x[i] - oldX[i];
    const curVy = y[i] - oldY[i];

    if (x[i] < radius) {
      x[i] = radius;
      oldX[i] = x[i] + curVx * 0.6;
    } else if (x[i] > boundsW - radius) {
      x[i] = boundsW - radius;
      oldX[i] = x[i] + curVx * 0.6;
    }

    if (y[i] < radius) {
      y[i] = radius;
      oldY[i] = y[i] + curVy * 0.6;
    } else if (trampolineActive && x[i] >= trampLeft && x[i] <= trampRight && y[i] > floorY) {
      const pen = y[i] - floorY;
      if (pen > trampolineDeflection) trampolineDeflection = Math.min(38, pen);
      y[i] = floorY;
      const bounceVy = Math.max(Math.abs(curVy) * 1.18, 2.2);
      oldY[i] = y[i] + bounceVy;
    } else if (y[i] > boundsH - radius) {
      y[i] = boundsH - radius;
      oldY[i] = y[i] + curVy * 0.5;
      oldX[i] = x[i] - curVx * 0.92; // floor friction
    }

    // Pinball bumpers
    for (let b = 0; b < bumpers.length; b++) {
      const bmp = bumpers[b];
      const dx = x[i] - bmp.x;
      const dy = y[i] - bmp.y;
      const d = Math.hypot(dx, dy);
      const minDist = bmp.radius + radius;
      if (d < minDist && d > 1e-5) {
        const nx = dx / d;
        const ny = dy / d;
        x[i] = bmp.x + nx * minDist;
        y[i] = bmp.y + ny * minDist;
        oldX[i] = x[i] - nx * bmp.bounce * 0.35;
        oldY[i] = y[i] - ny * bmp.bounce * 0.35;
        bmp.pulse = 1.0;
      }
    }

    const vSq = curVx * curVx + curVy * curVy;
    kineticEnergy += 0.5 * state.mass[i] * vSq * 3600;
  }

  const finalArea = Math.abs(computeSignedArea(state));
  return {
    areaRatio: finalArea / Math.max(1, restArea),
    kineticEnergy,
    trampolineDeflection
  };
}

export function resolveMultiBodyCollisions(bodies: SoftbodyState[]): void {
  const count = bodies.length;
  if (count < 2) return;

  const minNodeDist = 14;
  const minDistSq = minNodeDist * minNodeDist;

  for (let a = 0; a < count; a++) {
    const bA = bodies[a];
    for (let b = a + 1; b < count; b++) {
      const bB = bodies[b];
      const pA = bA.perimeterIndices;
      const pB = bB.perimeterIndices;
      for (let i = 0; i < pA.length; i++) {
        const idxA = pA[i];
        const ax = bA.x[idxA];
        const ay = bA.y[idxA];
        for (let j = 0; j < pB.length; j++) {
          const idxB = pB[j];
          const dx = bB.x[idxB] - ax;
          const dy = bB.y[idxB] - ay;
          const dSq = dx * dx + dy * dy;
          if (dSq < minDistSq && dSq > 1e-4) {
            const d = Math.sqrt(dSq);
            const overlap = (minNodeDist - d) * 0.35;
            const nx = (dx / d) * overlap;
            const ny = (dy / d) * overlap;
            bA.x[idxA] -= nx;
            bA.y[idxA] -= ny;
            bB.x[idxB] += nx;
            bB.y[idxB] += ny;
          }
        }
      }
    }
  }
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
  const normStiff = stiffness > 2 ? Math.min(0.95, stiffness / 360) : stiffness;
  const normDamp = damping > 1 ? 0.992 : damping;
  const normGrav = gravityY > 5 ? (gravityY / 1000) * (dt * 60) : gravityY;
  const normPress = pressureCoeff > 10 ? 1.0 + (pressureCoeff - 100) / 200 : Math.max(0.5, pressureCoeff);

  const res = stepVerletSoftbody(
    state,
    normGrav,
    normStiff,
    normDamp,
    normPress,
    boundsW,
    boundsH,
    draggedNode,
    dragX,
    dragY,
    [],
    false
  );
  return { areaRatio: res.areaRatio, kineticEnergy: res.kineticEnergy };
}
