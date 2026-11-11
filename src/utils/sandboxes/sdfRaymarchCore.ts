/**
 * 3D Signed Distance Field (SDF) Raymarcher Pure Functional Core.
 * - Analytic GLSL Raymarching Fragment Shader + CPU Sphere-Tracing Fallback
 * - 6 Procedural Scenes:
 *   0: Torus Knot (Twisted Harmonic Torus)
 *   1: Infinite Pillars (Modular Spatial Domain Repetition Hall)
 *   2: Mandelbulb 3D Fractal (Power-8 Spherical Distance Estimator)
 *   3: Morphing Blob / Smooth CSG Metaballs (Polynomial smin)
 *   4: Menger Sponge Fractal (3-Iteration Recursive Cross Subtraction)
 *   5: Cyber Octahedron (Smooth CSG Octahedron Crystal)
 * - 4 Shading Modes:
 *   0: Phong + Soft Shadows + Ambient Occlusion + Fresnel Rim + Glow
 *   1: Normal Map (Tetrahedron Surface Gradient RGB)
 *   2: Step Heatmap (Sphere-Tracing Convergence Cost)
 *   3: Ambient Occlusion (5-Tap Volumetric Cavity Occlusion)
 * - 3 Shader Glow Palettes: Cyan, Amber, Magenta
 * - 3D Orbit Camera Orthonormal Basis Computer
 */

export interface CameraBasis {
  eye: [number, number, number];
  forward: [number, number, number];
  right: [number, number, number];
  up: [number, number, number];
}

export interface SdfTraceResult {
  hit: boolean;
  t: number;
  steps: number;
  minDist: number;
}

export interface CpuSdfRenderParams {
  time: number;
  shape: number;
  colorMode: number;
  shadeMode: number;
  maxSteps: number;
  smoothK: number;
  twist: number;
  repMode: number;
  basis: CameraBasis;
}

/**
 * Computes 3D camera orthonormal basis from orbit spherical coordinates.
 */
export function computeOrbitCameraBasis(
  yaw: number,
  pitch: number,
  distance: number,
): CameraBasis {
  const safeYaw = Number.isFinite(yaw) ? yaw % (Math.PI * 2) : 0;
  const safePitch = Number.isFinite(pitch) ? pitch : 0;
  const safeDist = Number.isFinite(distance) ? distance : 3.5;
  const clampedPitch = Math.max(-1.45, Math.min(1.45, safePitch));
  const clampedDist = Math.max(1.2, Math.min(12.0, safeDist));

  const cosP = Math.cos(clampedPitch);
  const sinP = Math.sin(clampedPitch);
  const cosY = Math.cos(safeYaw);
  const sinY = Math.sin(safeYaw);

  const eyeX = clampedDist * cosP * sinY;
  const eyeY = clampedDist * sinP;
  const eyeZ = clampedDist * cosP * cosY;

  // Forward vector pointing from eye to origin (0, 0, 0)
  const dLen = Math.sqrt(eyeX * eyeX + eyeY * eyeY + eyeZ * eyeZ) || 1;
  const fx = -eyeX / dLen;
  const fy = -eyeY / dLen;
  const fz = -eyeZ / dLen;

  // World up is (0, 1, 0)
  // Right = normalize(forward x worldUp)
  let rx = -fz;
  let ry = 0;
  let rz = fx;
  const rLen = Math.sqrt(rx * rx + rz * rz);
  if (rLen > 1e-6) {
    rx /= rLen;
    rz /= rLen;
  } else {
    rx = 1;
    ry = 0;
    rz = 0;
  }

  // Up = normalize(right x forward)
  let ux = ry * fz - rz * fy;
  let uy = rz * fx - rx * fz;
  let uz = rx * fy - ry * fx;
  const uLen = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1;
  ux /= uLen;
  uy /= uLen;
  uz /= uLen;

  return {
    eye: [eyeX, eyeY, eyeZ],
    forward: [fx, fy, fz],
    right: [rx, ry, rz],
    up: [ux, uy, uz],
  };
}

// --- Pure CPU SDF Primitives & Operators ---

export function sdSphere(px: number, py: number, pz: number, s: number): number {
  return Math.hypot(px, py, pz) - s;
}

