/**
 * Greenroom Esoteric Lab — GPU SDF Raymarcher (`sdf-raymarcher`).
 * - WebGL2 (#version 300 es) & WebGL1 (GLSL 1.00 ES) fullscreen-triangle raymarcher.
 * - Clean automatic CPU raymarching Canvas2D fallback via `host.requestFallback2d()` when
 *   WebGL is unavailable or shader compilation/linking fails.
 * - 5 smooth-min CSG & fractal scenes: Alien Core, Torus-Gyroid, Mandelbulb, Menger Sponge,
 *   and Infinite Pillars — with soft penumbra shadows, 5-tap AO, Fresnel reflections,
 *   ACES tone mapping, and pointer orbit + wheel zoom camera.
 * - Complete WebGL resource teardown (`deleteProgram`, `deleteShader`, `deleteBuffer`, `deleteVertexArray`).
 */

import { clampFinite, warnOnce } from '../engine/diagnostics.ts';
import type {
  AuxCanvasHandle,
  CanvasSize,
  ControlSpec,
  ControlValue,
  PointerInput,
  SandboxHostApi,
  SandboxPlugin,
  SandboxPluginInstance,
  WheelInput,
} from '../engine/types.ts';

type SceneId = 'alien-core' | 'torus-gyroid' | 'mandelbulb' | 'menger' | 'infinite-pillars';
type PaletteId = 'neon' | 'solar' | 'ice' | 'obsidian';

const SCENE_INDEX: Record<SceneId, number> = {
  'alien-core': 0,
  'torus-gyroid': 1,
  mandelbulb: 2,
  menger: 3,
  'infinite-pillars': 4,
};

const PALETTE_INDEX: Record<PaletteId, number> = {
  neon: 0,
  solar: 1,
  ice: 2,
  obsidian: 3,
};

const VALID_SCENES = new Set<string>(Object.keys(SCENE_INDEX));
const VALID_PALETTES = new Set<string>(Object.keys(PALETTE_INDEX));

const SDF_CONTROLS: readonly ControlSpec[] = [
  {
    kind: 'readout',
    id: 'telemetry',
    columns: 3,
    items: [
      { id: 'backend', label: { tr: 'MOTOR', en: 'BACKEND' }, value: 'GL2', tone: 'pink' },
      { id: 'sceneTag', label: { tr: 'SAHNE', en: 'SCENE' }, value: 'CORE', tone: 'cyan' },
      { id: 'stepsTag', label: { tr: 'ADIM', en: 'STEPS' }, value: '72', tone: 'yellow' },
    ],
  },
  {
    kind: 'preset',
    id: 'scene',
    label: { tr: 'SDF SAHNELERİ', en: 'SDF SCENES' },
    activeId: 'alien-core',
    columns: 2,
    options: [
      { id: 'alien-core', label: { tr: 'UZAYLI ÇEKİRDEK', en: 'ALIEN CORE' } },
      { id: 'torus-gyroid', label: { tr: 'TORUS GYROİD', en: 'TORUS GYROID' } },
      { id: 'mandelbulb', label: { tr: 'MANDELBULB', en: 'MANDELBULB' } },
      { id: 'menger', label: { tr: 'MENGER SÜNGERİ', en: 'MENGER SPONGE' } },
      { id: 'infinite-pillars', label: { tr: 'SONSUZ SÜTUNLAR', en: 'INFINITE PILLARS' } },
    ],
  },
  {
    kind: 'select',
    id: 'palette',
    label: { tr: 'RENK PALETİ', en: 'PALETTE' },
    value: 'neon',
    options: [
      { value: 'neon', label: { tr: 'Neon Siber (Pembe/Camgöbeği)', en: 'Cyber Neon (Pink/Cyan)' } },
      { value: 'solar', label: { tr: 'Solar Plazma (Altın/Kızıl)', en: 'Solar Plasma (Gold/Crimson)' } },
      { value: 'ice', label: { tr: 'Buzul Kristal (Mavi/Beyaz)', en: 'Glacial Crystal (Ice/White)' } },
      { value: 'obsidian', label: { tr: 'Obsidyen & Zümrüt', en: 'Obsidian & Emerald' } },
    ],
  },
  {
    kind: 'slider',
    id: 'morph',
    label: { tr: 'CSG MORF', en: 'CSG MORPH' },
    min: 0,
    max: 1,
    step: 0.02,
    value: 0.5,
    precision: 2,
  },
  {
    kind: 'slider',
    id: 'smoothK',
    label: { tr: 'PÜRÜZSÜZ BİRLEŞİM (k)', en: 'SMOOTH-MIN (k)' },
    min: 0.05,
    max: 1.2,
    step: 0.05,
    value: 0.45,
    precision: 2,
  },
  {
    kind: 'slider',
    id: 'maxSteps',
    label: { tr: 'IŞIN ADIMI', en: 'MARCH STEPS' },
    min: 24,
    max: 112,
    step: 8,
    value: 72,
  },
  {
    kind: 'slider',
    id: 'aoStrength',
    label: { tr: 'ORTAM OKLÜZYONU', en: 'AMBIENT OCCLUSION' },
    min: 0,
    max: 1.5,
    step: 0.05,
    value: 0.85,
    precision: 2,
  },
  {
    kind: 'toggle',
    id: 'shadows',
    label: { tr: 'YUMUŞAK GÖLGELER', en: 'SOFT SHADOWS' },
    value: true,
    onLabel: { tr: 'AÇIK', en: 'ON' },
    offLabel: { tr: 'KAPALI', en: 'OFF' },
  },
  {
    kind: 'toggle',
    id: 'autoOrbit',
    label: { tr: 'OTOMATİK YÖRÜNGE', en: 'AUTO ORBIT' },
    value: true,
    onLabel: { tr: 'AÇIK', en: 'ON' },
    offLabel: { tr: 'MANUEL', en: 'MANUAL' },
  },
];

