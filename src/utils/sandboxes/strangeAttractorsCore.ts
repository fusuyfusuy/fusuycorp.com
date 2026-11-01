/**
 * Strange Attractors 3D Phase-Space Manifold Pure Functional Core.
 * - 4th-order Runge-Kutta (RK4) numerical ODE integrator
 * - 5 canonical 3D chaotic attractors: Lorenz, Rössler, Aizawa, Thomas, Halvorsen
 * - 3D rotation + perspective projection with near-plane guard (depth > 15)
 */

export type AttractorType = 'lorenz' | 'rossler' | 'aizawa' | 'thomas' | 'halvorsen';

export interface AttractorDerivative {
  dx: number;
  dy: number;
  dz: number;
}

export function evalAttractorDeriv(type: AttractorType, x: number, y: number, z: number): AttractorDerivative {
  switch (type) {
    case 'lorenz': {
      const sigma = 10.0;
      const rho = 28.0;
      const beta = 8.0 / 3.0;
      return {
        dx: sigma * (y - x),
        dy: x * (rho - z) - y,
        dz: x * y - beta * z,
      };
    }
    case 'rossler': {
      const a = 0.2;
      const b = 0.2;
      const c = 5.7;
      return {
        dx: -y - z,
        dy: x + a * y,
        dz: b + z * (x - c),
      };
    }
    case 'aizawa': {
      const a = 0.95;
      const b = 0.7;
      const c = 0.6;
      const d = 3.5;
      const e = 0.25;
      const f = 0.1;
      return {
        dx: (z - b) * x - d * y,
        dy: d * x + (z - b) * y,
        dz: c + a * z - (z * z * z) / 3 - (x * x + y * y) * (1 + e * z) + f * z * (x * x * x),
      };
    }
    case 'thomas': {
      const b = 0.208186;
      return {
        dx: Math.sin(y) - b * x,
        dy: Math.sin(z) - b * y,
        dz: Math.sin(x) - b * z,
      };
    }
    case 'halvorsen': {
      const a = 1.89;
      return {
        dx: -a * x - 4 * y - 4 * z - y * y,
        dy: -a * y - 4 * z - 4 * x - z * z,
        dz: -a * z - 4 * x - 4 * y - x * x,
      };
    }
  }
}

/**
 * 4th-order Runge-Kutta ODE step for 3D chaotic attractors.
 */
export function stepAttractorRK4(
  type: AttractorType,
  x: number,
  y: number,
  z: number,
  dt: number,
): { x: number; y: number; z: number; speed: number } {
  const k1 = evalAttractorDeriv(type, x, y, z);

  const x2 = x + 0.5 * dt * k1.dx;
  const y2 = y + 0.5 * dt * k1.dy;
  const z2 = z + 0.5 * dt * k1.dz;
  const k2 = evalAttractorDeriv(type, x2, y2, z2);

  const x3 = x + 0.5 * dt * k2.dx;
  const y3 = y + 0.5 * dt * k2.dy;
  const z3 = z + 0.5 * dt * k2.dz;
  const k3 = evalAttractorDeriv(type, x3, y3, z3);

  const x4 = x + dt * k3.dx;
  const y4 = y + dt * k3.dy;
  const z4 = z + dt * k3.dz;
  const k4 = evalAttractorDeriv(type, x4, y4, z4);

  const nextX = x + (dt / 6) * (k1.dx + 2 * k2.dx + 2 * k3.dx + k4.dx);
  const nextY = y + (dt / 6) * (k1.dy + 2 * k2.dy + 2 * k3.dy + k4.dy);
  const nextZ = z + (dt / 6) * (k1.dz + 2 * k2.dz + 2 * k3.dz + k4.dz);

  const vx = (nextX - x) / dt;
  const vy = (nextY - y) / dt;
  const vz = (nextZ - z) / dt;
  const speed = Math.sqrt(vx * vx + vy * vy + vz * vz);

  return { x: nextX, y: nextY, z: nextZ, speed };
}

/**
 * 3D rotation + perspective projection with near-plane guard (depth > 15).
 */
export function project3DPoint(
  x: number,
  y: number,
  z: number,
  yaw: number,
  pitch: number,
  fovScale: number,
  cameraDist: number,
): { sx: number; sy: number; depth: number; visible: boolean } {
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);

  // Rotation around Y-axis (yaw)
  const x1 = x * cosY + z * sinY;
  const z1 = -x * sinY + z * cosY;

  // Rotation around X-axis (pitch)
  const y2 = y * cosP - z1 * sinP;
  const z2 = y * sinP + z1 * cosP;

  const depth = z2 + cameraDist;
  const visible = depth > 15;

  if (!visible || depth <= 0) {
    return { sx: 0, sy: 0, depth, visible: false };
  }

  const sx = (x1 / depth) * fovScale;
  const sy = (y2 / depth) * fovScale;

  return { sx, sy, depth, visible: true };
}
