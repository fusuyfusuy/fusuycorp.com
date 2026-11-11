/**
 * Pure Functional Core for Jos Stam Stable Fluids Eulerian Grid Solver.
 * Implements:
 * - Contiguous Float32Array fields (u, v, u0, v0, dens, dens0, curl, pressure, divergence)
 * - Solid obstacle mask (Uint8Array) with no-slip boundary reflection for Kármán vortex streets
 * - Gauss-Seidel diffuse & Helmholtz-Hodge divergence-free Poisson projection
 * - Semi-Lagrangian backtrace advection with bilinear interpolation
 * - Vorticity Confinement force (f_conf = eps * h * (N x omega))
 * - Fast LUT-based RGBA rasterization into Uint8ClampedArray across 4 field modes (dye, curl, velocity, pressure)
 *
 * Zero DOM / Zero Window dependencies. Fully Node-erasable TypeScript.
 */

export type FluidViewMode = 'dye' | 'curl' | 'velocity' | 'pressure';
export type FluidPlusRegime = 'fountains' | 'karman' | 'jets';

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
  pressure: Float32Array;
  divergence: Float32Array;
  obstacles: Uint8Array;
}

export const V_CAP = 10;

export function IX(i: number, j: number, stride: number): number {
  return (i | 0) + Math.imul(j | 0, stride | 0);
}

export function createFluidGrid(size: number): FluidGridState {
  const safeSize = Number.isFinite(size) ? Math.max(2, Math.min(512, Math.floor(size))) : 64;
  const stride = safeSize + 2;
  const count = stride * stride;
  return {
    size: safeSize,
    stride,
    u: new Float32Array(count),
    v: new Float32Array(count),
    u0: new Float32Array(count),
    v0: new Float32Array(count),
    dens: new Float32Array(count),
    dens0: new Float32Array(count),
    curl: new Float32Array(count),
    pressure: new Float32Array(count),
    divergence: new Float32Array(count),
    obstacles: new Uint8Array(count)
  };
}

export function clearFluidGrid(state: FluidGridState, keepObstacles = false): void {
  state.u.fill(0);
  state.v.fill(0);
  state.u0.fill(0);
  state.v0.fill(0);
  state.dens.fill(0);
  state.dens0.fill(0);
  state.curl.fill(0);
  state.pressure.fill(0);
  state.divergence.fill(0);
  if (!keepObstacles) {
    state.obstacles.fill(0);
  }
}

export function setSolidCircleObstacle(
  state: FluidGridState,
  normX: number,
  normY: number,
  normRadius: number,
  clearExisting = false
): void {
  const { size: N, stride, obstacles, u, v, dens } = state;
  if (clearExisting) obstacles.fill(0);
  if (!Number.isFinite(normX) || !Number.isFinite(normY) || !Number.isFinite(normRadius)) return;
  const cx = Math.max(-N, Math.min(N * 2, normX * N));
  const cy = Math.max(-N, Math.min(N * 2, normY * N));
  const r = Math.max(1.5, Math.min(N * 2, normRadius * N));
  const r2 = r * r;

  for (let j = 1; j <= N; j++) {
    const dy = j - cy;
    for (let i = 1; i <= N; i++) {
      const dx = i - cx;
      if (dx * dx + dy * dy <= r2) {
        const idx = IX(i, j, stride);
        obstacles[idx] = 1;
        u[idx] = 0;
        v[idx] = 0;
        dens[idx] = 0;
      }
    }
  }
}

export function paintFluidObstacle(
  state: FluidGridState,
  normX: number,
  normY: number,
  radiusCells = 2,
  erase = false
): void {
  if (!Number.isFinite(normX) || !Number.isFinite(normY) || !Number.isFinite(radiusCells)) return;
  const { size: N, stride, obstacles, u, v, dens } = state;
  const cx = Math.max(2, Math.min(N - 1, Math.round(normX * N)));
  const cy = Math.max(2, Math.min(N - 1, Math.round(normY * N)));
  const r = Math.max(1, Math.min(N, Math.round(radiusCells)));
  const r2 = r * r;

  for (let dj = -r; dj <= r; dj++) {
    const j = cy + dj;
    if (j < 2 || j > N - 1) continue;
    for (let di = -r; di <= r; di++) {
      const i = cx + di;
      if (i < 2 || i > N - 1) continue;
      if (di * di + dj * dj <= r2) {
        const idx = IX(i, j, stride);
        obstacles[idx] = erase ? 0 : 1;
        if (!erase) {
          u[idx] = 0;
          v[idx] = 0;
          dens[idx] = 0;
        }
      }
    }
  }
}