/* -------------------------------------------------------------------------- */
/* GLSL Shader Sources (WebGL2 & WebGL1)                                      */
/* -------------------------------------------------------------------------- */

const VS_GL2 = `#version 300 es
precision highp float;
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const VS_GL1 = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FS_BODY = `
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uOrbit;
uniform float uDist;
uniform float uScene;
uniform float uPalette;
uniform float uMorph;
uniform float uSmoothK;
uniform float uMaxSteps;
uniform float uAoStrength;
uniform float uShadows;

mat2 rot2(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, -s, s, c);
}

float smin(float a, float b, float k) {
  float kk = max(k, 0.001);
  float h = clamp(0.5 + 0.5 * (b - a) / kk, 0.0, 1.0);
  return mix(b, a, h) - kk * h * (1.0 - h);
}

float sdSphere(vec3 p, float r) {
  return length(p) - r;
}

float sdTorus(vec3 p, vec2 t) {
  vec2 q = vec2(length(p.xz) - t.x, p.y);
  return length(q) - t.y;
}

float sdBox(vec3 p, vec3 b) {
  vec3 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0);
}

float sdOctahedron(vec3 p, float s) {
  vec3 ap = abs(p);
  return (ap.x + ap.y + ap.z - s) * 0.57735027;
}

float sdMandelbulb(vec3 p) {
  vec3 z = p;
  float dr = 1.0;
  float r = 0.0;
  float power = 6.0 + uMorph * 4.0;
  for (int i = 0; i < 6; i++) {
    r = length(z);
    if (r > 2.2) break;
    float theta = acos(clamp(z.z / max(r, 1e-4), -1.0, 1.0));
    float phi = length(z.xy) < 1e-6 ? 0.0 : atan(z.y, z.x);
    float safeR = max(r, 1e-6);
    dr = pow(safeR, power - 1.0) * power * dr + 1.0;
    float zr = pow(safeR, power);
    theta *= power;
    phi *= power;
    z = zr * vec3(sin(theta) * cos(phi), sin(phi) * sin(theta), cos(theta)) + p;
  }
  return 0.5 * log(max(r, 1e-4)) * r / max(dr, 1e-4);
}

float sdMenger(vec3 p) {
  float d = sdBox(p, vec3(1.0));
  float s = 1.0;
  for (int m = 0; m < 4; m++) {
    vec3 a = mod(p * s, 2.0) - 1.0;
    s *= 3.0;
    vec3 r = abs(1.0 - 3.0 * abs(a));
    float da = max(r.x, r.y);
    float db = max(r.y, r.z);
    float dc = max(r.z, r.x);
    float c = (min(da, min(db, dc)) - (0.95 + 0.15 * uMorph)) / s;
    d = max(d, c);
  }
  return d;
}

vec2 mapScene(vec3 p) {
  float t = uTime;
  int sc = int(uScene + 0.5);
  float d = 100.0;
  float matId = 1.0;

  if (sc == 0) {
    // Alien Core: smooth-min CSG morphing sphere + pulsing octahedron + orbiting blobs + gyroid ripples
    vec3 q = p;
    q.xz = rot2(t * 0.45) * q.xz;
    q.xy = rot2(t * 0.27) * q.xy;
    float core = mix(sdSphere(q, 0.85), sdOctahedron(q, 1.32), uMorph);
    float gyr = (sin(q.x * 5.0 + t) * cos(q.y * 5.0) + sin(q.y * 5.0) * cos(q.z * 5.0 + t) + sin(q.z * 5.0) * cos(q.x * 5.0)) * 0.055;
    core += gyr;

    vec3 b1 = vec3(cos(t * 1.1) * 1.15, sin(t * 0.9) * 0.65, sin(t * 1.1) * 1.15);
    vec3 b2 = vec3(cos(-t * 0.8 + 2.1) * 1.1, cos(t * 1.3) * 0.7, sin(-t * 0.8 + 2.1) * 1.1);
    float sat = min(sdSphere(p - b1, 0.34), sdSphere(p - b2, 0.3));
    d = smin(core, sat, uSmoothK);
    float ring = sdTorus(vec3(q.x, q.y * 1.1, q.z), vec2(1.35, 0.08 + 0.04 * uMorph));
    float prev = d;
    d = smin(d, ring, uSmoothK * 0.5);
    matId = ring < prev ? 2.0 : 1.0;
  } else if (sc == 1) {
    // Torus-Gyroid: twisted torus intersected with periodic gyroid surface
    vec3 q = p;
    q.xz = rot2(t * 0.35) * q.xz;
    float twist = (0.4 + uMorph * 1.4) * q.y;
    q.xz = rot2(twist) * q.xz;
    float tor = sdTorus(q, vec2(1.05, 0.42));
    float gScale = 5.5 + uMorph * 3.0;
    float gyr = abs(dot(sin(q * gScale), cos(q.yzx * gScale))) / gScale - 0.05;
    d = max(tor, -gyr);
    float inner = sdSphere(p, 0.42 + 0.1 * sin(t * 2.0));
    float d2 = smin(d, inner, uSmoothK);
    matId = inner < d ? 2.0 : 1.0;
    d = d2;
  } else if (sc == 2) {
    // Mandelbulb
    vec3 q = p;
    q.xz = rot2(t * 0.25) * q.xz;
    q.yz = rot2(sin(t * 0.2) * 0.35) * q.yz;
    d = sdMandelbulb(q);
    matId = 1.0 + clamp(length(q) * 0.7, 0.0, 1.0);
  } else if (sc == 3) {
    // Menger Sponge
    vec3 q = p;
    q.xz = rot2(t * 0.28) * q.xz;
    q.xy = rot2(t * 0.17) * q.xy;
    d = sdMenger(q);
    matId = 1.0 + 0.5 * sin(length(q) * 4.0);
  } else {
    // Infinite Pillars cathedral
    vec3 q = p;
    q.z += t * 0.85;
    vec3 cell = q;
    cell.xz = mod(q.xz + 1.5, 3.0) - 1.5;
    float pillar = sdBox(cell, vec3(0.32 + 0.12 * uMorph, 3.5, 0.32 + 0.12 * uMorph)) - 0.04;
    float ribs = sdTorus(vec3(cell.x, mod(cell.y + 0.45, 0.9) - 0.45, cell.z), vec2(0.42, 0.07));
    float arch = smin(pillar, ribs, uSmoothK * 0.4);
    float flr = p.y + 1.25 + 0.12 * sin(q.x * 1.6 + t) * cos(q.z * 1.6);
    d = smin(arch, flr, uSmoothK * 0.6);
    matId = flr < arch ? 2.0 : 1.0;
  }

  // Ground plane for non-infinite scenes
  if (sc != 4) {
    float floorD = p.y + 1.55;
    if (floorD < d) {
      d = floorD;
      matId = 0.0;
    }
  }
  return vec2(d, matId);
}

