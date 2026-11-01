/**
 * Pure Functional Core for Jos Stam Stable Fluids Eulerian Grid Solver.
 * Implements:
 * - Contiguous Float32Array fields (u, v, u0, v0, dens, dens0, curl)
 * - Gauss-Seidel diffuse & Helmholtz-Hodge divergence-free Poisson projection
 * - Semi-Lagrangian backtrace advection with bilinear interpolation
 * - Vorticity Confinement force (f_conf = eps * h * (N x omega))
 * - Fast LUT-based RGBA rasterization into Uint8ClampedArray
 *
 * Zero DOM / Zero Window dependencies. Fully Node-erasable TypeScript.
 */

export interface FluidGridState {
  size: number;
  stride: number;
  u: Float32Array;
  v: Float32Array;
  u0: Float32Array;
  v0: Float32Array;
  dens: Float32Array;
  dens0: Float32Array;
  curl: Float32Array;
}

export function IX(i: number, j: number, stride: number): number {
  return i + j * stride;
}

export function createFluidGrid(size: number): FluidGridState {
  const stride = size + 2;
  const count = stride * stride;
  return {
    size,
    stride,
    u: new Float32Array(count),
    v: new Float32Array(count),
    u0: new Float32Array(count),
    v0: new Float32Array(count),
    dens: new Float32Array(count),
    dens0: new Float32Array(count),
    curl: new Float32Array(count)
  };
}

export function setBnd(b: number, x: Float32Array, N: number, stride: number): void {
  for (let i = 1; i <= N; i++) {
    x[IX(0, i, stride)] = b === 1 ? -x[IX(1, i, stride)] : x[IX(1, i, stride)];
    x[IX(N + 1, i, stride)] = b === 1 ? -x[IX(N, i, stride)] : x[IX(N, i, stride)];
    x[IX(i, 0, stride)] = b === 2 ? -x[IX(i, 1, stride)] : x[IX(i, 1, stride)];
    x[IX(i, N + 1, stride)] = b === 2 ? -x[IX(i, N, stride)] : x[IX(i, N, stride)];
  }
  x[IX(0, 0, stride)] = 0.5 * (x[IX(1, 0, stride)] + x[IX(0, 1, stride)]);
  x[IX(0, N + 1, stride)] = 0.5 * (x[IX(1, N + 1, stride)] + x[IX(0, N, stride)]);
  x[IX(N + 1, 0, stride)] = 0.5 * (x[IX(N, 0, stride)] + x[IX(N + 1, 1, stride)]);
  x[IX(N + 1, N + 1, stride)] = 0.5 * (x[IX(N, N + 1, stride)] + x[IX(N + 1, N, stride)]);
}

export function linSolve(b: number, x: Float32Array, x0: Float32Array, a: number, c: number, N: number, stride: number, iters: number): void {
  const cRecip = 1.0 / c;
  for (let k = 0; k < iters; k++) {
    for (let j = 1; j <= N; j++) {
      for (let i = 1; i <= N; i++) {
        x[IX(i, j, stride)] = (x0[IX(i, j, stride)] + a * (
          x[IX(i - 1, j, stride)] + x[IX(i + 1, j, stride)] +
          x[IX(i, j - 1, stride)] + x[IX(i, j + 1, stride)]
        )) * cRecip;
      }
    }
    setBnd(b, x, N, stride);
  }
}

export function diffuse(b: number, x: Float32Array, x0: Float32Array, diff: number, dt: number, N: number, stride: number, iters: number): void {
  const a = dt * diff * N * N;
  linSolve(b, x, x0, a, 1 + 4 * a, N, stride, iters);
}

export function advect(b: number, d: Float32Array, d0: Float32Array, u: Float32Array, v: Float32Array, dt: number, N: number, stride: number): void {
  const dt0 = dt * N;
  for (let j = 1; j <= N; j++) {
    for (let i = 1; i <= N; i++) {
      let x = i - dt0 * u[IX(i, j, stride)];
      let y = j - dt0 * v[IX(i, j, stride)];
      if (x < 0.5) x = 0.5;
      if (x > N + 0.5) x = N + 0.5;
      const i0 = Math.floor(x);
      const i1 = i0 + 1;
      if (y < 0.5) y = 0.5;
      if (y > N + 0.5) y = N + 0.5;
      const j0 = Math.floor(y);
      const j1 = j0 + 1;
      const s1 = x - i0;
      const s0 = 1 - s1;
      const t1 = y - j0;
      const t0 = 1 - t1;
      d[IX(i, j, stride)] =
        s0 * (t0 * d0[IX(i0, j0, stride)] + t1 * d0[IX(i0, j1, stride)]) +
        s1 * (t0 * d0[IX(i1, j0, stride)] + t1 * d0[IX(i1, j1, stride)]);
    }
  }
  setBnd(b, d, N, stride);
}