export function sdBox(
  px: number,
  py: number,
  pz: number,
  bx: number,
  by: number,
  bz: number,
): number {
  const qx = Math.abs(px) - bx;
  const qy = Math.abs(py) - by;
  const qz = Math.abs(pz) - bz;
  const outDist = Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0));
  const inDist = Math.min(Math.max(qx, Math.max(qy, qz)), 0);
  return outDist + inDist;
}

export function sdTorus(
  px: number,
  py: number,
  pz: number,
  tx: number,
  ty: number,
): number {
  const qx = Math.hypot(px, pz) - tx;
  return Math.hypot(qx, py) - ty;
}

export function sdOctahedron(px: number, py: number, pz: number, s: number): number {
  return (Math.abs(px) + Math.abs(py) + Math.abs(pz) - s) * 0.57735027;
}

export function smin(a: number, b: number, k: number): number {
  const safeK = Number.isFinite(k) ? Math.max(1e-4, k) : 0.4;
  const h = Math.max(0, Math.min(1, 0.5 + (0.5 * (b - a)) / safeK));
  return b * (1 - h) + a * h - safeK * h * (1 - h);
}

function glslMod(x: number, y: number): number {
  return x - y * Math.floor(x / y);
}

function rotate2D(x: number, y: number, angle: number): [number, number] {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [c * x - s * y, s * x + c * y];
}

/**
 * Evaluates the 3D Signed Distance Field at world point (px, py, pz).
 */
