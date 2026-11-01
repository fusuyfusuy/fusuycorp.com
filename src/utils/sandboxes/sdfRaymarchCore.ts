/**
 * 3D Signed Distance Field (SDF) Raymarcher Pure Functional Core.
 * - Analytic GLSL Raymarching Fragment Shader
 * - 4 Selectable Procedural Scenes: Mandelbulb, Menger Sponge, Twist Torus, Smooth-Boolean Metaballs
 * - Tetrahedron Normal Calculation, Soft Shadows, Ambient Occlusion, and Fresnel Rim Lighting
 * - 3D Orbit Camera Basis Computer
 */

export interface CameraBasis {
  eye: [number, number, number];
  forward: [number, number, number];
  right: [number, number, number];
  up: [number, number, number];
}

/**
 * Computes 3D camera orthonormal basis from orbit spherical coordinates.
 */
export function computeOrbitCameraBasis(
  yaw: number,
  pitch: number,
  distance: number,
): CameraBasis {
  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);

  const eyeX = distance * cosP * sinY;
  const eyeY = distance * sinP;
  const eyeZ = distance * cosP * cosY;

  // Forward vector pointing from eye to origin (0, 0, 0)
  const dLen = Math.sqrt(eyeX * eyeX + eyeY * eyeY + eyeZ * eyeZ) || 1;
  const fx = -eyeX / dLen;
  const fy = -eyeY / dLen;
  const fz = -eyeZ / dLen;

  // World up is (0, 1, 0)
  // Right = forward x worldUp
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

  // Up = right x forward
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

export const SDF_FRAGMENT_SHADER_GLSL = `
precision highp float;

uniform vec2 u_res;
uniform float u_time;
uniform int u_shape; // 0: Mandelbulb, 1: Menger Sponge, 2: Twist Torus, 3: Metaballs
uniform vec3 u_cam_eye;
uniform vec3 u_cam_forward;
uniform vec3 u_cam_right;
uniform vec3 u_cam_up;

// Distance primitives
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

// 0. Mandelbulb 3D Fractal
float sdMandelbulb(vec3 p) {
  vec3 w = p;
  float m = dot(w, w);
  float dz = 1.0;
  for (int i = 0; i < 4; i++) {
    dz = 8.0 * pow(m, 3.5) * dz + 1.0;
    float r = length(w);
    float b = 8.0 * acos(clamp(w.y / max(r, 1e-4), -1.0, 1.0));
    float a = 8.0 * atan(w.x, w.z);
    w = p + pow(r, 8.0) * vec3(sin(b) * sin(a), cos(b), sin(b) * cos(a));
    m = dot(w, w);
    if (m > 4.0) break;
  }
  return 0.25 * log(max(m, 1e-4)) * sqrt(m) / max(dz, 1e-4);
}

// 1. Menger Sponge 3D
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

// 2. Twist Torus
float sdTwistTorus(vec3 p) {
  float k = 2.0;
  float c = cos(k * p.y + u_time * 0.5);
  float s = sin(k * p.y + u_time * 0.5);
  mat2 m = mat2(c, -s, s, c);
  vec3 q = vec3(m * p.xz, p.y);
  return sdTorus(q.xzy, vec2(1.2, 0.38));
}

// 3. Smooth-Boolean Metaballs
float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float sdMetaballs(vec3 p) {
  float d1 = length(p - vec3(sin(u_time * 0.9) * 0.8, cos(u_time * 0.7) * 0.6, 0.0)) - 0.7;
  float d2 = length(p - vec3(cos(u_time * 0.8) * 0.7, 0.0, sin(u_time * 1.1) * 0.8)) - 0.65;
  float d3 = length(p - vec3(0.0, sin(u_time * 1.2) * 0.7, cos(u_time * 0.6) * 0.7)) - 0.55;
  return smin(smin(d1, d2, 0.4), d3, 0.4);
}

float map(vec3 p) {
  if (u_shape == 0) return sdMandelbulb(p);
  if (u_shape == 1) return sdMenger(p);
  if (u_shape == 2) return sdTwistTorus(p);
  return sdMetaballs(p);
}

// Tetrahedron Normals
vec3 calcNormal(vec3 p) {
  const vec2 k = vec2(1.0, -1.0);
  return normalize(
    k.xyy * map(p + k.xyy * 0.001) +
    k.yyx * map(p + k.yyx * 0.001) +
    k.yxy * map(p + k.yxy * 0.001) +
    k.xxx * map(p + k.xxx * 0.001)
  );
}

// Soft Shadows
float calcSoftShadow(vec3 ro, vec3 rd, float mint, float maxt, float k) {
  float res = 1.0;
  float t = mint;
  for (int i = 0; i < 24; i++) {
    float h = map(ro + rd * t);
    res = min(res, k * h / t);
    t += clamp(h, 0.02, 0.2);
    if (res < 0.005 || t > maxt) break;
  }
  return clamp(res, 0.0, 1.0);
}

// Ambient Occlusion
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

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / min(u_res.x, u_res.y);

  // Reconstruct ray direction from camera basis
  vec3 ro = u_cam_eye;
  vec3 rd = normalize(uv.x * u_cam_right + uv.y * u_cam_up + 1.6 * u_cam_forward);

  // Raymarching loop
  float t = 0.0;
  float d = 0.0;
  int hitStep = -1;

  for (int i = 0; i < 80; i++) {
    vec3 p = ro + rd * t;
    d = map(p);
    if (d < 0.001) {
      hitStep = i;
      break;
    }
    t += d;
    if (t > 20.0) break;
  }

  if (hitStep >= 0) {
    vec3 p = ro + rd * t;
    vec3 n = calcNormal(p);
    vec3 lightDir = normalize(vec3(0.8, 1.2, 0.9));

    float diff = max(dot(n, lightDir), 0.0);
    float shadow = calcSoftShadow(p, lightDir, 0.02, 3.0, 16.0);
    float ao = calcAO(p, n);
    float fresnel = pow(1.0 - max(dot(-rd, n), 0.0), 3.0);

    // Cyberpunk/Brutalist shading
    vec3 baseCol = vec3(0.9, 0.8, 0.1);
    if (u_shape == 0) baseCol = vec3(1.0, 0.16, 0.52); // Neon pink
    else if (u_shape == 1) baseCol = vec3(0.0, 0.94, 1.0); // Cyan
    else if (u_shape == 2) baseCol = vec3(0.64, 0.9, 0.2); // Lime

    vec3 col = baseCol * (diff * shadow * 0.7 + 0.15 * ao);
    col += vec3(0.2, 0.8, 1.0) * fresnel * 0.8;
    col += baseCol * (float(hitStep) / 80.0) * 0.3; // Glow interior

    gl_FragColor = vec4(col, 1.0);
  } else {
    // Background gradient with vignette
    float vig = 1.0 - length(uv) * 0.5;
    vec3 bg = vec3(0.02, 0.02, 0.04) * vig;
    gl_FragColor = vec4(bg, 1.0);
  }
}
`;