export function project(u: Float32Array, v: Float32Array, p: Float32Array, div: Float32Array, N: number, stride: number, iters: number): void {
  for (let j = 1; j <= N; j++) {
    for (let i = 1; i <= N; i++) {
      div[IX(i, j, stride)] = -0.5 * (
        u[IX(i + 1, j, stride)] - u[IX(i - 1, j, stride)] +
        v[IX(i, j + 1, stride)] - v[IX(i, j - 1, stride)]
      ) / N;
      p[IX(i, j, stride)] = 0;
    }
  }
  setBnd(0, div, N, stride);
  setBnd(0, p, N, stride);
  linSolve(0, p, div, 1, 4, N, stride, iters);

  for (let j = 1; j <= N; j++) {
    for (let i = 1; i <= N; i++) {
      u[IX(i, j, stride)] -= 0.5 * N * (p[IX(i + 1, j, stride)] - p[IX(i - 1, j, stride)]);
      v[IX(i, j, stride)] -= 0.5 * N * (p[IX(i, j + 1, stride)] - p[IX(i, j - 1, stride)]);
    }
  }
  setBnd(1, u, N, stride);
  setBnd(2, v, N, stride);
}

export function applyVorticityConfinement(state: FluidGridState, dt: number, strength: number): void {
  const { size: N, stride, u, v, curl } = state;
  if (strength <= 0) return;

  for (let j = 1; j <= N; j++) {
    for (let i = 1; i <= N; i++) {
      curl[IX(i, j, stride)] = 0.5 * (
        (v[IX(i + 1, j, stride)] - v[IX(i - 1, j, stride)]) -
        (u[IX(i, j + 1, stride)] - u[IX(i, j - 1, stride)])
      );
    }
  }
  setBnd(0, curl, N, stride);

  for (let j = 1; j <= N; j++) {
    for (let i = 1; i <= N; i++) {
      const dx = 0.5 * (Math.abs(curl[IX(i + 1, j, stride)]) - Math.abs(curl[IX(i - 1, j, stride)]));
      const dy = 0.5 * (Math.abs(curl[IX(i, j + 1, stride)]) - Math.abs(curl[IX(i, j - 1, stride)]));
      const len = Math.hypot(dx, dy) + 1e-6;
      const Nx = dx / len;
      const Ny = dy / len;
      const c = curl[IX(i, j, stride)];
      const fx = strength * Ny * c;
      const fy = -strength * Nx * c;
      u[IX(i, j, stride)] += fx * dt;
      v[IX(i, j, stride)] += fy * dt;
    }
  }
  setBnd(1, u, N, stride);
  setBnd(2, v, N, stride);
}

export function injectFluidImpulse(
  state: FluidGridState,
  normX: number,
  normY: number,
  vx: number,
  vy: number,
  dyeAmount: number,
  radius = 2.5
): void {
  const { size: N, stride, u, v, dens } = state;
  const speed = Math.hypot(vx, vy);
  const V_CAP = 10;
  if (speed > V_CAP) {
    const s = V_CAP / speed;
    vx *= s;
    vy *= s;
  }
  const cx = Math.max(1, Math.min(N, Math.round(normX * N)));
  const cy = Math.max(1, Math.min(N, Math.round(normY * N)));
  const r = Math.max(1, Math.round(radius));

  for (let dj = -r; dj <= r; dj++) {
    const j = cy + dj;
    if (j < 1 || j > N) continue;
    for (let di = -r; di <= r; di++) {
      const i = cx + di;
      if (i < 1 || i > N) continue;
      const d2 = di * di + dj * dj;
      if (d2 > r * r) continue;
      const weight = Math.exp(-d2 / (0.5 * r * r));
      const idx = IX(i, j, stride);
      u[idx] = Math.max(-V_CAP, Math.min(V_CAP, u[idx] + vx * weight));
      v[idx] = Math.max(-V_CAP, Math.min(V_CAP, v[idx] + vy * weight));
      dens[idx] = Math.min(500, dens[idx] + dyeAmount * weight);
    }
  }
  setBnd(1, u, N, stride);
  setBnd(2, v, N, stride);
  setBnd(0, dens, N, stride);
}