export function evaluateSdfScene(
  px: number,
  py: number,
  pz: number,
  shape: number,
  time: number,
  smoothK = 0.4,
  twist = 0.0,
  repMode = 0,
): number {
  if (
    !Number.isFinite(px) ||
    !Number.isFinite(py) ||
    !Number.isFinite(pz) ||
    Math.abs(px) > 1e6 ||
    Math.abs(py) > 1e6 ||
    Math.abs(pz) > 1e6
  ) {
    return 1e9;
  }
  const safeTime = Number.isFinite(time) ? time % (Math.PI * 2000) : 0;
  const safeSmoothK = Number.isFinite(smoothK) ? Math.max(0, Math.min(10, smoothK)) : 0.4;
  const safeTwist = Number.isFinite(twist) ? Math.max(-100, Math.min(100, twist)) : 0;
  time = safeTime;
  smoothK = safeSmoothK;
  twist = safeTwist;

  let x = px;
  let y = py;
  let z = pz;

  // Optional Plus Mode spatial domain repetition override
  if (repMode === 1) {
    x = glslMod(x + 2.0, 4.0) - 2.0;
    z = glslMod(z + 2.0, 4.0) - 2.0;
  } else if (repMode === 2) {
    x = glslMod(x + 2.0, 4.0) - 2.0;
    y = glslMod(y + 2.0, 4.0) - 2.0;
    z = glslMod(z + 2.0, 4.0) - 2.0;
  }

  // Optional Plus Mode domain twist along Y axis
  if (Math.abs(twist) > 1e-4) {
    const [tx, tz] = rotate2D(x, z, y * twist);
    x = tx;
    z = tz;
  }

  if (shape === 0) {
    // 0: Torus Knot / Harmonic Twisted Torus
    const [rx, ry] = rotate2D(x, y, time * 0.4);
    const [rx2, rz] = rotate2D(rx, z, time * 0.3);
    const tube = 0.35 + 0.1 * Math.sin(rx2 * 4.0 + time * 2.0);
    return sdTorus(rx2, ry, rz, 1.1, tube);
  }

  if (shape === 1) {
    // 1: Infinite Brutalist Pillars (modular XZ domain repetition + floor)
    const qx = glslMod(x + 1.5, 3.0) - 1.5;
    const qz = glslMod(z + 1.5, 3.0) - 1.5;
    const pillar = sdBox(qx, y, qz, 0.35, 1.8, 0.35);
    const ring = sdBox(qx, glslMod(y + 0.6, 1.2) - 0.6, qz, 0.44, 0.08, 0.44);
    const col = smin(pillar, ring, smoothK * 0.35);
    return Math.min(col, y + 1.2);
  }

  if (shape === 2) {
    // 2: Mandelbulb 3D Fractal (power 8)
    let wx = x;
    let wy = y;
    let wz = z;
    let m = wx * wx + wy * wy + wz * wz;
    let dz = 1.0;
    for (let i = 0; i < 4; i++) {
      dz = 8.0 * Math.pow(Math.max(m, 1e-6), 3.5) * dz + 1.0;
      const r = Math.sqrt(Math.max(m, 1e-8));
      const b = 8.0 * Math.acos(Math.max(-1, Math.min(1, wy / Math.max(r, 1e-4))));
      const a = 8.0 * Math.atan2(wx, wz);
      const r8 = Math.pow(r, 8.0);
      wx = x + r8 * Math.sin(b) * Math.sin(a);
      wy = y + r8 * Math.cos(b);
      wz = z + r8 * Math.sin(b) * Math.cos(a);
      m = wx * wx + wy * wy + wz * wz;
      if (m > 4.0) break;
    }
    return (0.25 * Math.log(Math.max(m, 1e-4)) * Math.sqrt(Math.max(m, 1e-4))) / Math.max(dz, 1e-4);
  }

  if (shape === 3) {
    // 3: Morphing Blob / Smooth CSG Metaballs
    const d1 =
      Math.hypot(
        x - Math.sin(time * 0.9) * 0.8,
        y - Math.cos(time * 0.7) * 0.6,
        z,
      ) - 0.72;
    const d2 =
      Math.hypot(
        x - Math.cos(time * 0.8) * 0.7,
        y,
        z - Math.sin(time * 1.1) * 0.8,
      ) - 0.65;
    const d3 =
      Math.hypot(
        x,
        y - Math.sin(time * 1.2) * 0.7,
        z - Math.cos(time * 0.6) * 0.7,
      ) - 0.58;
    const blended = smin(smin(d1, d2, smoothK), d3, smoothK);
    const ripple =
      0.08 *
      Math.sin(4.0 * x + time * 2.0) *
      Math.sin(4.0 * y + time * 2.0) *
      Math.sin(4.0 * z + time * 2.0);
    return blended + ripple;
  }

  if (shape === 4) {
    // 4: Menger Sponge 3D Fractal
    let d = sdBox(x, y, z, 1.0, 1.0, 1.0);
    let s = 1.0;
    for (let m = 0; m < 3; m++) {
      const ax = glslMod(x * s, 2.0) - 1.0;
      const ay = glslMod(y * s, 2.0) - 1.0;
      const az = glslMod(z * s, 2.0) - 1.0;
      s *= 3.0;
      const rx = Math.abs(1.0 - 3.0 * Math.abs(ax));
      const ry = Math.abs(1.0 - 3.0 * Math.abs(ay));
      const rz = Math.abs(1.0 - 3.0 * Math.abs(az));
      const da = Math.max(rx, ry);
      const db = Math.max(ry, rz);
      const dc = Math.max(rz, rx);
      const c = (Math.min(da, Math.min(db, dc)) - 1.0) / s;
      d = Math.max(d, c);
    }
    return d;
  }

  // 5: Cyber Octahedron + Smooth CSG Orbiting Core
  const [ry, rz1] = rotate2D(y, z, time * 0.5);
  const [rx, rz] = rotate2D(x, rz1, time * 0.6);
  const oct = sdOctahedron(rx, ry, rz, 1.3 + 0.15 * Math.sin(time * 3.0));
  const cavity = sdSphere(rx, ry, rz, 0.85);
  const shell = Math.max(oct, -cavity);
  const core = sdSphere(rx, ry, rz, 0.45 + 0.1 * Math.cos(time * 2.5));
  return smin(shell, core, smoothK * 0.5);
}

/**
 * Computes unit surface normal via Tetrahedron finite differences.
 */
export function computeSdfNormal(
  px: number,
  py: number,
  pz: number,
  shape: number,
  time: number,
  smoothK = 0.4,
  twist = 0.0,
  repMode = 0,
): [number, number, number] {
  const h = 0.001;
  const d1 = evaluateSdfScene(px + h, py - h, pz - h, shape, time, smoothK, twist, repMode);
  const d2 = evaluateSdfScene(px - h, py - h, pz + h, shape, time, smoothK, twist, repMode);
  const d3 = evaluateSdfScene(px - h, py + h, pz - h, shape, time, smoothK, twist, repMode);
  const d4 = evaluateSdfScene(px + h, py + h, pz + h, shape, time, smoothK, twist, repMode);

  const nx = d1 - d2 - d3 + d4;
  const ny = -d1 - d2 + d3 + d4;
  const nz = -d1 + d2 - d3 + d4;
  const len = Math.hypot(nx, ny, nz) || 1;
  return [nx / len, ny / len, nz / len];
}