export function enforceObstacles(state: FluidGridState): void {
  const { size: N, stride, u, v, dens, obstacles } = state;
  for (let j = 1; j <= N; j++) {
    for (let i = 1; i <= N; i++) {
      const idx = IX(i, j, stride);
      if (obstacles[idx]) {
        u[idx] = 0;
        v[idx] = 0;
        dens[idx] = 0;
      }
    }
  }
}

function isValidGridSlice(x: Float32Array, N: number, stride: number): boolean {
  return (
    Number.isInteger(N) &&
    Number.isInteger(stride) &&
    N >= 1 &&
    N <= 512 &&
    stride >= N + 2 &&
    stride <= 1024 &&
    x.length >= (N + 2) * stride
  );
}

export function setBnd(b: number, x: Float32Array, N: number, stride: number): void {
  if (!isValidGridSlice(x, N, stride)) return;
  for (let i = 1; i <= N; i++) {
    const x1i = Number.isFinite(x[IX(1, i, stride)]) ? x[IX(1, i, stride)] : 0;
    const xNi = Number.isFinite(x[IX(N, i, stride)]) ? x[IX(N, i, stride)] : 0;
    const xi1 = Number.isFinite(x[IX(i, 1, stride)]) ? x[IX(i, 1, stride)] : 0;
    const xiN = Number.isFinite(x[IX(i, N, stride)]) ? x[IX(i, N, stride)] : 0;
    x[IX(0, i, stride)] = b === 1 ? -x1i : x1i;
    x[IX(N + 1, i, stride)] = b === 1 ? -xNi : xNi;
    x[IX(i, 0, stride)] = b === 2 ? -xi1 : xi1;
    x[IX(i, N + 1, stride)] = b === 2 ? -xiN : xiN;
  }
  x[IX(0, 0, stride)] = 0.5 * (x[IX(1, 0, stride)] + x[IX(0, 1, stride)]);
  x[IX(0, N + 1, stride)] = 0.5 * (x[IX(1, N + 1, stride)] + x[IX(0, N, stride)]);
  x[IX(N + 1, 0, stride)] = 0.5 * (x[IX(N, 0, stride)] + x[IX(N + 1, 1, stride)]);
  x[IX(N + 1, N + 1, stride)] = 0.5 * (x[IX(N, N + 1, stride)] + x[IX(N + 1, N, stride)]);
}

export function linSolve(
  b: number,
  x: Float32Array,
  x0: Float32Array,
  a: number,
  c: number,
  N: number,
  stride: number,
  iters: number,
  obstacles?: Uint8Array
): void {
  if (
    !isValidGridSlice(x, N, stride) ||
    x0.length < (N + 2) * stride ||
    !Number.isFinite(a) ||
    !Number.isFinite(c) ||
    Math.abs(a) > 1e7 ||
    Math.abs(c) < 1e-6 ||
    Math.abs(c) > 1e8
  ) {
    return;
  }
  const safeIters = Number.isFinite(iters) ? Math.max(1, Math.min(64, Math.floor(iters))) : 1;
  const cRecip = 1.0 / c;
  for (let k = 0; k < safeIters; k++) {
    for (let j = 1; j <= N; j++) {
      for (let i = 1; i <= N; i++) {
        const idx = IX(i, j, stride);
        if (obstacles && obstacles[idx]) {
          x[idx] = 0;
          continue;
        }
        const val = (x0[idx] + a * (
          x[IX(i - 1, j, stride)] + x[IX(i + 1, j, stride)] +
          x[IX(i, j - 1, stride)] + x[IX(i, j + 1, stride)]
        )) * cRecip;
        x[idx] = Number.isFinite(val) ? Math.max(-1e4, Math.min(1e4, val)) : 0;
      }
    }
    setBnd(b, x, N, stride);
  }
}

