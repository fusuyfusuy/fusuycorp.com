/**
 * Greenroom Chaos Lab — 3D Strange Attractors & Butterfly-Effect Studio.
 * Ground-up RK4 deterministic chaos engine + 3D perspective camera + spatial WebAudio drone:
 * - 6 chaotic ODE manifolds: Lorenz (1963), Rössler (1976), Aizawa, Thomas, Dadras, Halvorsen
 * - 4th-order Runge-Kutta (RK4) sub-stepped integrator with zero per-frame heap allocations
 * - Twin butterfly-effect orbits initialized ε apart + Benettin tangent vector for live λ_max
 * - Preallocated Float32Array ring buffers for velocity-colored glowing 3D ribbon trails
 * - Smooth 3D perspective camera (pointer orbit + wheel zoom + auto-rotate) + 3D axes triad
 * - Subtle spatial stereo WebAudio drone mapped to orbital coordinates & velocity (Nyquist-safe)
 */

import { clampFinite, warnOnce } from '../engine/diagnostics.ts';
import type {
  CanvasSize,
  ControlSpec,
  PointerInput,
  SandboxHostApi,
  SandboxPlugin,
  WheelInput,
} from '../engine/types.ts';

type AttractorId = 'lorenz' | 'rossler' | 'aizawa' | 'thomas' | 'dadras' | 'halvorsen';
type ColorMode = 'velocity' | 'twin' | 'depth';

interface AttractorDef {
  readonly id: AttractorId;
  readonly dt: number;
  readonly stepsPerFrame: number;
  readonly init: readonly [number, number, number];
  readonly center: readonly [number, number, number];
  readonly scale: number;
  readonly speedNorm: number;
  readonly bound: number;
  readonly deriv: (x: number, y: number, z: number, out: Float64Array, off: number) => void;
}

const ATTRACTORS: Record<AttractorId, AttractorDef> = {
  lorenz: {
    id: 'lorenz',
    dt: 0.0055,
    stepsPerFrame: 6,
    init: [0.1, 0.0, 0.0],
    center: [0, 0, 24],
    scale: 0.042,
    speedNorm: 75,
    bound: 250,
    deriv(x, y, z, out, o) {
      out[o] = 10 * (y - x);
      out[o + 1] = x * (28 - z) - y;
      out[o + 2] = x * y - (8 / 3) * z;
    },
  },
  rossler: {
    id: 'rossler',
    dt: 0.018,
    stepsPerFrame: 6,
    init: [0.1, 0.0, 0.0],
    center: [0, 0, 6],
    scale: 0.068,
    speedNorm: 24,
    bound: 200,
    deriv(x, y, z, out, o) {
      out[o] = -y - z;
      out[o + 1] = x + 0.2 * y;
      out[o + 2] = 0.2 + z * (x - 5.7);
    },
  },
  aizawa: {
    id: 'aizawa',
    dt: 0.011,
    stepsPerFrame: 6,
    init: [0.1, 0.0, 0.0],
    center: [0, 0, 0.6],
    scale: 0.62,
    speedNorm: 4.5,
    bound: 40,
    deriv(x, y, z, out, o) {
      const a = 0.95;
      const b = 0.7;
      const c = 0.6;
      const d = 3.5;
      const e = 0.25;
      const f = 0.1;
      out[o] = (z - b) * x - d * y;
      out[o + 1] = d * x + (z - b) * y;
      out[o + 2] = c + a * z - (z * z * z) / 3 - (x * x + y * y) * (1 + e * z) + f * z * x * x * x;
    },
  },
  thomas: {
    id: 'thomas',
    dt: 0.055,
    stepsPerFrame: 6,
    init: [1.1, 1.1, -0.01],
    center: [0, 0, 0],
    scale: 0.27,
    speedNorm: 1.8,
    bound: 60,
    deriv(x, y, z, out, o) {
      const b = 0.19;
      out[o] = Math.sin(y) - b * x;
      out[o + 1] = Math.sin(z) - b * y;
      out[o + 2] = Math.sin(x) - b * z;
    },
  },
  dadras: {
    id: 'dadras',
    dt: 0.0055,
    stepsPerFrame: 6,
    init: [1.1, 2.1, -2.0],
    center: [0, 0, 0],
    scale: 0.095,
    speedNorm: 36,
    bound: 150,
    deriv(x, y, z, out, o) {
      out[o] = y - 3 * x + 2.7 * y * z;
      out[o + 1] = 1.7 * y - x * z + z;
      out[o + 2] = 2 * x * y - 9 * z;
    },
  },
  halvorsen: {
    id: 'halvorsen',
    dt: 0.0045,
    stepsPerFrame: 6,
    init: [-1.48, -1.51, 2.04],
    center: [-2, -2, -2],
    scale: 0.095,
    speedNorm: 42,
    bound: 150,
    deriv(x, y, z, out, o) {
      const a = 1.4;
      out[o] = -a * x - 4 * y - 4 * z - y * y;
      out[o + 1] = -a * y - 4 * z - 4 * x - z * z;
      out[o + 2] = -a * z - 4 * x - 4 * y - x * x;
    },
  },
};