/**
 * Sphere-traces a ray from `ro` along unit direction `rd`.
 */
export function sphereTraceRay(
  ro: [number, number, number],
  rd: [number, number, number],
  shape: number,
  time: number,
  maxSteps = 64,
  smoothK = 0.4,
  twist = 0.0,
  repMode = 0,
): SdfTraceResult {
  let t = 0.0;
  let minDist = 1e9;
  const stepsLimit = Math.max(8, Math.min(128, Number.isFinite(maxSteps) ? Math.floor(maxSteps) : 64));

  for (let i = 0; i < stepsLimit; i++) {
    const px = ro[0] + rd[0] * t;
    const py = ro[1] + rd[1] * t;
    const pz = ro[2] + rd[2] * t;
    const d = evaluateSdfScene(px, py, pz, shape, time, smoothK, twist, repMode);
    if (!Number.isFinite(d)) {
      return { hit: false, t, steps: i + 1, minDist };
    }
    if (d < minDist) minDist = d;
    if (d < 0.001) {
      return { hit: true, t, steps: i + 1, minDist: d };
    }
    t += d;
    if (t > 20.0) {
      return { hit: false, t, steps: i + 1, minDist };
    }
  }
  return { hit: false, t, steps: stepsLimit, minDist };
}

/**
 * Renders a complete CPU raymarched frame into an RGBA Uint8ClampedArray buffer.
 * Used when WebGL context creation is unavailable or in headless verification.
 */
export function renderCpuSdfFrame(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  params: CpuSdfRenderParams,
): void {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return;
  }
  const w = Math.floor(width);
  const h = Math.floor(height);
  if (pixels.length < w * h * 4) return;

  const { time, shape, colorMode, shadeMode, maxSteps, smoothK, twist, repMode, basis } = params;
  const safeMaxSteps = Math.max(1, Number.isFinite(maxSteps) ? Math.floor(maxSteps) : 64);
  const minDim = Math.min(w, h) || 1;
  const [ex, ey, ez] = basis.eye;
  const [fx, fy, fz] = basis.forward;
  const [rx, ry, rz] = basis.right;
  const [ux, uy, uz] = basis.up;

  // Base palette RGB (0..1)
  let palR = 0.0;
  let palG = 0.94;
  let palB = 1.0;
  if (colorMode === 1) {
    palR = 1.0;
    palG = 0.9;
    palB = 0.0;
  } else if (colorMode === 2) {
    palR = 1.0;
    palG = 0.16;
    palB = 0.52;
  }

  const lx = 0.49;
  const ly = 0.73;
  const lz = 0.47;

  for (let py = 0; py < h; py++) {
    const uvy = (h * 0.5 - py) / minDim;
    for (let px = 0; px < w; px++) {
      const uvx = (px - w * 0.5) / minDim;
      let rdx = uvx * rx + uvy * ux + 1.5 * fx;
      let rdy = uvx * ry + uvy * uy + 1.5 * fy;
      let rdz = uvx * rz + uvy * uz + 1.5 * fz;
      const rLen = Math.hypot(rdx, rdy, rdz) || 1;
      rdx /= rLen;
      rdy /= rLen;
      rdz /= rLen;

      const trace = sphereTraceRay(
        [ex, ey, ez],
        [rdx, rdy, rdz],
        shape,
        time,
        maxSteps,
        smoothK,
        twist,
        repMode,
      );

      let r = 0.02;
      let g = 0.02;
      let b = 0.04;

      if (shadeMode === 2) {
        // Step Heatmap mode
        const heat = Math.min(1, trace.steps / safeMaxSteps);
        r = Math.min(1, heat * 1.8);
        g = Math.pow(heat, 2.0) * 0.9;
        b = 0.25 + (1 - heat) * 0.6;
      } else if (trace.hit) {
        const hx = ex + rdx * trace.t;
        const hy = ey + rdy * trace.t;
        const hz = ez + rdz * trace.t;
        const [nx, ny, nz] = computeSdfNormal(hx, hy, hz, shape, time, smoothK, twist, repMode);

        if (shadeMode === 1) {
          // Normal Map mode
          r = 0.5 + 0.5 * nx;
          g = 0.5 + 0.5 * ny;
          b = 0.5 + 0.5 * nz;
        } else {
          // Ambient occlusion (3-tap fast CPU AO)
          let occ = 0;
          for (let a = 1; a <= 3; a++) {
            const h = 0.04 * a;
            const d = evaluateSdfScene(
              hx + nx * h,
              hy + ny * h,
              hz + nz * h,
              shape,
              time,
              smoothK,
              twist,
              repMode,
            );
            occ += (h - d) * Math.pow(0.85, a);
          }
          const ao = Math.max(0, Math.min(1, 1 - 2.5 * occ));

          if (shadeMode === 3) {
            // Pure AO mode
            r = ao * (0.75 + 0.25 * palR);
            g = ao * (0.75 + 0.25 * palG);
            b = ao * (0.75 + 0.25 * palB);
          } else {
            // Phong + AO + Fresnel + Volumetric Glow
            const diff = Math.max(0, nx * lx + ny * ly + nz * lz);
            const ndotv = Math.max(0, -(rdx * nx + rdy * ny + rdz * nz));
            const fresnel = Math.pow(1 - ndotv, 3);
            const glow = (trace.steps / safeMaxSteps) * 0.35;
            const shade = diff * 0.75 + 0.2 * ao + glow;
            r = palR * shade + fresnel * 0.55;
            g = palG * shade + fresnel * 0.65;
            b = palB * shade + fresnel * 0.75;
          }
        }
      }

      const idx = (py * w + px) * 4;
      pixels[idx] = Math.max(0, Math.min(255, Math.round(r * 255)));
      pixels[idx + 1] = Math.max(0, Math.min(255, Math.round(g * 255)));
      pixels[idx + 2] = Math.max(0, Math.min(255, Math.round(b * 255)));
      pixels[idx + 3] = 255;
    }
  }
}