export function diffuse(
  b: number,
  x: Float32Array,
  x0: Float32Array,
  diff: number,
  dt: number,
  N: number,
  stride: number,
  iters: number,
  obstacles?: Uint8Array
): void {
  if (!isValidGridSlice(x, N, stride) || x0.length < (N + 2) * stride) return;
  const safeDiff = Number.isFinite(diff) ? Math.max(0, Math.min(10, diff)) : 0;
  const safeDt = Number.isFinite(dt) && dt > 0 ? Math.min(0.1, dt) : 0;
  const a = safeDt * safeDiff * N * N;
  linSolve(b, x, x0, a, 1 + 4 * a, N, stride, iters, obstacles);
}

export function advect(
  b: number,
  d: Float32Array,
  d0: Float32Array,
  u: Float32Array,
  v: Float32Array,
  dt: number,
  N: number,
  stride: number,
  obstacles?: Uint8Array
): void {
  const minLen = (N + 2) * stride;
  if (!isValidGridSlice(d, N, stride) || d0.length < minLen || u.length < minLen || v.length < minLen) {
    return;
  }
  const safeDt = Number.isFinite(dt) && dt > 0 ? Math.min(0.1, dt) : 0;
  const dt0 = safeDt * N;
  for (let j = 1; j <= N; j++) {
    for (let i = 1; i <= N; i++) {
      const idx = IX(i, j, stride);
      if (obstacles && obstacles[idx]) {
        d[idx] = 0;
        continue;
      }
      const ux = Number.isFinite(u[idx]) ? Math.max(-V_CAP, Math.min(V_CAP, u[idx])) : 0;
      const vy = Number.isFinite(v[idx]) ? Math.max(-V_CAP, Math.min(V_CAP, v[idx])) : 0;
      let x = i - dt0 * ux;
      let y = j - dt0 * vy;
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
      const val =
        s0 * (t0 * d0[IX(i0, j0, stride)] + t1 * d0[IX(i0, j1, stride)]) +
        s1 * (t0 * d0[IX(i1, j0, stride)] + t1 * d0[IX(i1, j1, stride)]);
      d[idx] = Number.isFinite(val) ? Math.max(-1e4, Math.min(1e4, val)) : 0;
    }
  }
  setBnd(b, d, N, stride);
}

export function project(
  u: Float32Array,
  v: Float32Array,
  p: Float32Array,
  div: Float32Array,
  N: number,
  stride: number,
  iters: number,
  obstacles?: Uint8Array
): void {
  const minLen = (N + 2) * stride;
  if (!isValidGridSlice(u, N, stride) || v.length < minLen || p.length < minLen || div.length < minLen) {
    return;
  }
  for (let j = 1; j <= N; j++) {
    for (let i = 1; i <= N; i++) {
      const idx = IX(i, j, stride);
      if (obstacles && obstacles[idx]) {
        div[idx] = 0;
        p[idx] = 0;
        continue;
      }
      const rawDiv = -0.5 * (
        u[IX(i + 1, j, stride)] - u[IX(i - 1, j, stride)] +
        v[IX(i, j + 1, stride)] - v[IX(i, j - 1, stride)]
      ) / N;
      div[idx] = Number.isFinite(rawDiv) ? Math.max(-1e4, Math.min(1e4, rawDiv)) : 0;
      p[idx] = 0;
    }
  }
  setBnd(0, div, N, stride);
  setBnd(0, p, N, stride);
  linSolve(0, p, div, 1, 4, N, stride, iters, obstacles);

  for (let j = 1; j <= N; j++) {
    for (let i = 1; i <= N; i++) {
      const idx = IX(i, j, stride);
      if (obstacles && obstacles[idx]) {
        u[idx] = 0;
        v[idx] = 0;
        continue;
      }
      const nextU = u[idx] - 0.5 * N * (p[IX(i + 1, j, stride)] - p[IX(i - 1, j, stride)]);
      const nextV = v[idx] - 0.5 * N * (p[IX(i, j + 1, stride)] - p[IX(i, j - 1, stride)]);
      u[idx] = Number.isFinite(nextU) ? Math.max(-1e4, Math.min(1e4, nextU)) : 0;
      v[idx] = Number.isFinite(nextV) ? Math.max(-1e4, Math.min(1e4, nextV)) : 0;
    }
  }
  setBnd(1, u, N, stride);
  setBnd(2, v, N, stride);
}