const VALID_ATTRACTORS = new Set<AttractorId>([
  'lorenz',
  'rossler',
  'aizawa',
  'thomas',
  'dadras',
  'halvorsen',
]);
const VALID_COLOR_MODES = new Set<ColorMode>(['velocity', 'twin', 'depth']);

const MAX_TRAIL = 2200;

interface SpatialDroneRig {
  oscA: OscillatorNode;
  oscB: OscillatorNode;
  filter: BiquadFilterNode;
  panner: StereoPannerNode | null;
  outGain: GainNode;
}

const ATTRACTOR_CONTROLS: readonly ControlSpec[] = [
  {
    kind: 'readout',
    id: 'telemetry',
    columns: 3,
    items: [
      { id: 'div', label: { tr: 'AYRIŞMA |Δr|', en: 'DIVERGE |Δr|' }, value: '1.0e-4', tone: 'pink' },
      { id: 'lyap', label: { tr: 'LYAPUNOV λ', en: 'LYAPUNOV λ' }, value: '+0.00', tone: 'yellow' },
      { id: 'speed', label: { tr: 'FAZ HIZI', en: 'FLOW SPEED' }, value: '0.0', tone: 'cyan' },
    ],
  },
  {
    kind: 'preset',
    id: 'preset',
    label: { tr: '3D KAOS MANİFOLDLARI', en: '3D CHAOS MANIFOLDS' },
    activeId: 'lorenz',
    columns: 3,
    options: [
      { id: 'lorenz', label: { tr: 'LORENZ', en: 'LORENZ' }, accent: '#ff2a85' },
      { id: 'rossler', label: { tr: 'RÖSSLER', en: 'RÖSSLER' } },
      { id: 'aizawa', label: { tr: 'AIZAWA', en: 'AIZAWA' } },
      { id: 'thomas', label: { tr: 'THOMAS', en: 'THOMAS' } },
      { id: 'dadras', label: { tr: 'DADRAS', en: 'DADRAS' } },
      { id: 'halvorsen', label: { tr: 'HALVORSEN', en: 'HALVORSEN' } },
    ],
  },
  {
    kind: 'select',
    id: 'colorMode',
    label: { tr: 'ŞERİT RENKLENDİRME', en: 'RIBBON SHADING' },
    value: 'velocity',
    options: [
      { value: 'velocity', label: { tr: 'Faz Hızı Spektrumu', en: 'Velocity Spectrum' } },
      { value: 'twin', label: { tr: 'İkiz Yörünge (Siyan/Pembe)', en: 'Twin Orbits (Cyan/Pink)' } },
      { value: 'depth', label: { tr: '3D Derinlik (Z-Buffer)', en: '3D Depth Shading' } },
    ],
  },
  {
    kind: 'slider',
    id: 'trailLen',
    label: { tr: 'ŞERİT UZUNLUĞU', en: 'RIBBON LENGTH' },
    min: 300,
    max: 2200,
    step: 100,
    value: 1400,
  },
  {
    kind: 'slider',
    id: 'simSpeed',
    label: { tr: 'ENTEGRASYON HIZI', en: 'FLOW SPEED' },
    min: 0.25,
    max: 2.5,
    step: 0.05,
    value: 1.0,
    precision: 2,
  },
  {
    kind: 'slider',
    id: 'perturbation',
    label: { tr: 'BAŞLANGIÇ Δε (10⁻ⁿ)', en: 'TWIN OFFSET 10⁻ⁿ' },
    min: 1,
    max: 6,
    step: 0.5,
    value: 4,
    precision: 1,
  },
  {
    kind: 'toggle',
    id: 'showTwin',
    label: { tr: 'KELEBEK İKİZ YÖRÜNGESİ', en: 'BUTTERFLY TWIN ORBIT' },
    value: true,
  },
  {
    kind: 'toggle',
    id: 'autoRotate',
    label: { tr: 'OTO-KAMERA YÖRÜNGESİ', en: 'AUTO-ORBIT CAMERA' },
    value: true,
  },
  {
    kind: 'toggle',
    id: 'showAxes',
    label: { tr: '3D EKSEN KAFESİ', en: '3D AXES TRIAD' },
    value: true,
  },
  {
    kind: 'button',
    id: 'relaunchTwin',
    label: { tr: '🦋 İKİZLERİ YENİDEN BAŞLAT', en: '🦋 RELAUNCH TWIN ORBITS' },
    variant: 'accent',
  },
];