export const SDF_VERTEX_SHADER_GLSL = `
attribute vec2 a_pos;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

export const SDF_FRAGMENT_SHADER_GLSL = `
precision highp float;

uniform vec2 u_res;
uniform float u_time;
uniform vec2 u_mouse;
uniform int u_shape;     // 0: Torus Knot, 1: Infinite Pillars, 2: Mandelbulb, 3: Morphing Blob, 4: Menger Sponge, 5: Cyber Octahedron
uniform int u_color;     // 0: Cyan, 1: Amber, 2: Magenta
uniform int u_shade;     // 0: Phong+Shadow, 1: Normal Map, 2: Step Heatmap, 3: Ambient Occlusion
uniform int u_max_steps; // 16..128
uniform float u_zoom;
uniform float u_smooth_k;
uniform float u_twist;
uniform int u_rep_mode;  // 0: Scene Default, 1: Infinite XZ, 2: Infinite XYZ

uniform vec3 u_cam_eye;
uniform vec3 u_cam_forward;
uniform vec3 u_cam_right;
uniform vec3 u_cam_up;

mat2 rot(float a) {
  float s = sin(a), c = cos(a);
  return mat2(c, -s, s, c);
}

float sdSphere(vec3 p, float s) {
  return length(p) - s;
}

float sdBox(vec3 p, vec3 b) {
  vec3 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0);
}

float sdTorus(vec3 p, vec2 t) {
  vec2 q = vec2(length(p.xz) - t.x, p.y);
  return length(q) - t.y;
}

float sdOctahedron(vec3 p, float s) {
  p = abs(p);
  return (p.x + p.y + p.z - s) * 0.57735027;
}

float smin(float a, float b, float k) {
  float sk = max(k, 0.001);
  float h = clamp(0.5 + 0.5 * (b - a) / sk, 0.0, 1.0);
  return mix(b, a, h) - sk * h * (1.0 - h);
}

// 2. Mandelbulb 3D Fractal (pole-safe & zero-radius-safe for strict GLSL ES 1.00)
float sdMandelbulb(vec3 p) {
  vec3 w = p;
  float m = dot(w, w);
  float dz = 1.0;
  for (int i = 0; i < 4; i++) {
    float safeM = max(m, 1e-6);
    dz = 8.0 * pow(safeM, 3.5) * dz + 1.0;
    float r = sqrt(safeM);
    float b = 8.0 * acos(clamp(w.y / r, -1.0, 1.0));
    float a = (abs(w.x) + abs(w.z) > 1e-6) ? 8.0 * atan(w.x, w.z) : 0.0;
    float r2 = m * m;
    float r8 = r2 * r2;
    w = p + r8 * vec3(sin(b) * sin(a), cos(b), sin(b) * cos(a));
    m = dot(w, w);
    if (m > 4.0) break;
  }
  return 0.25 * log(max(m, 1e-4)) * sqrt(max(m, 1e-4)) / max(dz, 1e-4);
}