export function applyVorticityConfinement(state: FluidGridState, dt: number, strength: number): void {
  const { size: N, stride, u, v, curl, obstacles } = state;

  for (let j = 1; j <= N; j++) {
    for (let i = 1; i <= N; i++) {
      const idx = IX(i, j, stride);
      if (obstacles[idx]) {
        curl[idx] = 0;
        continue;
      }
      const rawCurl = 0.5 * (
        (v[IX(i + 1, j, stride)] - v[IX(i - 1, j, stride)]) -
        (u[IX(i, j + 1, stride)] - u[IX(i, j - 1, stride)])
      );
      curl[idx] = Number.isFinite(rawCurl) ? Math.max(-1e4, Math.min(1e4, rawCurl)) : 0;
    }
  }
  setBnd(0, curl, N, stride);

  if (!Number.isFinite(strength) || strength <= 0 || !Number.isFinite(dt) || dt <= 0) return;

  const safeStrength = Math.min(100, strength);
  const safeDt = Math.min(0.1, dt);
  for (let j = 2; j < N; j++) {
    for (let i = 2; i < N; i++) {
      const idx = IX(i, j, stride);
      if (obstacles[idx]) continue;
      const dx = 0.5 * (Math.abs(curl[IX(i + 1, j, stride)]) - Math.abs(curl[IX(i - 1, j, stride)]));
      const dy = 0.5 * (Math.abs(curl[IX(i, j + 1, stride)]) - Math.abs(curl[IX(i, j - 1, stride)]));
      const len = Math.hypot(dx, dy) + 1e-6;
      const Nx = dx / len;
      const Ny = dy / len;
      const c = curl[idx];
      const fx = safeStrength * Ny * c;
      const fy = -safeStrength * Nx * c;
      if (Number.isFinite(fx) && Number.isFinite(fy)) {
        const curU = Number.isFinite(u[idx]) ? u[idx] : 0;
        const curV = Number.isFinite(v[idx]) ? v[idx] : 0;
        u[idx] = Math.max(-V_CAP, Math.min(V_CAP, curU + fx * safeDt));
        v[idx] = Math.max(-V_CAP, Math.min(V_CAP, curV + fy * safeDt));
      }
    }
  }
  setBnd(1, u, N, stride);
  setBnd(2, v, N, stride);
}