vec3 calcNormal(vec3 p) {
  vec2 e = vec2(0.0018, -0.0018);
  return normalize(
    e.xyy * mapScene(p + e.xyy).x +
    e.yyx * mapScene(p + e.yyx).x +
    e.yxy * mapScene(p + e.yxy).x +
    e.xxx * mapScene(p + e.xxx).x
  );
}

float calcSoftShadow(vec3 ro, vec3 rd) {
  if (uShadows < 0.5) return 1.0;
  float res = 1.0;
  float t = 0.05;
  for (int i = 0; i < 24; i++) {
    float h = mapScene(ro + rd * t).x;
    res = min(res, 10.0 * h / max(t, 0.001));
    t += clamp(h, 0.03, 0.35);
    if (res < 0.005 || t > 10.0) break;
  }
  return clamp(res, 0.0, 1.0);
}

float calcAO(vec3 pos, vec3 nor) {
  float occ = 0.0;
  float sca = 1.0;
  for (int i = 0; i < 5; i++) {
    float h = 0.02 + 0.14 * float(i);
    float d = mapScene(pos + h * nor).x;
    occ += (h - d) * sca;
    sca *= 0.72;
  }
  return clamp(1.0 - 2.2 * uAoStrength * occ, 0.0, 1.0);
}

vec3 getPalette(float matId, float fresnel) {
  int pal = int(uPalette + 0.5);
  vec3 cA, cB, cRim;
  if (pal == 0) {
    cA = vec3(1.0, 0.16, 0.52);
    cB = vec3(0.0, 0.94, 1.0);
    cRim = vec3(1.0, 0.9, 0.0);
  } else if (pal == 1) {
    cA = vec3(1.0, 0.42, 0.1);
    cB = vec3(1.0, 0.85, 0.18);
    cRim = vec3(1.0, 0.18, 0.32);
  } else if (pal == 2) {
    cA = vec3(0.18, 0.65, 1.0);
    cB = vec3(0.75, 0.95, 1.0);
    cRim = vec3(0.65, 0.85, 1.0);
  } else {
    cA = vec3(0.08, 0.1, 0.12);
    cB = vec3(0.06, 0.85, 0.55);
    cRim = vec3(0.64, 0.95, 0.25);
  }
  if (matId < 0.5) return vec3(0.07, 0.08, 0.11);
  vec3 base = mix(cA, cB, clamp(matId - 1.0, 0.0, 1.0));
  return mix(base, cRim, fresnel * 0.75);
}