// 4. Menger Sponge 3D
float sdMenger(vec3 p) {
  float d = sdBox(p, vec3(1.0));
  float s = 1.0;
  for (int m = 0; m < 3; m++) {
    vec3 a = mod(p * s, 2.0) - 1.0;
    s *= 3.0;
    vec3 r = abs(1.0 - 3.0 * abs(a));
    float da = max(r.x, r.y);
    float db = max(r.y, r.z);
    float dc = max(r.z, r.x);
    float c = (min(da, min(db, dc)) - 1.0) / s;
    d = max(d, c);
  }
  return d;
}

float map(vec3 p) {
  if (u_rep_mode == 1) {
    p.xz = mod(p.xz + 2.0, 4.0) - 2.0;
  } else if (u_rep_mode == 2) {
    p = mod(p + 2.0, 4.0) - 2.0;
  }

  if (abs(u_twist) > 0.001) {
    p.xz *= rot(p.y * u_twist);
  }

  if (u_shape == 0) {
    // Torus Knot with harmonic tube modulation
    p.xy *= rot(u_time * 0.4);
    p.xz *= rot(u_time * 0.3);
    return sdTorus(p, vec2(1.1, 0.35 + 0.1 * sin(p.x * 4.0 + u_time * 2.0)));
  } else if (u_shape == 1) {
    // Infinite repetition Brutalist pillars + floor
    vec3 q = p;
    q.xz = mod(q.xz + 1.5, 3.0) - 1.5;
    float pillar = sdBox(q, vec3(0.35, 1.8, 0.35));
    vec3 qr = q;
    qr.y = mod(qr.y + 0.6, 1.2) - 0.6;
    float ring = sdBox(qr, vec3(0.44, 0.08, 0.44));
    float col = smin(pillar, ring, u_smooth_k * 0.35);
    return min(col, p.y + 1.2);
  } else if (u_shape == 2) {
    // Mandelbulb 3D Fractal
    p.xz *= rot(u_time * 0.18);
    return sdMandelbulb(p);
  } else if (u_shape == 3) {
    // Morphing Blob / Smooth CSG Metaballs
    float d1 = length(p - vec3(sin(u_time * 0.9) * 0.8, cos(u_time * 0.7) * 0.6, 0.0)) - 0.72;
    float d2 = length(p - vec3(cos(u_time * 0.8) * 0.7, 0.0, sin(u_time * 1.1) * 0.8)) - 0.65;
    float d3 = length(p - vec3(0.0, sin(u_time * 1.2) * 0.7, cos(u_time * 0.6) * 0.7)) - 0.58;
    float d = smin(smin(d1, d2, u_smooth_k), d3, u_smooth_k);
    d += 0.08 * sin(4.0 * p.x + u_time * 2.0) * sin(4.0 * p.y + u_time * 2.0) * sin(4.0 * p.z + u_time * 2.0);
    return d;
  } else if (u_shape == 4) {
    // Menger Sponge Fractal
    p.xz *= rot(u_time * 0.22);
    p.yz *= rot(u_time * 0.15);
    return sdMenger(p);
  } else {
    // Cyber Octahedron with Smooth CSG Core
    p.yz *= rot(u_time * 0.5);
    p.xz *= rot(u_time * 0.6);
    float oct = sdOctahedron(p, 1.3 + 0.15 * sin(u_time * 3.0));
    float cavity = sdSphere(p, 0.85);
    float shell = max(oct, -cavity);
    float core = sdSphere(p, 0.45 + 0.1 * cos(u_time * 2.5));
    return smin(shell, core, u_smooth_k * 0.5);
  }
}

vec3 calcNormal(vec3 p) {
  const float h = 0.001;
  const vec2 k = vec2(1.0, -1.0);
  vec3 g =
    k.xyy * map(p + k.xyy * h) +
    k.yyx * map(p + k.yyx * h) +
    k.yxy * map(p + k.yxy * h) +
    k.xxx * map(p + k.xxx * h);
  float len = length(g);
  return len > 1e-6 ? g / len : vec3(0.0, 1.0, 0.0);
}