const strangeAttractorsPlugin: SandboxPlugin = {
  slug: 'strange-attractors-3d',
  backend: 'canvas2d',
  hudTitle: { tr: '3D GARİP ÇEKİCİLER HUD', en: '3D STRANGE ATTRACTORS' },
  tip: {
    tr: '💡 İPUCU: Tuvalde sürükleyerek 3D kamerayı döndürün, tekerlekle yakınlaşın; ses için tıklayın.',
    en: '💡 TIP: Drag to orbit the 3D manifold, scroll to zoom; click canvas or sound icon for spatial drone.',
  },
  accentColor: '#ff2a85',
  controls: ATTRACTOR_CONTROLS,
  cursor: 'grab',
  maxDpr: 2,
  maxDt: 0.05,
  showTransport: true,
  showAudioToggle: true,

  create(host: SandboxHostApi) {
    let stageW = Math.max(0, host.getSize().width);
    let stageH = Math.max(0, host.getSize().height);

    let attractorId: AttractorId = 'lorenz';
    let colorMode: ColorMode = 'velocity';
    let trailLen = 1400;
    let simSpeed = 1.0;
    let perturbExp = 4.0;
    let showTwin = true;
    let autoRotate = true;
    let showAxes = true;

    // 3D orbital camera
    let yaw = 0.65;
    let pitch = 0.34;
    let camDist = 3.2;
    let dragging = false;
    let lastDragX = 0;
    let lastDragY = 0;

    // Preallocated RK4 scratch buffer (k1, k2, k3, k4 each 3 doubles = 12)
    const rk = new Float64Array(12);

    // State vectors: Orbit A, Twin Orbit B, Benettin shadow S
    const stA = new Float64Array(3);
    const stB = new Float64Array(3);
    const stS = new Float64Array(3);

    // Ring buffers for Orbit A & B (zero per-frame heap alloc)
    const axBuf = new Float32Array(MAX_TRAIL);
    const ayBuf = new Float32Array(MAX_TRAIL);
    const azBuf = new Float32Array(MAX_TRAIL);
    const asBuf = new Float32Array(MAX_TRAIL);

    const bxBuf = new Float32Array(MAX_TRAIL);
    const byBuf = new Float32Array(MAX_TRAIL);
    const bzBuf = new Float32Array(MAX_TRAIL);
    const bsBuf = new Float32Array(MAX_TRAIL);

    // Projected screen coordinates scratch (avoids allocating objects during render)
    const projAX = new Float32Array(MAX_TRAIL);
    const projAY = new Float32Array(MAX_TRAIL);
    const projAZ = new Float32Array(MAX_TRAIL);
    const projBX = new Float32Array(MAX_TRAIL);
    const projBY = new Float32Array(MAX_TRAIL);

    let ringHead = 0;
    let ringCount = 0;

    let currentSpeed = 0;
    let twinDivergence = 1e-4;
    let lyapLogSum = 0;
    let lyapTimeSum = 0;
    let lyapEstimate = 0;
    let lastReadoutTime = -1;
    let lastCamPan = 0;
    let lastZNorm = 0.5;

    let rig: SpatialDroneRig | null = null;
    let audioStarting = false;

    function rk4Step(state: Float64Array, def: AttractorDef, h: number): number {
      const x = state[0];
      const y = state[1];
      const z = state[2];

      def.deriv(x, y, z, rk, 0);
      const k1x = rk[0];
      const k1y = rk[1];
      const k1z = rk[2];

      def.deriv(x + 0.5 * h * k1x, y + 0.5 * h * k1y, z + 0.5 * h * k1z, rk, 3);
      const k2x = rk[3];
      const k2y = rk[4];
      const k2z = rk[5];

      def.deriv(x + 0.5 * h * k2x, y + 0.5 * h * k2y, z + 0.5 * h * k2z, rk, 6);
      const k3x = rk[6];
      const k3y = rk[7];
      const k3z = rk[8];

      def.deriv(x + h * k3x, y + h * k3y, z + h * k3z, rk, 9);
      const k4x = rk[9];
      const k4y = rk[10];
      const k4z = rk[11];

      const nx = x + (h / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
      const ny = y + (h / 6) * (k1y + 2 * k2y + 2 * k3y + k4y);
      const nz = z + (h / 6) * (k1z + 2 * k2z + 2 * k3z + k4z);

      if (
        !Number.isFinite(nx) ||
        !Number.isFinite(ny) ||
        !Number.isFinite(nz) ||
        Math.abs(nx) > def.bound ||
        Math.abs(ny) > def.bound ||
        Math.abs(nz) > def.bound
      ) {
        state[0] = def.init[0];
        state[1] = def.init[1];
        state[2] = def.init[2];
        return -1;
      }

      state[0] = nx;
      state[1] = ny;
      state[2] = nz;
      return Math.hypot(k1x, k1y, k1z);
    }

    function resetOrbits(): void {
      const def = ATTRACTORS[attractorId];
      const eps = Math.pow(10, -perturbExp);

      stA[0] = def.init[0];
      stA[1] = def.init[1];
      stA[2] = def.init[2];

      // Burn-in 250 steps so the twin separation starts ON the strange attractor manifold
      for (let i = 0; i < 250; i++) {
        rk4Step(stA, def, def.dt);
      }

      stB[0] = stA[0] + eps;
      stB[1] = stA[1] + eps * 0.5;
      stB[2] = stA[2];

      const tanEps = 1e-6;
      stS[0] = stA[0] + tanEps;
      stS[1] = stA[1];
      stS[2] = stA[2];

      ringHead = 0;
      ringCount = 0;
      lyapLogSum = 0;
      lyapTimeSum = 0;
      lyapEstimate = 0;
      twinDivergence = eps;

      // Pre-populate a short initial ribbon so frame 1 is immediately rich
      for (let i = 0; i < 240; i++) {
        advanceOneStep(def, def.dt);
      }
    }

    function advanceOneStep(def: AttractorDef, h: number): void {
      const rawSpdA = rk4Step(stA, def, h);
      const rawSpdB = rk4Step(stB, def, h);
      const rawSpdS = rk4Step(stS, def, h);
      const spdA = rawSpdA < 0 ? 0 : rawSpdA;
      const spdB = rawSpdB < 0 ? 0 : rawSpdB;

      // Benettin tangent renormalization for accurate maximal Lyapunov exponent
      const tanEps = 1e-6;
      if (rawSpdA < 0 || rawSpdS < 0) {
        stS[0] = stA[0] + tanEps;
        stS[1] = stA[1];
        stS[2] = stA[2];
      } else {
        const dxS = stS[0] - stA[0];
        const dyS = stS[1] - stA[1];
        const dzS = stS[2] - stA[2];
        const dS = Math.hypot(dxS, dyS, dzS);
        if (dS > 1e-12 && Number.isFinite(dS)) {
          lyapLogSum += Math.log(dS / tanEps);
          lyapTimeSum += h;
          const scale = tanEps / dS;
          stS[0] = stA[0] + dxS * scale;
          stS[1] = stA[1] + dyS * scale;
          stS[2] = stA[2] + dzS * scale;
          if (lyapTimeSum > 0.1) {
            lyapEstimate = lyapLogSum / lyapTimeSum;
          }
        }
      }

      currentSpeed = spdA;
      twinDivergence = Math.hypot(stB[0] - stA[0], stB[1] - stA[1], stB[2] - stA[2]);

      const idx = ringHead;
      axBuf[idx] = stA[0];
      ayBuf[idx] = stA[1];
      azBuf[idx] = stA[2];
      asBuf[idx] = Math.min(1, spdA / def.speedNorm);

      bxBuf[idx] = stB[0];
      byBuf[idx] = stB[1];
      bzBuf[idx] = stB[2];
      bsBuf[idx] = Math.min(1, spdB / def.speedNorm);

      ringHead = (ringHead + 1) % MAX_TRAIL;
      if (ringCount < MAX_TRAIL) ringCount++;
    }

    async function ensureAudioRig(): Promise<void> {
      if (rig || audioStarting || host.audio.isDisposed || host.audio.isMuted) return;
      audioStarting = true;
      try {
        const ctx = await host.audio.unlock();
        if (!ctx || !host.audio.masterGain || host.audio.isDisposed || host.audio.isMuted) return;

        const oscA = host.audio.createOscillator('sine', 165);
        const oscB = host.audio.createOscillator('triangle', 247.5);
        const filter = host.audio.createFilter('lowpass', 720, 2.2);
        if (!oscA || !oscB || !filter) return;

        const panner =
          typeof ctx.createStereoPanner === 'function'
            ? host.audio.trackNode(ctx.createStereoPanner())
            : null;
        const outGain = host.audio.trackNode(ctx.createGain());
        outGain.gain.value = 0.0001;

        oscA.connect(filter);
        oscB.connect(filter);
        if (panner) {
          filter.connect(panner);
          panner.connect(outGain);
        } else {
          filter.connect(outGain);
        }
        outGain.connect(host.audio.masterGain);

        oscA.start();
        oscB.start();

        rig = { oscA, oscB, filter, panner, outGain };
      } catch (err) {
        warnOnce('attractors-audio-init', 'Failed to start spatial chaos drone', err);
      } finally {
        audioStarting = false;
      }
    }

    function updateAudio(): void {
      if (!rig) {
        if (host.audio.isUnlocked && !host.audio.isMuted && !host.isPaused() && !audioStarting) {
          void ensureAudioRig();
        }
        return;
      }
      if (!host.audio.isUnlocked) return;
      const def = ATTRACTORS[attractorId];
      const active = !host.isPaused() && !host.audio.isMuted;
      const spdNorm = clampFinite(currentSpeed / def.speedNorm, 0, 1.5, 0.3);
      const baseHz = host.audio.clampFreq(110 + lastZNorm * 140 + spdNorm * 160, 55);
      const harmonyRatio = 1.498 + clampFinite(twinDivergence * def.scale * 0.06, 0, 0.14, 0);
      const cutoff = host.audio.clampFreq(320 + spdNorm * 1800, 150);

      host.audio.rampParam(rig.oscA.frequency, baseHz, 0.06);
      host.audio.rampParam(rig.oscB.frequency, host.audio.clampFreq(baseHz * harmonyRatio, 80), 0.06);
      host.audio.rampParam(rig.filter.frequency, cutoff, 0.08);
      if (rig.panner) {
        host.audio.rampParam(rig.panner.pan, clampFinite(lastCamPan, -0.85, 0.85, 0), 0.05);
      }
      host.audio.rampParam(rig.outGain.gain, active ? 0.085 : 0.0001, 0.07);
    }

    function applyPreset(id: string): void {
      if (!VALID_ATTRACTORS.has(id as AttractorId)) return;
      attractorId = id as AttractorId;
      host.setActivePreset('preset', attractorId);
      resetOrbits();
      updateAudio();
    }

    resetOrbits();

    return {
      resize(size: CanvasSize) {
        stageW = size.width;
        stageH = size.height;
      },

      onControl(id, value) {
        switch (id) {
          case 'colorMode': {
            const raw = String(value);
            if (VALID_COLOR_MODES.has(raw as ColorMode)) {
              colorMode = raw as ColorMode;
            }
            break;
          }
          case 'trailLen':
            trailLen = Math.round(clampFinite(value, 300, MAX_TRAIL, 1400));
            break;
          case 'simSpeed':
            simSpeed = clampFinite(value, 0.25, 2.5, 1.0);
            break;
          case 'perturbation':
            perturbExp = clampFinite(value, 1, 6, 4.0);
            resetOrbits();
            break;
          case 'showTwin':
            showTwin = Boolean(value);
            break;
          case 'autoRotate':
            autoRotate = Boolean(value);
            break;
          case 'showAxes':
            showAxes = Boolean(value);
            break;
        }
      },

      onPreset(controlId, presetId) {
        if (controlId === 'preset') {
          applyPreset(presetId);
        }
      },

      onAction(id) {
        if (id === 'relaunchTwin') {
          resetOrbits();
        }
      },

      onReset() {
        yaw = 0.65;
        pitch = 0.34;
        camDist = 3.2;
        resetOrbits();
      },

      onPointerDown(p: PointerInput) {
        dragging = true;
        lastDragX = p.x;
        lastDragY = p.y;
        if (!host.audio.isMuted) {
          void ensureAudioRig();
        }
      },

      onPointerMove(p: PointerInput) {
        if (!dragging) return;
        const dx = p.x - lastDragX;
        const dy = p.y - lastDragY;
        lastDragX = p.x;
        lastDragY = p.y;
        yaw += dx * 0.0085;
        pitch = clampFinite(pitch + dy * 0.0085, -1.45, 1.45, pitch);
      },

      onPointerUp() {
        dragging = false;
      },

      onPointerLeave() {
        dragging = false;
      },

      onWheel(w: WheelInput) {
        const factor = w.deltaY > 0 ? 1.1 : 1 / 1.1;
        camDist = clampFinite(camDist * factor, 1.4, 9.0, 3.2);
      },

      onKeyDown(k) {
        if (k.code === 'Space') {
          k.preventDefault();
          host.setPaused(!host.isPaused());
          updateAudio();
        } else if (k.key === 'r' || k.key === 'R') {
          resetOrbits();
        }
      },

      update(dt, elapsed) {
        const def = ATTRACTORS[attractorId];
        if (autoRotate && !dragging) {
          yaw += dt * 0.24;
        }

        const substeps = Math.max(1, Math.round(def.stepsPerFrame * simSpeed));
        const h = def.dt * clampFinite(dt * 60, 0.2, 2.2, 1.0);
        for (let i = 0; i < substeps; i++) {
          advanceOneStep(def, h);
        }

        updateAudio();

        if (elapsed - lastReadoutTime >= 0.2) {
          lastReadoutTime = elapsed;
          const divStr =
            twinDivergence < 0.01 ? twinDivergence.toExponential(1) : twinDivergence.toFixed(2);
          host.setReadout('div', divStr, twinDivergence > 1 ? 'pink' : 'cyan');
          host.setReadout(
            'lyap',
            `${lyapEstimate >= 0 ? '+' : ''}${lyapEstimate.toFixed(2)}`,
            lyapEstimate > 0.05 ? 'yellow' : 'lime'
          );
          host.setReadout('speed', currentSpeed.toFixed(1), 'cyan');
        }
      },

      render() {
        updateAudio();
        const ctx = host.ctx2d;
        if (!ctx || stageW <= 0 || stageH <= 0) return;

        ctx.fillStyle = '#050608';
        ctx.fillRect(0, 0, stageW, stageH);

        const def = ATTRACTORS[attractorId];
        const cx = stageW * 0.5;
        const cy = stageH * 0.5;
        const fov = Math.min(stageW, stageH) * 0.92;

        const cosY = Math.cos(yaw);
        const sinY = Math.sin(yaw);
        const cosP = Math.cos(pitch);
        const sinP = Math.sin(pitch);

        const ox = def.center[0];
        const oy = def.center[1];
        const oz = def.center[2];
        const sc = def.scale;

        // Optional 3D axes triad & subtle equatorial reference ring (zero heap alloc)
        if (showAxes) {
          const drawAxis = (x0: number, y0: number, z0: number, col: string, lbl: string): void => {
            const rx = x0 * cosY - z0 * sinY;
            const rz1 = x0 * sinY + z0 * cosY;
            const ry = y0 * cosP - rz1 * sinP;
            const rz = y0 * sinP + rz1 * cosP + camDist;
            const invZ = fov / Math.max(0.25, rz);
            const px1 = cx + rx * invZ;
            const py1 = cy - ry * invZ;
            ctx.strokeStyle = col;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(px1, py1);
            ctx.stroke();
            ctx.fillStyle = col;
            ctx.fillText(lbl, px1 + 4, py1 + 3);
          };
          ctx.lineWidth = 1.1;
          ctx.font = '700 10px "JetBrains Mono", monospace';
          drawAxis(1.25, 0, 0, 'rgba(255, 42, 133, 0.45)', 'X');
          drawAxis(0, 1.25, 0, 'rgba(163, 230, 53, 0.45)', 'Y');
          drawAxis(0, 0, 1.25, 'rgba(0, 240, 255, 0.45)', 'Z');
        }

        const count = Math.min(ringCount, trailLen);
        if (count < 2) return;
        const startIdx = (ringHead - count + MAX_TRAIL) % MAX_TRAIL;

        // Pre-project active ring segments directly into flat Float32Arrays (zero per-frame alloc)
        for (let i = 0; i < count; i++) {
          const ri = (startIdx + i) % MAX_TRAIL;
          const ax0 = (axBuf[ri] - ox) * sc;
          const ay0 = (ayBuf[ri] - oy) * sc;
          const az0 = (azBuf[ri] - oz) * sc;
          const arx = ax0 * cosY - az0 * sinY;
          const arz1 = ax0 * sinY + az0 * cosY;
          const ary = ay0 * cosP - arz1 * sinP;
          const arz = ay0 * sinP + arz1 * cosP + camDist;
          const aInvZ = fov / Math.max(0.25, arz);
          projAX[i] = cx + arx * aInvZ;
          projAY[i] = cy - ary * aInvZ;
          projAZ[i] = arz;

          if (showTwin) {
            const bx0 = (bxBuf[ri] - ox) * sc;
            const by0 = (byBuf[ri] - oy) * sc;
            const bz0 = (bzBuf[ri] - oz) * sc;
            const brx = bx0 * cosY - bz0 * sinY;
            const brz1 = bx0 * sinY + bz0 * cosY;
            const bry = by0 * cosP - brz1 * sinP;
            const brz = by0 * sinP + brz1 * cosP + camDist;
            const bInvZ = fov / Math.max(0.25, brz);
            projBX[i] = cx + brx * bInvZ;
            projBY[i] = cy - bry * bInvZ;
          }
        }

        // Update audio spatial telemetry from newest head position
        const lastIdx = count - 1;
        lastCamPan = clampFinite((projAX[lastIdx] - cx) / Math.max(120, stageW * 0.45), -0.9, 0.9, 0);
        lastZNorm = clampFinite((azBuf[(ringHead - 1 + MAX_TRAIL) % MAX_TRAIL] - oz) * sc * 0.45 + 0.5, 0, 1, 0.5);

        // Draw ribbons in batched age buckets (fast Canvas2D, vivid glowing trail)
        const buckets = 24;
        const bucketSize = Math.max(1, Math.ceil((count - 1) / buckets));
        ctx.lineCap = 'round';

        // Twin Orbit B ribbon (drawn underneath Primary A)
        if (showTwin) {
          for (let b = 0; b < buckets; b++) {
            const i0 = b * bucketSize;
            const i1 = Math.min(count - 1, (b + 1) * bucketSize);
            if (i0 >= i1) break;
            const age = (b + 1) / buckets;
            const alpha = (0.06 + age * age * 0.72).toFixed(3);
            ctx.strokeStyle =
              colorMode === 'twin'
                ? `rgba(255, 230, 0, ${alpha})`
                : `rgba(163, 230, 53, ${alpha})`;
            ctx.lineWidth = 0.8 + age * 1.4;
            ctx.beginPath();
            ctx.moveTo(projBX[i0], projBY[i0]);
            for (let i = i0 + 1; i <= i1; i++) {
              ctx.lineTo(projBX[i], projBY[i]);
            }
            ctx.stroke();
          }
        }

        // Primary Orbit A ribbon
        for (let b = 0; b < buckets; b++) {
          const i0 = b * bucketSize;
          const i1 = Math.min(count - 1, (b + 1) * bucketSize);
          if (i0 >= i1) break;
          const age = (b + 1) / buckets;
          const midRingIdx = (startIdx + ((i0 + i1) >> 1)) % MAX_TRAIL;
          const spd = asBuf[midRingIdx];
          const alpha = (0.09 + age * age * 0.91).toFixed(3);

          if (colorMode === 'twin') {
            ctx.strokeStyle = `rgba(0, 240, 255, ${alpha})`;
          } else if (colorMode === 'depth') {
            const depthNorm = clampFinite(1 - (projAZ[(i0 + i1) >> 1] - (camDist - 1.5)) / 3.2, 0, 1, 0.5);
            const hue = 185 + depthNorm * 145;
            ctx.strokeStyle = `hsla(${hue.toFixed(0)}, 95%, ${(45 + depthNorm * 22).toFixed(0)}%, ${alpha})`;
          } else {
            // Velocity spectrum: electric cyan -> hot magenta -> solar yellow
            const hue = 190 + spd * 165;
            ctx.strokeStyle = `hsla(${(hue % 360).toFixed(0)}, 96%, ${(50 + spd * 18).toFixed(0)}%, ${alpha})`;
          }

          ctx.lineWidth = 1.0 + age * 2.1;
          ctx.beginPath();
          ctx.moveTo(projAX[i0], projAY[i0]);
          for (let i = i0 + 1; i <= i1; i++) {
            ctx.lineTo(projAX[i], projAY[i]);
          }
          ctx.stroke();
        }

        // Divergence chord connecting Twin A and Twin B heads
        if (showTwin) {
          const ax = projAX[lastIdx];
          const ay = projAY[lastIdx];
          const bx = projBX[lastIdx];
          const by = projBY[lastIdx];
          if (Math.hypot(bx - ax, by - ay) > 4) {
            ctx.strokeStyle = 'rgba(255, 42, 133, 0.65)';
            ctx.lineWidth = 1.25;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.stroke();
            ctx.setLineDash([]);
          }

          // Twin B head orb
          ctx.fillStyle = '#ffe600';
          ctx.beginPath();
          ctx.arc(bx, by, 4.2, 0, Math.PI * 2);
          ctx.fill();
        }

        // Primary A head orb with halo
        const hx = projAX[lastIdx];
        const hy = projAY[lastIdx];
        ctx.fillStyle = 'rgba(255, 42, 133, 0.28)';
        ctx.beginPath();
        ctx.arc(hx, hy, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(hx, hy, 4.2, 0, Math.PI * 2);
        ctx.fill();

        // Manifold telemetry badge bottom-left
        ctx.fillStyle = 'rgba(5, 6, 8, 0.72)';
        ctx.fillRect(14, stageH - 34, 240, 22);
        ctx.strokeStyle = 'rgba(255, 42, 133, 0.5)';
        ctx.lineWidth = 1;
        ctx.strokeRect(14, stageH - 34, 240, 22);
        ctx.fillStyle = '#ff2a85';
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(
          `RK4:${attractorId.toUpperCase()}  λ≈${lyapEstimate >= 0 ? '+' : ''}${lyapEstimate.toFixed(2)}`,
          22,
          stageH - 19
        );
      },

      dispose() {
        rig = null;
      },
    };
  },
};

export default strangeAttractorsPlugin;