vec3 acesToneMap(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

vec4 shadePixel(vec2 fragCoord) {
  vec2 uv = (fragCoord - 0.5 * uRes) / max(uRes.y, 1.0);

  float yaw = uOrbit.x;
  float pitch = uOrbit.y;
  vec3 ro = vec3(
    sin(yaw) * cos(pitch) * uDist,
    sin(pitch) * uDist + 0.25,
    cos(yaw) * cos(pitch) * uDist
  );
  vec3 ta = vec3(0.0, 0.0, 0.0);
  vec3 ww = normalize(ta - ro);
  vec3 uu = normalize(cross(ww, vec3(0.0, 1.0, 0.0)));
  vec3 vv = cross(uu, ww);
  vec3 rd = normalize(uv.x * uu + uv.y * vv + 1.55 * ww);

  vec3 bg = mix(vec3(0.02, 0.03, 0.06), vec3(0.08, 0.04, 0.12), clamp(uv.y + 0.5, 0.0, 1.0));
  vec3 col = bg;

  float t = 0.0;
  float matId = -1.0;
  int maxI = int(uMaxSteps + 0.5);
  for (int i = 0; i < 112; i++) {
    if (i >= maxI) break;
    vec2 h = mapScene(ro + rd * t);
    if (h.x < 0.0015) {
      matId = h.y;
      break;
    }
    t += h.x;
    if (t > 24.0) break;
  }

  if (matId >= 0.0) {
    vec3 pos = ro + rd * t;
    vec3 nor = calcNormal(pos);
    vec3 lig = normalize(vec3(0.65, 0.85, 0.45));
    vec3 hal = normalize(lig - rd);

    float dif = clamp(dot(nor, lig), 0.0, 1.0);
    float sha = calcSoftShadow(pos + nor * 0.015, lig);
    float ao = calcAO(pos, nor);
    float spe = pow(clamp(dot(nor, hal), 0.0, 1.0), 32.0) * dif * sha;
    float fre = pow(clamp(1.0 + dot(nor, rd), 0.0, 1.0), 3.5);

    vec3 albedo = getPalette(matId, fre);
    if (matId < 0.5) {
      // Subtle floor grid checker
      vec2 g = abs(fract(pos.xz * 1.2 - 0.5) - 0.5);
      float gridLine = smoothstep(0.04, 0.0, min(g.x, g.y));
      albedo += vec3(0.0, 0.45, 0.55) * gridLine * 0.35;
    }

    vec3 lin = vec3(0.0);
    lin += 1.45 * dif * sha * vec3(1.0, 0.96, 0.92);
    lin += 0.32 * ao * vec3(0.35, 0.55, 0.85);
    lin += 0.65 * fre * ao * vec3(0.9, 0.95, 1.0);

    col = albedo * lin + spe * vec3(1.0, 0.95, 0.9) * 0.85;
    float fog = 1.0 - exp(-0.018 * t * t);
    col = mix(col, bg, clamp(fog, 0.0, 1.0));
  }

  col = acesToneMap(col);
  col = pow(col, vec3(1.0 / 2.2));
  return vec4(col, 1.0);
}
`;

const FS_GL2 = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
${FS_BODY}
void main() {
  outColor = shadePixel(gl_FragCoord.xy);
}
`;

const FS_GL1 = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vUv;
${FS_BODY}
void main() {
  gl_FragColor = shadePixel(gl_FragCoord.xy);
}
`;

const CPU_PALETTES: readonly (readonly [number, number, number, number, number, number])[] = [
  [255, 42, 133, 0, 240, 255],
  [255, 110, 28, 255, 220, 48],
  [48, 170, 255, 200, 245, 255],
  [30, 40, 48, 16, 220, 140],
];

/* -------------------------------------------------------------------------- */
/* CPU Fallback SDF Engine (exact same 5 scenes for Canvas2D fallback)        */
/* -------------------------------------------------------------------------- */

function cpuSmin(a: number, b: number, k: number): number {
  const kk = Math.max(k, 0.001);
  const h = Math.max(0, Math.min(1, 0.5 + (0.5 * (b - a)) / kk));
  return b * (1 - h) + a * h - kk * h * (1 - h);
}

function cpuSdBox(px: number, py: number, pz: number, bx: number, by: number, bz: number): number {
  const qx = Math.abs(px) - bx;
  const qy = Math.abs(py) - by;
  const qz = Math.abs(pz) - bz;
  const mx = Math.max(qx, 0);
  const my = Math.max(qy, 0);
  const mz = Math.max(qz, 0);
  return Math.hypot(mx, my, mz) + Math.min(Math.max(qx, Math.max(qy, qz)), 0);
}

function cpuMapScene(
  px: number,
  py: number,
  pz: number,
  t: number,
  sceneIdx: number,
  morph: number,
  smoothK: number,
  out: Float64Array
): number {
  let d = 100;
  let matId = 1;

  if (sceneIdx === 0) {
    const c1 = Math.cos(t * 0.45);
    const s1 = Math.sin(t * 0.45);
    const qx = px * c1 - pz * s1;
    const qz = px * s1 + pz * c1;
    const sph = Math.hypot(qx, py, qz) - 0.85;
    const oct = (Math.abs(qx) + Math.abs(py) + Math.abs(qz) - 1.32) * 0.57735;
    const core = sph * (1 - morph) + oct * morph;
    const bx = Math.cos(t * 1.1) * 1.15;
    const by = Math.sin(t * 0.9) * 0.65;
    const bz = Math.sin(t * 1.1) * 1.15;
    const sat = Math.hypot(px - bx, py - by, pz - bz) - 0.34;
    d = cpuSmin(core, sat, smoothK);
    const tq = Math.hypot(qx, qz) - 1.35;
    const ring = Math.hypot(tq, py) - 0.1;
    matId = ring < d ? 2 : 1;
    d = cpuSmin(d, ring, smoothK * 0.5);
  } else if (sceneIdx === 1) {
    const c1 = Math.cos(t * 0.35);
    const s1 = Math.sin(t * 0.35);
    const qx = px * c1 - pz * s1;
    const qz = px * s1 + pz * c1;
    const tor = Math.hypot(Math.hypot(qx, qz) - 1.05, py) - 0.42;
    const gScale = 5.5 + morph * 3.0;
    const gyr =
      Math.abs(
        Math.sin(qx * gScale) * Math.cos(py * gScale) +
          Math.sin(py * gScale) * Math.cos(qz * gScale) +
          Math.sin(qz * gScale) * Math.cos(qx * gScale)
      ) /
        gScale -
      0.05;
    const carved = Math.max(tor, -gyr);
    const inner = Math.hypot(px, py, pz) - 0.44;
    matId = inner < carved ? 2 : 1;
    d = cpuSmin(carved, inner, smoothK);
  } else if (sceneIdx === 2) {
    // Mandelbulb CPU estimator (4 iterations)
    const c1 = Math.cos(t * 0.25);
    const s1 = Math.sin(t * 0.25);
    const qx = px * c1 - pz * s1;
    const qz = px * s1 + pz * c1;
    let zx = qx;
    let zy = py;
    let zz = qz;
    let dr = 1;
    let r = 0;
    const power = 6 + morph * 4;
    for (let i = 0; i < 4; i++) {
      r = Math.hypot(zx, zy, zz);
      if (r > 2.2) break;
      const theta = Math.acos(Math.max(-1, Math.min(1, zz / Math.max(r, 1e-4)))) * power;
      const phi = Math.atan2(zy, zx) * power;
      dr = Math.pow(Math.max(r, 1e-4), power - 1) * power * dr + 1;
      const zr = Math.pow(r, power);
      zx = zr * Math.sin(theta) * Math.cos(phi) + qx;
      zy = zr * Math.sin(phi) * Math.sin(theta) + py;
      zz = zr * Math.cos(theta) + qz;
    }
    d = (0.5 * Math.log(Math.max(r, 1e-4)) * r) / Math.max(dr, 1e-4);
    matId = 1.4;
  } else if (sceneIdx === 3) {
    const c1 = Math.cos(t * 0.28);
    const s1 = Math.sin(t * 0.28);
    const qx = px * c1 - pz * s1;
    const qz = px * s1 + pz * c1;
    d = cpuSdBox(qx, py, qz, 1, 1, 1);
    let s = 1;
    for (let m = 0; m < 3; m++) {
      const ax = ((((qx * s) % 2) + 2) % 2) - 1;
      const ay = ((((py * s) % 2) + 2) % 2) - 1;
      const az = ((((qz * s) % 2) + 2) % 2) - 1;
      s *= 3;
      const rx = Math.abs(1 - 3 * Math.abs(ax));
      const ry = Math.abs(1 - 3 * Math.abs(ay));
      const rz = Math.abs(1 - 3 * Math.abs(az));
      const c = (Math.min(Math.max(rx, ry), Math.min(Math.max(ry, rz), Math.max(rz, rx))) - 1) / s;
      d = Math.max(d, c);
    }
    matId = 1.2;
  } else {
    const qz = pz + t * 0.85;
    const cx = ((((px + 1.5) % 3) + 3) % 3) - 1.5;
    const cz = ((((qz + 1.5) % 3) + 3) % 3) - 1.5;
    const pillar = cpuSdBox(cx, py, cz, 0.34 + 0.1 * morph, 3.5, 0.34 + 0.1 * morph) - 0.04;
    const flr = py + 1.25;
    matId = flr < pillar ? 2 : 1;
    d = cpuSmin(pillar, flr, smoothK * 0.6);
  }

  if (sceneIdx !== 4) {
    const flr = py + 1.55;
    if (flr < d) {
      d = flr;
      matId = 0;
    }
  }
  out[0] = d;
  out[1] = matId;
  return d;
}

interface GlState {
  gl: WebGL2RenderingContext | WebGLRenderingContext;
  version: 1 | 2;
  program: WebGLProgram;
  vs: WebGLShader;
  fs: WebGLShader;
  vbo: WebGLBuffer;
  vao: WebGLVertexArrayObject | null;
  posLoc: number;
  uRes: WebGLUniformLocation | null;
  uTime: WebGLUniformLocation | null;
  uOrbit: WebGLUniformLocation | null;
  uDist: WebGLUniformLocation | null;
  uScene: WebGLUniformLocation | null;
  uPalette: WebGLUniformLocation | null;
  uMorph: WebGLUniformLocation | null;
  uSmoothK: WebGLUniformLocation | null;
  uMaxSteps: WebGLUniformLocation | null;
  uAoStrength: WebGLUniformLocation | null;
  uShadows: WebGLUniformLocation | null;
}

function compileShader(
  gl: WebGL2RenderingContext | WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader) || 'unknown compile error';
    warnOnce('sdf-raymarcher:shader-compile', `GLSL compile failed: ${log}`);
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function initWebGlPipeline(host: SandboxHostApi): GlState | null {
  const gl = host.gl;
  const version = host.glVersion;
  if (!gl || (version !== 1 && version !== 2) || gl.isContextLost()) return null;

  const vsSrc = version === 2 ? VS_GL2 : VS_GL1;
  const fsSrc = version === 2 ? FS_GL2 : FS_GL1;

  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  if (!vs) return null;

  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  if (!fs) {
    gl.deleteShader(vs);
    return null;
  }

  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return null;
  }

  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(program) || 'unknown link error';
    warnOnce('sdf-raymarcher:program-link', `GLSL link failed: ${log}`);
    gl.deleteProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return null;
  }

  const vbo = gl.createBuffer();
  if (!vbo) {
    gl.deleteProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return null;
  }

  // Oversized fullscreen triangle (3 vertices, zero diagonal seam)
  const verts = new Float32Array([-1, -1, 3, -1, -1, 3]);
  let vao: WebGLVertexArrayObject | null = null;

  if (version === 2) {
    const gl2 = gl as WebGL2RenderingContext;
    vao = gl2.createVertexArray();
    gl2.bindVertexArray(vao);
  }

  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
  const posLoc = gl.getAttribLocation(program, 'aPos');
  if (posLoc >= 0) {
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
  }

  if (version === 2) {
    (gl as WebGL2RenderingContext).bindVertexArray(null);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, null);

  return {
    gl,
    version,
    program,
    vs,
    fs,
    vbo,
    vao,
    posLoc,
    uRes: gl.getUniformLocation(program, 'uRes'),
    uTime: gl.getUniformLocation(program, 'uTime'),
    uOrbit: gl.getUniformLocation(program, 'uOrbit'),
    uDist: gl.getUniformLocation(program, 'uDist'),
    uScene: gl.getUniformLocation(program, 'uScene'),
    uPalette: gl.getUniformLocation(program, 'uPalette'),
    uMorph: gl.getUniformLocation(program, 'uMorph'),
    uSmoothK: gl.getUniformLocation(program, 'uSmoothK'),
    uMaxSteps: gl.getUniformLocation(program, 'uMaxSteps'),
    uAoStrength: gl.getUniformLocation(program, 'uAoStrength'),
    uShadows: gl.getUniformLocation(program, 'uShadows'),
  };
}

function createSdfRaymarcherInstance(host: SandboxHostApi): SandboxPluginInstance {
  let scene: SceneId = 'alien-core';
  let palette: PaletteId = 'neon';
  let morph = 0.5;
  let smoothK = 0.45;
  let maxSteps = 72;
  let aoStrength = 0.85;
  let shadows = true;
  let autoOrbit = true;

  let yaw = 0.55;
  let pitch = 0.28;
  let dist = 3.8;
  let dragging = false;
  let simTime = 0;

  let viewW = 0;
  let viewH = 0;
  let pixelW = 0;
  let pixelH = 0;

  let glState: GlState | null = initWebGlPipeline(host);
  let contextLost = false;
  let fallbackCtx: CanvasRenderingContext2D | null = null;
  let cpuAux: AuxCanvasHandle | null = null;
  let cpuImg: ImageData | null = null;
  const cpuHit = new Float64Array(2);
  const ac = new AbortController();
  const CPU_W = 144;
  const CPU_H = 90;

  function activateFallback2d(): void {
    if (!fallbackCtx) {
      fallbackCtx = host.requestFallback2d();
    }
    if (fallbackCtx && !cpuAux) {
      cpuAux = host.createAuxCanvas(CPU_W, CPU_H);
      cpuImg = null;
    }
  }

  if (!glState) {
    activateFallback2d();
  }

  if (host.canvas && typeof host.canvas.addEventListener === 'function' && host.gl) {
    host.canvas.addEventListener(
      'webglcontextlost',
      (e: Event) => {
        e.preventDefault();
        contextLost = true;
        glState = null;
        syncTelemetry();
      },
      { signal: ac.signal }
    );

    host.canvas.addEventListener(
      'webglcontextrestored',
      () => {
        contextLost = false;
        glState = initWebGlPipeline(host);
        if (glState) {
          if (pixelW > 0 && pixelH > 0) {
            glState.gl.viewport(0, 0, pixelW, pixelH);
          }
        } else {
          warnOnce('sdf-raymarcher:context-restore-failed', 'WebGL context restore failed; switching to 2D CPU fallback');
          activateFallback2d();
        }
        syncTelemetry();
      },
      { signal: ac.signal }
    );
  }

  function syncTelemetry(): void {
    const shortMap: Record<SceneId, string> = {
      'alien-core': 'CORE',
      'torus-gyroid': 'GYROID',
      mandelbulb: 'BULB',
      menger: 'MENGER',
      'infinite-pillars': 'PILLARS',
    };
    host.setReadout('sceneTag', shortMap[scene], 'cyan');
    host.setReadout('stepsTag', String(Math.round(maxSteps)), 'yellow');
    if (contextLost) {
      host.setReadout('backend', 'GL-LOST', 'yellow');
      host.setStatus(host.locale === 'tr' ? 'WEBGL BAĞLAMI KAYBOLDU' : 'WEBGL CONTEXT LOST', 'yellow');
      return;
    }
    const backendLabel = glState ? (glState.version === 2 ? 'GL2' : 'GL1') : '2D-CPU';
    host.setReadout('backend', backendLabel, glState ? 'pink' : 'yellow');
    host.setStatus(
      glState
        ? host.locale === 'tr'
          ? `WEBGL${glState.version} AKTİF`
          : `WEBGL${glState.version} ACTIVE`
        : host.locale === 'tr'
          ? '2D CPU YEDEK'
          : '2D CPU FALLBACK',
      glState ? 'lime' : 'yellow'
    );
  }

  function renderFallback2d(ctx: CanvasRenderingContext2D): void {
    if (viewW <= 0 || viewH <= 0) return;
    const scIdx = SCENE_INDEX[scene];
    const palIdx = PALETTE_INDEX[palette];
    const stepCap = Math.min(36, Math.max(14, Math.round(maxSteps * 0.45)));

    const rox = Math.sin(yaw) * Math.cos(pitch) * dist;
    const roy = Math.sin(pitch) * dist + 0.25;
    const roz = Math.cos(yaw) * Math.cos(pitch) * dist;

    // Camera basis vectors
    const wLen = Math.hypot(-rox, -roy, -roz) || 1;
    const wwx = -rox / wLen;
    const wwy = -roy / wLen;
    const wwz = -roz / wLen;

    const uuxRaw = -wwz;
    const uuzRaw = wwx;
    const uLen = Math.hypot(uuxRaw, uuzRaw) || 1;
    const uux = uuxRaw / uLen;
    const uuz = uuzRaw / uLen;

    const vvx = -wwy * uuz;
    const vvy = uuz * wwx - uux * wwz;
    const vvz = uux * wwy;

    const paletteRgb = CPU_PALETTES[palIdx] ?? CPU_PALETTES[0];

    if (!cpuImg && cpuAux && typeof cpuAux.ctx.createImageData === 'function') {
      cpuImg = cpuAux.ctx.createImageData(CPU_W, CPU_H);
    }
    const img = cpuImg;
    const data = img ? img.data : null;

    const cw = viewW / CPU_W;
    const ch = viewH / CPU_H;
    const aspect = viewW / Math.max(1, viewH);

    for (let y = 0; y < CPU_H; y++) {
      const ny = 0.5 - (y + 0.5) / CPU_H;
      for (let x = 0; x < CPU_W; x++) {
        const nx = ((x + 0.5) / CPU_W - 0.5) * aspect;
        let rdx = nx * uux + ny * vvx + 1.55 * wwx;
        let rdy = ny * vvy + 1.55 * wwy;
        let rdz = nx * uuz + ny * vvz + 1.55 * wwz;
        const rdl = Math.hypot(rdx, rdy, rdz) || 1;
        rdx /= rdl;
        rdy /= rdl;
        rdz /= rdl;

        let t = 0;
        let mat = -1;
        for (let i = 0; i < stepCap; i++) {
          const d = cpuMapScene(rox + rdx * t, roy + rdy * t, roz + rdz * t, simTime, scIdx, morph, smoothK, cpuHit);
          if (d < 0.012) {
            mat = cpuHit[1];
            break;
          }
          t += d;
          if (t > 14) break;
        }

        let r = 8;
        let g = 10;
        let b = 20;

        if (mat >= 0) {
          const hx = rox + rdx * t;
          const hy = roy + rdy * t;
          const hz = roz + rdz * t;
          const eps = 0.01;
          const dx =
            cpuMapScene(hx + eps, hy, hz, simTime, scIdx, morph, smoothK, cpuHit) -
            cpuMapScene(hx - eps, hy, hz, simTime, scIdx, morph, smoothK, cpuHit);
          const dy =
            cpuMapScene(hx, hy + eps, hz, simTime, scIdx, morph, smoothK, cpuHit) -
            cpuMapScene(hx, hy - eps, hz, simTime, scIdx, morph, smoothK, cpuHit);
          const dz =
            cpuMapScene(hx, hy, hz + eps, simTime, scIdx, morph, smoothK, cpuHit) -
            cpuMapScene(hx, hy, hz - eps, simTime, scIdx, morph, smoothK, cpuHit);
          const nl = Math.hypot(dx, dy, dz) || 1;
          const nnx = dx / nl;
          const nny = dy / nl;
          const nnz = dz / nl;

          const diff = Math.max(0.08, nnx * 0.57 + nny * 0.72 + nnz * 0.38);
          const fre = Math.pow(Math.max(0, 1 + (nnx * rdx + nny * rdy + nnz * rdz)), 3);
          const ao = Math.max(0.25, 1 - 0.35 * aoStrength * (1 - diff));
          const fog = Math.exp(-0.025 * t * t);

          const mixT = mat < 0.5 ? 0 : Math.min(1, Math.max(0, mat - 1));
          const br = mat < 0.5 ? 28 : paletteRgb[0] * (1 - mixT) + paletteRgb[3] * mixT;
          const bg = mat < 0.5 ? 34 : paletteRgb[1] * (1 - mixT) + paletteRgb[4] * mixT;
          const bb = mat < 0.5 ? 46 : paletteRgb[2] * (1 - mixT) + paletteRgb[5] * mixT;

          r = Math.min(255, Math.max(0, ((br * diff * ao + fre * 140) * fog + 8 * (1 - fog)) | 0));
          g = Math.min(255, Math.max(0, ((bg * diff * ao + fre * 160) * fog + 10 * (1 - fog)) | 0));
          b = Math.min(255, Math.max(0, ((bb * diff * ao + fre * 190) * fog + 20 * (1 - fog)) | 0));
        }

        if (data) {
          const p = (y * CPU_W + x) * 4;
          data[p] = r;
          data[p + 1] = g;
          data[p + 2] = b;
          data[p + 3] = 255;
        } else {
          ctx.fillStyle = `rgb(${r},${g},${b})`;
          ctx.fillRect(x * cw, y * ch, cw + 0.6, ch + 0.6);
        }
      }
    }

    if (img && cpuAux) {
      cpuAux.ctx.putImageData(img, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(cpuAux.canvas, 0, 0, viewW, viewH);
    }
  }

  syncTelemetry();

  return {
    resize(size: CanvasSize) {
      viewW = size.width;
      viewH = size.height;
      pixelW = size.pixelWidth;
      pixelH = size.pixelHeight;
      if (glState && !contextLost && !glState.gl.isContextLost() && pixelW > 0 && pixelH > 0) {
        glState.gl.viewport(0, 0, pixelW, pixelH);
      }
    },

    update(dt: number) {
      const safeDt = clampFinite(dt, 0, 0.1, 1 / 60);
      simTime += safeDt;
      if (autoOrbit && !dragging) {
        yaw += safeDt * 0.32;
      }
    },

    render() {
      if (contextLost) return;
      if (glState) {
        if (pixelW <= 0 || pixelH <= 0) return;
        const g = glState.gl;
        if (g.isContextLost()) return;
        g.viewport(0, 0, pixelW, pixelH);
        g.useProgram(glState.program);
        g.uniform2f(glState.uRes, pixelW, pixelH);
        g.uniform1f(glState.uTime, simTime);
        g.uniform2f(glState.uOrbit, yaw, pitch);
        g.uniform1f(glState.uDist, dist);
        g.uniform1f(glState.uScene, SCENE_INDEX[scene]);
        g.uniform1f(glState.uPalette, PALETTE_INDEX[palette]);
        g.uniform1f(glState.uMorph, morph);
        g.uniform1f(glState.uSmoothK, smoothK);
        g.uniform1f(glState.uMaxSteps, maxSteps);
        g.uniform1f(glState.uAoStrength, aoStrength);
        g.uniform1f(glState.uShadows, shadows ? 1 : 0);

        if (glState.version === 2 && glState.vao) {
          (g as WebGL2RenderingContext).bindVertexArray(glState.vao);
          g.drawArrays(g.TRIANGLES, 0, 3);
          (g as WebGL2RenderingContext).bindVertexArray(null);
        } else {
          g.bindBuffer(g.ARRAY_BUFFER, glState.vbo);
          if (glState.posLoc >= 0) {
            g.enableVertexAttribArray(glState.posLoc);
            g.vertexAttribPointer(glState.posLoc, 2, g.FLOAT, false, 0, 0);
          }
          g.drawArrays(g.TRIANGLES, 0, 3);
          g.bindBuffer(g.ARRAY_BUFFER, null);
        }
        return;
      }

      if (fallbackCtx) {
        renderFallback2d(fallbackCtx);
      }
    },

    onControl(id: string, value: ControlValue) {
      if (id === 'palette' && typeof value === 'string' && VALID_PALETTES.has(value)) {
        palette = value as PaletteId;
      } else if (id === 'morph') {
        morph = clampFinite(value, 0, 1, morph);
      } else if (id === 'smoothK') {
        smoothK = clampFinite(value, 0.05, 1.2, smoothK);
      } else if (id === 'maxSteps') {
        maxSteps = clampFinite(value, 24, 112, maxSteps);
        syncTelemetry();
      } else if (id === 'aoStrength') {
        aoStrength = clampFinite(value, 0, 1.5, aoStrength);
      } else if (id === 'shadows') {
        shadows = Boolean(value);
      } else if (id === 'autoOrbit') {
        autoOrbit = Boolean(value);
      }
    },

    onPreset(controlId: string, presetId: string) {
      if (controlId === 'scene' && VALID_SCENES.has(presetId)) {
        scene = presetId as SceneId;
        host.setActivePreset('scene', scene);
        syncTelemetry();
      }
    },

    onReset() {
      scene = 'alien-core';
      palette = 'neon';
      morph = 0.5;
      smoothK = 0.45;
      maxSteps = 72;
      aoStrength = 0.85;
      shadows = true;
      autoOrbit = true;
      yaw = 0.55;
      pitch = 0.28;
      dist = 3.8;
      simTime = 0;
      host.setActivePreset('scene', scene);
      host.setParam('palette', palette);
      host.setParam('morph', morph);
      host.setParam('smoothK', smoothK);
      host.setParam('maxSteps', maxSteps);
      host.setParam('aoStrength', aoStrength);
      host.setParam('shadows', shadows);
      host.setParam('autoOrbit', autoOrbit);
      syncTelemetry();
    },

    onPointerDown() {
      dragging = true;
    },

    onPointerMove(pointer: PointerInput) {
      if (!dragging || !pointer.down) return;
      yaw -= clampFinite(pointer.dx, -200, 200, 0) * 0.009;
      pitch = clampFinite(pitch + clampFinite(pointer.dy, -200, 200, 0) * 0.007, -1.15, 1.15, pitch);
    },

    onPointerUp() {
      dragging = false;
    },

    onPointerLeave() {
      dragging = false;
    },

    onWheel(wheel: WheelInput) {
      const dy = clampFinite(wheel.deltaY, -300, 300, 0);
      dist = clampFinite(dist * Math.exp(dy * 0.0012), 1.8, 9.0, dist);
    },

    dispose() {
      ac.abort();
      if (glState) {
        const g = glState.gl;
        if (!g.isContextLost()) {
          try {
            g.useProgram(null);
            g.bindBuffer(g.ARRAY_BUFFER, null);
            if (glState.version === 2 && glState.vao) {
              (g as WebGL2RenderingContext).bindVertexArray(null);
              (g as WebGL2RenderingContext).deleteVertexArray(glState.vao);
            }
            g.deleteBuffer(glState.vbo);
            g.deleteProgram(glState.program);
            g.deleteShader(glState.vs);
            g.deleteShader(glState.fs);
          } catch (err) {
            warnOnce('sdf-raymarcher:gl-dispose', 'Error disposing WebGL resources', err);
          }
        }
        glState = null;
      }
      contextLost = false;
      fallbackCtx = null;
      cpuAux = null;
      cpuImg = null;
    },
  };
}

const sdfRaymarcherPlugin: SandboxPlugin = {
  slug: 'sdf-raymarcher',
  backend: 'webgl2',
  hudTitle: { tr: 'GPU SDF RAYMARCHER', en: 'GPU SDF RAYMARCHER' },
  tip: {
    tr: 'Sürükle: kamera yörüngesi · Tekerlek: yakınlaştır · 5 CSG & fraktal sahne',
    en: 'Drag: orbit camera · Wheel: zoom · 5 smooth-min CSG & fractal scenes',
  },
  accentColor: '#ff2a85',
  controls: SDF_CONTROLS,
  webglOptions: { antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' },
  maxDpr: 2,
  showTransport: true,
  showAudioToggle: false,
  cursor: 'grab',
  create: createSdfRaymarcherInstance,
};

export default sdfRaymarcherPlugin;