export function addFluidVelocity(state: FluidGridState, idx: number, du: number, dv: number): void {
  if (
    !Number.isInteger(idx) ||
    idx < 0 ||
    idx >= state.u.length ||
    !Number.isFinite(du) ||
    !Number.isFinite(dv) ||
    state.obstacles[idx]
  ) {
    return;
  }
  const safeDu = Math.max(-V_CAP, Math.min(V_CAP, du));
  const safeDv = Math.max(-V_CAP, Math.min(V_CAP, dv));
  const curU = Number.isFinite(state.u[idx]) ? state.u[idx] : 0;
  const curV = Number.isFinite(state.v[idx]) ? state.v[idx] : 0;
  state.u[idx] = Math.max(-V_CAP, Math.min(V_CAP, curU + safeDu));
  state.v[idx] = Math.max(-V_CAP, Math.min(V_CAP, curV + safeDv));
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
  if (
    !Number.isFinite(normX) ||
    !Number.isFinite(normY) ||
    !Number.isFinite(vx) ||
    !Number.isFinite(vy) ||
    !Number.isFinite(dyeAmount) ||
    !Number.isFinite(radius)
  ) {
    return;
  }
  const { size: N, stride, dens, obstacles } = state;
  let safeVx = Math.max(-1e6, Math.min(1e6, vx));
  let safeVy = Math.max(-1e6, Math.min(1e6, vy));
  const speed = Math.hypot(safeVx, safeVy);
  if (speed > V_CAP) {
    const s = V_CAP / speed;
    safeVx *= s;
    safeVy *= s;
  }
  const safeDye = Math.max(-500, Math.min(500, dyeAmount));
  const clampedNormX = Math.max(0, Math.min(1, normX));
  const clampedNormY = Math.max(0, Math.min(1, normY));
  const cx = Math.max(1, Math.min(N, Math.round(clampedNormX * N)));
  const cy = Math.max(1, Math.min(N, Math.round(clampedNormY * N)));
  const r = Math.max(1, Math.min(N, Math.round(radius)));

  for (let dj = -r; dj <= r; dj++) {
    const j = cy + dj;
    if (j < 1 || j > N) continue;
    for (let di = -r; di <= r; di++) {
      const i = cx + di;
      if (i < 1 || i > N) continue;
      const d2 = di * di + dj * dj;
      if (d2 > r * r) continue;
      const idx = IX(i, j, stride);
      if (obstacles[idx]) continue;
      const weight = Math.exp(-d2 / (0.5 * r * r));
      addFluidVelocity(state, idx, safeVx * weight, safeVy * weight);
      const curDens = Number.isFinite(dens[idx]) ? dens[idx] : 0;
      dens[idx] = Math.max(0, Math.min(500, curDens + safeDye * weight));
    }
  }
  setBnd(1, state.u, N, stride);
  setBnd(2, state.v, N, stride);
  setBnd(0, dens, N, stride);
}

export function injectPlusRegimeStep(
  state: FluidGridState,
  regime: FluidPlusRegime,
  timeSec: number
): void {
  const t = Number.isFinite(timeSec) ? (((timeSec % 1e6) + 1e6) % 1e6) : 0;
  if (regime === 'fountains') {
    const pts = [
      { x: 0.25, y: 0.25, a: t },
      { x: 0.75, y: 0.25, a: -t },
      { x: 0.25, y: 0.75, a: -t * 1.2 },
      { x: 0.75, y: 0.75, a: t * 1.2 }
    ];
    for (const pt of pts) {
      injectFluidImpulse(state, pt.x, pt.y, Math.cos(pt.a) * 4.5, Math.sin(pt.a) * 4.5, 110, 2.2);
    }
  } else if (regime === 'karman') {
    // Wind-tunnel stream from left boundary with slight vertical perturbation to trigger vortex shedding
    const wobble = Math.sin(t * 3.5) * 0.6;
    for (let k = -2; k <= 2; k++) {
      const ny = 0.5 + k * 0.065;
      injectFluidImpulse(state, 0.06, ny, 7.5, wobble, 95, 1.8);
    }
  } else if (regime === 'jets') {
    // Opposing twin smoke jets colliding in the center with counter-oscillation
    const sway = Math.sin(t * 2.2) * 1.8;
    injectFluidImpulse(state, 0.12, 0.5, 8.2, sway, 135, 2.5);
    injectFluidImpulse(state, 0.88, 0.5, -8.2, -sway, 135, 2.5);
  }
}