export function stepFluidGrid(
  state: FluidGridState,
  dt: number,
  viscosity: number,
  diffusion: number,
  vorticityStrength: number,
  solverIterations: number
): void {
  const { size: N, stride, u, v, u0, v0, dens, dens0 } = state;
  const iters = Math.max(1, solverIterations);

  applyVorticityConfinement(state, dt, vorticityStrength);

  // Velocity step
  diffuse(1, u0, u, viscosity, dt, N, stride, iters);
  diffuse(2, v0, v, viscosity, dt, N, stride, iters);
  project(u0, v0, u, v, N, stride, iters);
  advect(1, u, u0, u0, v0, dt, N, stride);
  advect(2, v, v0, u0, v0, dt, N, stride);
  project(u, v, u0, v0, N, stride, iters);

  // Velocity capping for CFL stability & invariant bounds
  const V_CAP = 12;
  for (let i = 0; i < u.length; i++) {
    if (u[i] > V_CAP) u[i] = V_CAP;
    else if (u[i] < -V_CAP) u[i] = -V_CAP;
    if (v[i] > V_CAP) v[i] = V_CAP;
    else if (v[i] < -V_CAP) v[i] = -V_CAP;
  }

  // Density step
  diffuse(0, dens0, dens, diffusion, dt, N, stride, iters);
  advect(0, dens, dens0, u, v, dt, N, stride);

  // Dissipation
  const decay = 0.994;
  for (let i = 0; i < dens.length; i++) {
    dens[i] *= decay;
  }
}

/**
 * Precomputed color palettes for high-speed rasterization (256 entries each).
 * 0: Cyan-Neon (Electric cyber cyan / magenta)
 * 1: Magma / Thermal Fire (Dark violet -> red -> yellow -> white)
 * 2: Viridis (Deep purple -> teal -> green -> yellow)
 * 3: Schlieren Vorticity (Vivid contrast optic schlieren)
 */
const PALETTE_LUTS: Uint8Array[] = (() => {
  const luts: Uint8Array[] = [];

  // 0: Cyan-Neon
  const p0 = new Uint8Array(256 * 3);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    p0[i * 3 + 0] = Math.min(255, Math.floor(t * t * 255));
    p0[i * 3 + 1] = Math.min(255, Math.floor(Math.sin(t * Math.PI) * 240 + t * 50));
    p0[i * 3 + 2] = Math.min(255, Math.floor(Math.sqrt(t) * 255));
  }
  luts.push(p0);

  // 1: Magma
  const p1 = new Uint8Array(256 * 3);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    p1[i * 3 + 0] = Math.min(255, Math.floor(Math.min(1, t * 1.5) * 255));
    p1[i * 3 + 1] = Math.min(255, Math.floor(Math.max(0, t - 0.3) * 1.6 * 255));
    p1[i * 3 + 2] = Math.min(255, Math.floor(Math.max(0, t - 0.7) * 3.3 * 255));
  }
  luts.push(p1);

  // 2: Viridis
  const p2 = new Uint8Array(256 * 3);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    p2[i * 3 + 0] = Math.min(255, Math.floor((0.28 + 0.72 * Math.sin(t * 3.14 - 1.2)) * 255));
    p2[i * 3 + 1] = Math.min(255, Math.floor(Math.pow(t, 0.7) * 230));
    p2[i * 3 + 2] = Math.min(255, Math.floor((1 - t * 0.7) * 200 + 40));
  }
  luts.push(p2);

  // 3: Schlieren
  const p3 = new Uint8Array(256 * 3);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    p3[i * 3 + 0] = Math.min(255, Math.floor(Math.sin(t * 6.28) * 127 + 128));
    p3[i * 3 + 1] = Math.min(255, Math.floor(Math.cos(t * 3.14) * 100 + 130));
    p3[i * 3 + 2] = Math.min(255, Math.floor(t * 255));
  }
  luts.push(p3);

  return luts;
})();

export function renderFluidToRgba(
  state: FluidGridState,
  rgbaOut: Uint8ClampedArray,
  paletteIndex: number,
  showVelocityField = false
): void {
  const { size: N, stride, dens, curl } = state;
  const lut = PALETTE_LUTS[paletteIndex % PALETTE_LUTS.length] || PALETTE_LUTS[0];

  let outIdx = 0;
  for (let j = 1; j <= N; j++) {
    for (let i = 1; i <= N; i++) {
      const idx = IX(i, j, stride);
      let intensity = dens[idx];
      if (paletteIndex === 3) {
        // Schlieren contrast mixes curl and density
        intensity = Math.abs(curl[idx]) * 35 + dens[idx] * 0.5;
      }
      const val = Math.max(0, Math.min(255, Math.floor(intensity)));

      const r = lut[val * 3 + 0];
      const g = lut[val * 3 + 1];
      const b = lut[val * 3 + 2];
      const a = val > 2 ? 255 : Math.floor(val * 127);

      rgbaOut[outIdx + 0] = r;
      rgbaOut[outIdx + 1] = g;
      rgbaOut[outIdx + 2] = b;
      rgbaOut[outIdx + 3] = a;

      outIdx += 4;
    }
  }
}