float calcSoftShadow(vec3 ro, vec3 rd, float mint, float maxt, float k) {
  float res = 1.0;
  float t = mint;
  for (int i = 0; i < 24; i++) {
    float h = map(ro + rd * t);
    res = min(res, k * h / max(t, 1e-4));
    t += clamp(h, 0.02, 0.2);
    if (res < 0.005 || t > maxt) break;
  }
  return clamp(res, 0.0, 1.0);
}

float calcAO(vec3 p, vec3 n) {
  float occ = 0.0;
  float sca = 1.0;
  for (int i = 0; i < 5; i++) {
    float h = 0.01 + 0.12 * float(i) / 4.0;
    float d = map(p + h * n);
    occ += (h - d) * sca;
    sca *= 0.95;
  }
  return clamp(1.0 - 3.0 * occ, 0.0, 1.0);
}

vec3 heatmapPalette(float t) {
  float st = max(t, 1e-5);
  return clamp(
    vec3(
      1.6 * st,
      pow(st, 1.8) * 1.1,
      0.25 + 0.75 * sin(st * 3.14159)
    ),
    0.0,
    1.0
  );
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / max(min(u_res.x, u_res.y), 1.0);

  vec3 ro = u_cam_eye;
  vec3 rd = normalize(uv.x * u_cam_right + uv.y * u_cam_up + 1.5 * u_cam_forward);

  float t = 0.0;
  float d = 0.0;
  int stepsTaken = 0;
  bool hit = false;

  for (int i = 0; i < 128; i++) {
    if (i >= u_max_steps) break;
    stepsTaken = i + 1;
    vec3 p = ro + rd * t;
    d = map(p);
    if (d < 0.001) {
      hit = true;
      break;
    }
    t += d;
    if (t > 20.0) break;
  }

  vec3 baseCol = vec3(0.0, 0.94, 1.0); // Cyan
  if (u_color == 1) baseCol = vec3(1.0, 0.9, 0.0); // Amber
  if (u_color == 2) baseCol = vec3(1.0, 0.16, 0.52); // Magenta

  float stepRatio = float(stepsTaken) / max(float(u_max_steps), 1.0);

  if (u_shade == 2) {
    // Step Heatmap Diagnostic Mode
    vec3 heat = heatmapPalette(stepRatio);
    if (!hit) heat *= 0.65;
    gl_FragColor = vec4(heat, 1.0);
    return;
  }

  vec3 col = vec3(0.02, 0.02, 0.04) * (1.0 - length(uv) * 0.45);
  col += baseCol * stepRatio * 0.15; // Subtle volumetric halo even on miss

  if (hit && t < 20.0) {
    vec3 p = ro + rd * t;
    vec3 n = calcNormal(p);

    if (u_shade == 1) {
      // Surface Normal Map Mode
      col = 0.5 + 0.5 * n;
    } else {
      float ao = calcAO(p, n);
      if (u_shade == 3) {
        // Pure Ambient Occlusion Mode
        col = mix(vec3(0.03), mix(vec3(0.95), baseCol, 0.35), ao);
      } else {
        // Phong + Soft Shadow + AO + Fresnel Rim + Volumetric Glow
        vec3 light = normalize(vec3(0.8, 1.4, -0.9));
        float diff = max(dot(n, light), 0.0);
        float shadow = calcSoftShadow(p + n * 0.003, light, 0.02, 4.0, 14.0);
        vec3 halfVec = normalize(light - rd);
        float spec = pow(max(dot(n, halfVec), 0.0), 28.0) * shadow;
        float fresnel = pow(1.0 - max(dot(-rd, n), 0.0), 3.0);

        col = baseCol * (diff * (0.35 + 0.65 * shadow) + 0.18 * ao);
        col += vec3(1.0) * (spec * 0.5 + fresnel * 0.55);
        col += baseCol * stepRatio * 0.28;

        // Distance fog for infinite pillars
        float fog = exp(-0.045 * t * t);
        col = mix(vec3(0.02, 0.02, 0.04), col, fog);
      }
    }
  }

  gl_FragColor = vec4(col, 1.0);
}
`;