export function stepFluidGrid(
  state: FluidGridState,
  dt: number,
  viscosity: number,
  diffusion: number,
  vorticityStrength: number,
  solverIterations: number,
  dissipation = 0.985
): void {
  if (!Number.isFinite(dt) || dt <= 0) return;
  const safeDt = Math.min(0.1, dt);
  const safeVisc = Number.isFinite(viscosity) ? Math.max(0, Math.min(10, viscosity)) : 0;
  const safeDiff = Number.isFinite(diffusion) ? Math.max(0, Math.min(10, diffusion)) : 0;
  const safeVort = Number.isFinite(vorticityStrength) ? Math.max(0, Math.min(100, vorticityStrength)) : 0;
  const { size: N, stride, u, v, u0, v0, dens, dens0, pressure, divergence, obstacles } = state;
  const iters = Number.isFinite(solverIterations)
    ? Math.max(1, Math.min(64, Math.floor(solverIterations)))
    : 10;

  for (let i = 0; i < u.length; i++) {
    if (!Number.isFinite(u[i])) u[i] = 0;
    if (!Number.isFinite(v[i])) v[i] = 0;
    if (!Number.isFinite(dens[i])) dens[i] = 0;
  }

  enforceObstacles(state);
  applyVorticityConfinement(state, safeDt, safeVort);

  // Velocity step
  diffuse(1, u0, u, safeVisc, safeDt, N, stride, iters, obstacles);
  diffuse(2, v0, v, safeVisc, safeDt, N, stride, iters, obstacles);
  project(u0, v0, pressure, divergence, N, stride, iters, obstacles);
  advect(1, u, u0, u0, v0, safeDt, N, stride, obstacles);
  advect(2, v, v0, u0, v0, safeDt, N, stride, obstacles);
  project(u, v, pressure, divergence, N, stride, iters, obstacles);

  // Velocity capping & damping for CFL stability
  const decay = Number.isFinite(dissipation) ? Math.max(0.9, Math.min(0.9995, dissipation)) : 0.985;
  for (let i = 0; i < u.length; i++) {
    if (obstacles[i] || !Number.isFinite(u[i]) || !Number.isFinite(v[i])) {
      u[i] = 0;
      v[i] = 0;
      continue;
    }
    u[i] *= 0.997;
    v[i] *= 0.997;
    if (u[i] > V_CAP) u[i] = V_CAP;
    else if (u[i] < -V_CAP) u[i] = -V_CAP;
    if (v[i] > V_CAP) v[i] = V_CAP;
    else if (v[i] < -V_CAP) v[i] = -V_CAP;
  }

  // Density step
  diffuse(0, dens0, dens, safeDiff, safeDt, N, stride, iters, obstacles);
  advect(0, dens, dens0, u, v, safeDt, N, stride, obstacles);

  // Dissipation decay
  for (let i = 0; i < dens.length; i++) {
    if (obstacles[i] || !Number.isFinite(dens[i])) {
      dens[i] = 0;
    } else {
      dens[i] = Math.max(0, Math.min(1000, dens[i] * decay));
    }
  }
}

/**
 * Precomputed color palettes for high-speed rasterization (256 entries each).
 * 0: Cyan-Neon (Electric cyber cyan / magenta)
 * 1: Magma / Thermal Fire (Dark violet -> red -> yellow -> white)
 * 2: Superfluid Deep Space (Indigo -> violet -> electric blue -> starlight)
 * 3: Schlieren Matrix Optics (High-contrast interference schlieren / toxic emerald)
 */
export const PALETTE_LUTS: Uint8Array[] = (() => {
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

  // 1: Magma / Thermal Fire
  const p1 = new Uint8Array(256 * 3);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    p1[i * 3 + 0] = Math.min(255, Math.floor(Math.min(1, t * 1.5) * 255));
    p1[i * 3 + 1] = Math.min(255, Math.floor(Math.max(0, t - 0.3) * 1.6 * 255));
    p1[i * 3 + 2] = Math.min(255, Math.floor(Math.max(0, t - 0.7) * 3.3 * 255));
  }
  luts.push(p1);

  // 2: Superfluid Deep Space
  const p2 = new Uint8Array(256 * 3);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    p2[i * 3 + 0] = Math.min(255, Math.floor((0.28 + 0.72 * Math.sin(t * 3.14 - 1.2)) * 255));
    p2[i * 3 + 1] = Math.min(255, Math.floor(Math.pow(t, 0.7) * 230));
    p2[i * 3 + 2] = Math.min(255, Math.floor((1 - t * 0.7) * 200 + 40));
  }
  luts.push(p2);

  // 3: Schlieren Cyber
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
  viewMode: FluidViewMode | boolean = 'dye'
): void {
  const { size: N, stride, u, v, dens, curl, pressure, obstacles } = state;
  const palLen = PALETTE_LUTS.length;
  const safePalIdx = Number.isFinite(paletteIndex)
    ? (((Math.trunc(paletteIndex) % palLen) + palLen) % palLen)
    : 0;
  const lut = PALETTE_LUTS[safePalIdx];
  const mode: FluidViewMode = typeof viewMode === 'boolean'
    ? (viewMode ? 'velocity' : 'dye')
    : viewMode;

  let outIdx = 0;
  for (let j = 1; j <= N; j++) {
    for (let i = 1; i <= N; i++) {
      if (outIdx + 3 >= rgbaOut.length) return;
      const idx = IX(i, j, stride);

      if (obstacles[idx]) {
        // Brutalist hazard-striped solid obstacle cell
        const stripe = ((i + j) & 2) !== 0;
        rgbaOut[outIdx + 0] = stripe ? 255 : 42;
        rgbaOut[outIdx + 1] = stripe ? 230 : 46;
        rgbaOut[outIdx + 2] = stripe ? 0 : 54;
        rgbaOut[outIdx + 3] = 255;
        outIdx += 4;
        continue;
      }

      if (mode === 'curl') {
        const rawC = Number.isFinite(curl[idx]) ? curl[idx] : 0;
        const c = rawC * 42;
        const mag = Math.min(255, Math.floor(Math.abs(c)));
        if (c >= 0) {
          rgbaOut[outIdx + 0] = mag;
          rgbaOut[outIdx + 1] = Math.floor(mag * 0.45);
          rgbaOut[outIdx + 2] = Math.floor(mag * 0.15);
        } else {
          rgbaOut[outIdx + 0] = Math.floor(mag * 0.1);
          rgbaOut[outIdx + 1] = Math.floor(mag * 0.75);
          rgbaOut[outIdx + 2] = mag;
        }
        rgbaOut[outIdx + 3] = mag > 2 ? 255 : Math.floor(mag * 110);
      } else if (mode === 'velocity') {
        const ux = Number.isFinite(u[idx]) ? u[idx] : 0;
        const vy = Number.isFinite(v[idx]) ? v[idx] : 0;
        const speed = Math.hypot(ux, vy);
        const val = Math.max(0, Math.min(255, Math.floor(speed * 38)));
        const angle = (Math.atan2(vy, ux) + Math.PI) / (2 * Math.PI);
        rgbaOut[outIdx + 0] = Math.min(255, Math.floor(val * (0.4 + 0.6 * Math.sin(angle * 6.28))));
        rgbaOut[outIdx + 1] = Math.min(255, Math.floor(val * (0.4 + 0.6 * Math.cos(angle * 6.28))));
        rgbaOut[outIdx + 2] = lut[val * 3 + 2];
        rgbaOut[outIdx + 3] = val > 2 ? 255 : Math.floor(val * 110);
      } else if (mode === 'pressure') {
        const rawP = Number.isFinite(pressure[idx]) ? pressure[idx] : 0;
        const pVal = rawP * 900;
        const mag = Math.min(255, Math.floor(Math.abs(pVal)));
        if (pVal >= 0) {
          rgbaOut[outIdx + 0] = mag;
          rgbaOut[outIdx + 1] = Math.floor(mag * 0.85);
          rgbaOut[outIdx + 2] = Math.floor(mag * 0.2);
        } else {
          rgbaOut[outIdx + 0] = Math.floor(mag * 0.35);
          rgbaOut[outIdx + 1] = Math.floor(mag * 0.2);
          rgbaOut[outIdx + 2] = mag;
        }
        rgbaOut[outIdx + 3] = mag > 2 ? 255 : Math.floor(mag * 110);
      } else {
        const rawD = Number.isFinite(dens[idx]) ? dens[idx] : 0;
        const rawC = Number.isFinite(curl[idx]) ? curl[idx] : 0;
        let intensity = rawD;
        if (safePalIdx === 3) {
          intensity = Math.abs(rawC) * 35 + rawD * 0.5;
        }
        const val = Math.max(0, Math.min(255, Math.floor(intensity)));
        rgbaOut[outIdx + 0] = lut[val * 3 + 0];
        rgbaOut[outIdx + 1] = lut[val * 3 + 1];
        rgbaOut[outIdx + 2] = lut[val * 3 + 2];
        rgbaOut[outIdx + 3] = val > 2 ? 255 : Math.floor(val * 127);
      }

      outIdx += 4;
    }
  }
}
