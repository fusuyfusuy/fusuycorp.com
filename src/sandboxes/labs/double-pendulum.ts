/**
 * Greenroom Physics Lab — Lagrangian Double Pendulum & 4-Regime Chaos Laboratory.
 * Ground-up pure TypedArray 4th-Order Runge-Kutta (RK4) implementation:
 * - 8 sub-steps per frame solving coupled nonlinear Lagrangian ODEs
 * - Interactive direct bob grabbing (Bob 1 or Bob 2) + energy (T+V) conservation readout
 * - 4 Plus Mode Chaos Regimes:
 *   1. 100-Pendulum Lyapunov Ribbon (10^-5 rad perturbation exponential divergence)
 *   2. Real-Time Phase Space Poincaré Portrait ((theta2, omega2) + theta1=0 section)
 *   3. Fractal Flip-Time Basin Map (progressive offscreen AuxCanvas + click-to-launch)
 *   4. Harmonic Chaos Sonification (angular acceleration & flip-triggered pentatonic FM bells)
 * - Nyquist-clamped WebAudio FM bell synthesis with strict O(1) onended untrackNode cleanup.
 */

import { clampFinite, warnOnce } from '../engine/diagnostics.ts';
import type {
  AuxCanvasHandle,
  ControlSpec,
  PointerInput,
  SandboxHostApi,
  SandboxPlugin,
} from '../engine/types.ts';

type ChaosRegime = 'standard' | 'lyapunov' | 'phase' | 'basin' | 'sonify';
type PlusChaosRegime = Exclude<ChaosRegime, 'standard'>;

const MAX_PENDULUMS = 100;
const STD_MAX_PENDULUMS = 20;
const TRAIL_LEN = 180;
const POINCARE_MAX = 240;
const BASIN_RES = 96;
const RK4_SUBSTEPS = 8;

const PENTATONIC_HZ = [220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];

/** Pre-computed spectral colors for up to 100 pendulums (zero per-frame string allocations). */
const SWARM_COLORS: readonly string[] = Array.from({ length: MAX_PENDULUMS }, (_, i) => {
  const hue = Math.round((185 + (i / MAX_PENDULUMS) * 195) % 360);
  return `hsl(${hue}, 96%, 60%)`;
});

const PENDULUM_CONTROLS: readonly ControlSpec[] = [
  {
    kind: 'readout',
    id: 'telemetry',
    columns: 3,
    items: [
      { id: 'energy', label: { tr: 'ENERJİ (J)', en: 'ENERGY (J)' }, value: '0.0', tone: 'yellow' },
      { id: 'lyapunov', label: { tr: 'AYRIŞMA Δθ', en: 'SPREAD Δθ' }, value: '0.00', tone: 'cyan' },
      { id: 'flips', label: { tr: 'TAKLA', en: 'FLIPS' }, value: '0', tone: 'pink' },
    ],
  },
  {
    kind: 'preset',
    id: 'preset',
    label: { tr: 'KAOS PRESETLERİ', en: 'CHAOS PRESETS' },
    activeId: 'chaos',
    columns: 2,
    options: [
      { id: 'chaos', label: { tr: 'YÜKSEK KAOS', en: 'HIGH CHAOS' } },
      { id: 'butterfly', label: { tr: 'KELEBEK SÜRÜSÜ', en: 'BUTTERFLY SWARM' } },
      { id: 'resonance', label: { tr: 'HARMONİK SALINIM', en: 'HARMONIC SWING' } },
      { id: 'inverted', label: { tr: 'TERS ZİRVE', en: 'INVERTED PEAK' } },
    ],
  },
  {
    kind: 'select',
    id: 'regime',
    label: { tr: '⚡ PLUS KAOS REJİMİ', en: '⚡ PLUS CHAOS REGIME' },
    value: 'lyapunov',
    plusOnly: true,
    options: [
      { value: 'lyapunov', label: { tr: '100-Sarkaç Lyapunov Şeridi', en: '100-Pendulum Lyapunov Ribbon' } },
      { value: 'phase', label: { tr: 'Faz Uzayı Poincaré Portresi', en: 'Phase Space Poincaré Portrait' } },
      { value: 'basin', label: { tr: 'Fraktal Flip-Zamanı Havzası', en: 'Fractal Flip-Time Basin Map' } },
      { value: 'sonify', label: { tr: 'Harmonik Kaos Sonifikasyonu', en: 'Harmonic Chaos Sonification' } },
    ],
  },
  {
    kind: 'slider',
    id: 'pendulumCount',
    label: { tr: 'SARKAÇ SAYISI', en: 'PENDULUM COUNT' },
    min: 1,
    max: MAX_PENDULUMS,
    step: 1,
    value: 8,
  },
  {
    kind: 'slider',
    id: 'gravity',
    label: { tr: 'YERÇEKİMİ (g)', en: 'GRAVITY (g)' },
    min: 2,
    max: 25,
    step: 0.5,
    value: 9.8,
    unit: 'm/s²',
    precision: 1,
  },
  {
    kind: 'slider',
    id: 'lengthRatio',
    label: { tr: 'KOL ORANI (L₂/L₁)', en: 'ARM RATIO (L₂/L₁)' },
    min: 0.4,
    max: 1.6,
    step: 0.05,
    value: 1.0,
    precision: 2,
  },
  {
    kind: 'slider',
    id: 'massRatio',
    label: { tr: 'KÜTLE ORANI (m₂/m₁)', en: 'MASS RATIO (m₂/m₁)' },
    min: 0.3,
    max: 2.5,
    step: 0.1,
    value: 1.0,
    precision: 1,
  },
  {
    kind: 'slider',
    id: 'damping',
    label: { tr: 'SÖNÜMLEME', en: 'DAMPING' },
    min: 0,
    max: 0.025,
    step: 0.001,
    value: 0,
    precision: 3,
  },
  {
    kind: 'toggle',
    id: 'trails',
    label: { tr: 'FOSFORLU İZLER', en: 'PHOSPHOR TRAILS' },
    value: true,
  },
  {
    kind: 'toggle',
    id: 'showRods',
    label: { tr: 'KOLLARI GÖSTER', en: 'SHOW RODS' },
    value: true,
  },
  {
    kind: 'button',
    id: 'kick',
    label: { tr: '⚡ İTME DARBESİ VER', en: '⚡ IMPULSE KICK' },
    variant: 'accent',
  },
  {
    kind: 'button',
    id: 'clearTrails',
    label: { tr: '🧹 İZLERİ TEMİZLE', en: '🧹 CLEAR TRAILS' },
    variant: 'default',
  },
];

function isPlusChaosRegime(v: string): v is PlusChaosRegime {
  return v === 'lyapunov' || v === 'phase' || v === 'basin' || v === 'sonify';
}

function wrapAngle(a: number): number {
  let r = (a + Math.PI) % (Math.PI * 2);
  if (r < 0) r += Math.PI * 2;
  return r - Math.PI;
}

/** Pure Lagrangian accelerations (alpha1, alpha2) written into out[0], out[1]. */
function computeAccelerations(
  t1: number,
  t2: number,
  w1: number,
  w2: number,
  m1: number,
  m2: number,
  l1: number,
  l2: number,
  g: number,
  damping: number,
  out: Float64Array
): void {
  const delta = t1 - t2;
  const sinD = Math.sin(delta);
  const cosD = Math.cos(delta);
  const denomBase = 2 * m1 + m2 - m2 * Math.cos(2 * delta);
  const safeDenom = Math.abs(denomBase) < 1e-6 ? 1e-6 : denomBase;

  const num1 =
    -g * (2 * m1 + m2) * Math.sin(t1) -
    m2 * g * Math.sin(t1 - 2 * t2) -
    2 * sinD * m2 * (w2 * w2 * l2 + w1 * w1 * l1 * cosD);
  const a1 = num1 / (l1 * safeDenom) - damping * w1;

  const num2 =
    2 *
    sinD *
    (w1 * w1 * l1 * (m1 + m2) +
      g * (m1 + m2) * Math.cos(t1) +
      w2 * w2 * l2 * m2 * cosD);
  const a2 = num2 / (l2 * safeDenom) - damping * w2;

  out[0] = Number.isFinite(a1) ? Math.max(-600, Math.min(600, a1)) : 0;
  out[1] = Number.isFinite(a2) ? Math.max(-600, Math.min(600, a2)) : 0;
}

const doublePendulumPlugin: SandboxPlugin = {
  slug: 'double-pendulum',
  backend: 'canvas2d',
  hudTitle: { tr: 'ÇİFT SARKAÇ KAOS HUD', en: 'DOUBLE PENDULUM HUD' },
  tip: {
    tr: '💡 İPUCU: Sarkaç uçlarını sürükleyerek açıyı belirleyin; Plus Havza modunda haritaya tıklayarak fırlatın.',
    en: '💡 TIP: Drag either bob directly to aim; in Plus Basin mode click anywhere on the fractal map to launch.',
  },
  accentColor: '#00f0ff',
  controls: PENDULUM_CONTROLS,
  cursor: 'grab',
  maxDpr: 2,
  maxDt: 0.04,
  showTransport: true,
  showAudioToggle: true,

  create(host: SandboxHostApi) {
    // SoA state for up to 100 pendulums (Float64 for high-precision RK4 chaos)
    const theta1 = new Float64Array(MAX_PENDULUMS);
    const theta2 = new Float64Array(MAX_PENDULUMS);
    const omega1 = new Float64Array(MAX_PENDULUMS);
    const omega2 = new Float64Array(MAX_PENDULUMS);
    const prevTheta1 = new Float64Array(MAX_PENDULUMS);
    const prevFlipBucket = new Int32Array(MAX_PENDULUMS);

    // Scratch arrays for RK4 (zero allocations in hot loop)
    const accOut = new Float64Array(2);
    const basinAcc = new Float64Array(2);

    // Ring buffer trails for first 20 pendulums (or all 100 tip positions via ribbon)
    const trailX = new Float32Array(STD_MAX_PENDULUMS * TRAIL_LEN);
    const trailY = new Float32Array(STD_MAX_PENDULUMS * TRAIL_LEN);
    const trailCount = new Int32Array(STD_MAX_PENDULUMS);
    const trailHead = new Int32Array(STD_MAX_PENDULUMS);

    // Phase portrait ring buffer for primary pendulum (theta2, omega2)
    const phaseT2 = new Float32Array(TRAIL_LEN * 2);
    const phaseW2 = new Float32Array(TRAIL_LEN * 2);
    let phaseLen = 0;
    let phaseHead = 0;

    // Poincaré section crossings (theta1 crosses 0 with omega1 > 0)
    const poincareT2 = new Float32Array(POINCARE_MAX);
    const poincareW2 = new Float32Array(POINCARE_MAX);
    let poincareCount = 0;
    let poincareHead = 0;

    // Visual sonification pulse rings
    const ringR = new Float32Array(8);
    const ringAlpha = new Float32Array(8);
    const ringX = new Float32Array(8);
    const ringY = new Float32Array(8);
    let ringCursor = 0;

    // Progressive fractal flip-time basin offscreen surface
    let basinAux: AuxCanvasHandle | null = null;
    let basinImg: ImageData | null = null;
    let basinPixels32: Uint32Array | null = null;
    let basinRowCursor = 0;
    let basinDirty = true;

    let width = Math.max(320, host.getSize().width || 800);
    let height = Math.max(240, host.getSize().height || 600);
    let pendulumCount = host.isPlus() ? 100 : 8;
    let gravity = 9.8;
    let lengthRatio = 1.0;
    let massRatio = 1.0;
    let damping = 0;
    let trails = true;
    let showRods = true;
    let plusRegime: PlusChaosRegime = 'lyapunov';
    let activeRegime: ChaosRegime = host.isPlus() ? plusRegime : 'standard';

    let initTheta1 = 2.18;
    let initTheta2 = 2.65;
    let perturbStep = 0.0001;
    let flipCounter = 0;
    let totalEnergy = 0;
    let maxSpread = 0;
    let lastAudioTime = 0;
    let lastReadoutTime = 0;
    let dragBob: 0 | 1 | 2 = 0; // 0 none, 1 bob1, 2 bob2
    let pointerSnapshot: PointerInput = { ...host.getPointer() };

    function getPivotAndLengths(): { px: number; py: number; l1Px: number; l2Px: number; l1M: number; l2M: number } {
      const split = activeRegime === 'phase' || activeRegime === 'basin';
      const px = split ? width * 0.28 : width * 0.5;
      const py = height * 0.42;
      const basePx = Math.min(split ? width * 0.24 : width * 0.38, height * 0.44);
      const l1M = 1.0;
      const l2M = lengthRatio;
      const scale = basePx / (l1M + l2M);
      return { px, py, l1Px: l1M * scale, l2Px: l2M * scale, l1M, l2M };
    }

    function clearTrailBuffers(): void {
      trailCount.fill(0);
      trailHead.fill(0);
      phaseLen = 0;
      phaseHead = 0;
      poincareCount = 0;
      poincareHead = 0;
      ringAlpha.fill(0);
    }

    function triggerBellSound(normPitch: number, intensity: number, isFlip: boolean): void {
      if (!host.audio.isUnlocked || host.audio.isMuted || !host.audio.ctx || !host.audio.masterGain) {
        return;
      }
      const ctx = host.audio.ctx;
      const now = ctx.currentTime;
      const minGap = activeRegime === 'sonify' ? 0.085 : 0.14;
      if (now - lastAudioTime < minGap) return;
      lastAudioTime = now;

      const idx = Math.min(
        PENTATONIC_HZ.length - 1,
        Math.max(0, Math.floor(clampFinite(normPitch, 0, 0.999, 0.5) * PENTATONIC_HZ.length))
      );
      const baseFreq = PENTATONIC_HZ[idx] * (isFlip ? 1.5 : 1.0);
      const carrier = host.audio.createOscillator('sine', baseFreq);
      const modulator = host.audio.createOscillator('triangle', baseFreq * (isFlip ? 2.0 : 1.414));
      const filter = host.audio.createFilter('lowpass', baseFreq * 3.2 + intensity * 1200, 2.5);
      if (!carrier || !modulator || !filter) {
        if (carrier) host.audio.untrackNode(carrier);
        if (modulator) host.audio.untrackNode(modulator);
        if (filter) host.audio.untrackNode(filter);
        return;
      }

      const modGain = host.audio.trackNode(ctx.createGain());
      const env = host.audio.trackNode(ctx.createGain());

      const peakGain = clampFinite(0.035 + intensity * 0.09, 0.015, 0.14, 0.06);
      const decay = isFlip ? 0.42 : 0.24;

      modGain.gain.setValueAtTime(host.audio.clampFreq(baseFreq * (isFlip ? 1.4 : 0.7), 10), now);
      modGain.gain.exponentialRampToValueAtTime(1, now + decay * 0.8);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.exponentialRampToValueAtTime(peakGain, now + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, now + decay);

      modulator.connect(modGain);
      modGain.connect(carrier.frequency);
      carrier.connect(filter);
      filter.connect(env);
      env.connect(host.audio.masterGain);

      carrier.onended = () => {
        try {
          carrier.disconnect();
          modulator.disconnect();
          modGain.disconnect();
          filter.disconnect();
          env.disconnect();
        } catch (err) {
          warnOnce('pendulum-audio-end', 'Failed to disconnect pendulum FM voice nodes', err);
        }
        host.audio.untrackNode(carrier);
        host.audio.untrackNode(modulator);
        host.audio.untrackNode(modGain);
        host.audio.untrackNode(filter);
        host.audio.untrackNode(env);
      };

      carrier.start(now);
      modulator.start(now);
      carrier.stop(now + decay + 0.02);
      modulator.stop(now + decay + 0.02);
    }

    function spawnPulseRing(rx: number, ry: number): void {
      ringX[ringCursor] = rx;
      ringY[ringCursor] = ry;
      ringR[ringCursor] = 8;
      ringAlpha[ringCursor] = 0.9;
      ringCursor = (ringCursor + 1) % ringR.length;
    }

    function seedSwarm(t1Base = initTheta1, t2Base = initTheta2, w1Base = 0, w2Base = 0): void {
      initTheta1 = t1Base;
      initTheta2 = t2Base;
      flipCounter = 0;
      const eps = activeRegime === 'lyapunov' ? 1e-5 : perturbStep;
      for (let i = 0; i < MAX_PENDULUMS; i++) {
        theta1[i] = t1Base + i * eps;
        theta2[i] = t2Base + i * eps * 0.7;
        omega1[i] = w1Base;
        omega2[i] = w2Base;
        prevTheta1[i] = theta1[i];
        prevFlipBucket[i] = Math.floor((theta2[i] + Math.PI) / (Math.PI * 2));
      }
      clearTrailBuffers();
      host.setReadout('flips', '0', 'pink');
    }

    function applyPreset(presetId: string): void {
      if (presetId === 'chaos') {
        gravity = 9.8;
        lengthRatio = 1.0;
        massRatio = 1.0;
        damping = 0;
        perturbStep = 0.0002;
        seedSwarm(2.22, 2.75, 0, 0);
      } else if (presetId === 'butterfly') {
        pendulumCount = host.isPlus() ? 100 : 20;
        gravity = 11.0;
        lengthRatio = 1.0;
        massRatio = 1.0;
        damping = 0;
        perturbStep = 0.00003;
        seedSwarm(Math.PI * 0.78, Math.PI * 0.92, 0.2, -0.1);
      } else if (presetId === 'resonance') {
        gravity = 9.8;
        lengthRatio = 0.85;
        massRatio = 1.2;
        damping = 0;
        perturbStep = 0.001;
        seedSwarm(0.85, 0.42, 0, 0);
      } else if (presetId === 'inverted') {
        gravity = 10.5;
        lengthRatio = 1.05;
        massRatio = 1.0;
        damping = 0;
        perturbStep = 0.00001;
        seedSwarm(Math.PI - 0.04, Math.PI - 0.03, 0, 0);
      }

      basinDirty = true;
      basinRowCursor = 0;
      host.setParam('pendulumCount', pendulumCount);
      host.setParam('gravity', gravity);
      host.setParam('lengthRatio', lengthRatio);
      host.setParam('massRatio', massRatio);
      host.setParam('damping', damping);
    }

    function stepSingleRk4(i: number, h: number, m1: number, m2: number, l1: number, l2: number): void {
      const t1 = theta1[i];
      const t2 = theta2[i];
      const w1 = omega1[i];
      const w2 = omega2[i];

      computeAccelerations(t1, t2, w1, w2, m1, m2, l1, l2, gravity, damping, accOut);
      const k1_t1 = w1;
      const k1_t2 = w2;
      const k1_w1 = accOut[0];
      const k1_w2 = accOut[1];

      const half = h * 0.5;
      computeAccelerations(
        t1 + half * k1_t1,
        t2 + half * k1_t2,
        w1 + half * k1_w1,
        w2 + half * k1_w2,
        m1,
        m2,
        l1,
        l2,
        gravity,
        damping,
        accOut
      );
      const k2_t1 = w1 + half * k1_w1;
      const k2_t2 = w2 + half * k1_w2;
      const k2_w1 = accOut[0];
      const k2_w2 = accOut[1];

      computeAccelerations(
        t1 + half * k2_t1,
        t2 + half * k2_t2,
        w1 + half * k2_w1,
        w2 + half * k2_w2,
        m1,
        m2,
        l1,
        l2,
        gravity,
        damping,
        accOut
      );
      const k3_t1 = w1 + half * k2_w1;
      const k3_t2 = w2 + half * k2_w2;
      const k3_w1 = accOut[0];
      const k3_w2 = accOut[1];

      computeAccelerations(
        t1 + h * k3_t1,
        t2 + h * k3_t2,
        w1 + h * k3_w1,
        w2 + h * k3_w2,
        m1,
        m2,
        l1,
        l2,
        gravity,
        damping,
        accOut
      );
      const k4_t1 = w1 + h * k3_w1;
      const k4_t2 = w2 + h * k3_w2;
      const k4_w1 = accOut[0];
      const k4_w2 = accOut[1];

      const sixth = h / 6;
      theta1[i] = t1 + sixth * (k1_t1 + 2 * k2_t1 + 2 * k3_t1 + k4_t1);
      theta2[i] = t2 + sixth * (k1_t2 + 2 * k2_t2 + 2 * k3_t2 + k4_t2);
      omega1[i] = clampFinite(w1 + sixth * (k1_w1 + 2 * k2_w1 + 2 * k3_w1 + k4_w1), -45, 45, 0);
      omega2[i] = clampFinite(w2 + sixth * (k1_w2 + 2 * k2_w2 + 2 * k3_w2 + k4_w2), -45, 45, 0);
    }

    /** Compute flip time for one initial condition (t1, t2) on the fractal basin map. */
    function estimateFlipTime(t1Init: number, t2Init: number): number {
      let t1 = t1Init;
      let t2 = t2Init;
      let w1 = 0;
      let w2 = 0;
      const m1 = 1.0;
      const m2 = massRatio;
      const l1 = 1.0;
      const l2 = lengthRatio;
      // Energetic lower bound: cannot flip if energy < potential needed to reach pi
      const e = -(m1 + m2) * gravity * l1 * Math.cos(t1) - m2 * gravity * l2 * Math.cos(t2);
      const flipBarrier = m2 * gravity * l2 - (m1 + m2) * gravity * l1;
      if (e < flipBarrier - 0.1) return 1.0;

      const h = 0.045;
      const maxSteps = 120;
      for (let s = 0; s < maxSteps; s++) {
        computeAccelerations(t1, t2, w1, w2, m1, m2, l1, l2, gravity, 0, basinAcc);
        const a1 = basinAcc[0];
        const a2 = basinAcc[1];
        w1 += a1 * h;
        w2 += a2 * h;
        t1 += w1 * h;
        t2 += w2 * h;
        if (Math.abs(t2 - t2Init) > Math.PI * 1.15 || Math.abs(t1) > Math.PI * 1.15) {
          return s / maxSteps;
        }
      }
      return 1.0;
    }

    function ensureBasinSurface(): void {
      if (!basinAux) {
        basinAux = host.createAuxCanvas(BASIN_RES, BASIN_RES);
        if (basinAux && typeof basinAux.ctx.createImageData === 'function') {
          basinImg = basinAux.ctx.createImageData(BASIN_RES, BASIN_RES);
          basinPixels32 = new Uint32Array(basinImg.data.buffer);
        }
      }
    }

    function advanceBasinScan(): void {
      if (activeRegime !== 'basin') return;
      ensureBasinSurface();
      if (!basinAux || !basinImg || !basinPixels32) return;
      if (basinDirty) {
        basinPixels32.fill(0xff100a08);
        basinRowCursor = 0;
        basinDirty = false;
      }
      if (basinRowCursor >= BASIN_RES) return;

      const rowsPerFrame = 3;
      const endRow = Math.min(BASIN_RES, basinRowCursor + rowsPerFrame);
      for (let ry = basinRowCursor; ry < endRow; ry++) {
        const t2Init = (ry / (BASIN_RES - 1)) * Math.PI * 2 - Math.PI;
        const rowOff = ry * BASIN_RES;
        for (let rx = 0; rx < BASIN_RES; rx++) {
          const t1Init = (rx / (BASIN_RES - 1)) * Math.PI * 2 - Math.PI;
          const norm = estimateFlipTime(t1Init, t2Init);
          let r: number;
          let g: number;
          let b: number;
          if (norm >= 0.99) {
            r = 9;
            g = 13;
            b = 24;
          } else {
            // Fast flip = hot pink/yellow -> slow flip = cyan/indigo
            const inv = 1 - norm;
            r = Math.min(255, Math.round(inv * inv * 255 + 18));
            g = Math.min(255, Math.round(Math.sin(inv * Math.PI) * 235 + 20));
            b = Math.min(255, Math.round((1 - inv * 0.65) * 255));
          }
          basinPixels32[rowOff + rx] = (255 << 24) | (b << 16) | (g << 8) | r;
        }
      }
      basinRowCursor = endRow;
      basinAux.ctx.putImageData(basinImg, 0, 0);
    }

    function getBasinRect(): { bx: number; by: number; size: number } {
      const panelW = width * 0.42;
      const size = Math.max(120, Math.min(panelW - 32, height - 96));
      const bx = width * 0.54 + (width * 0.42 - size) * 0.5;
      const by = (height - size) * 0.5;
      return { bx, by, size };
    }

    function updateDraggedBob(p: PointerInput): void {
      const { px, py, l1Px } = getPivotAndLengths();
      if (dragBob === 1) {
        const ang = Math.atan2(p.x - px, p.y - py);
        seedSwarm(ang, theta2[0], 0, 0);
      } else if (dragBob === 2) {
        const x1 = px + Math.sin(theta1[0]) * l1Px;
        const y1 = py + Math.cos(theta1[0]) * l1Px;
        const ang = Math.atan2(p.x - x1, p.y - y1);
        seedSwarm(theta1[0], ang, 0, 0);
      }
    }

    seedSwarm(initTheta1, initTheta2);

    return {
      resize(next) {
        if (next.width > 0 && next.height > 0) {
          width = next.width;
          height = next.height;
          clearTrailBuffers();
        }
      },

      onControl(id, value) {
        switch (id) {
          case 'pendulumCount': {
            const cap = host.isPlus() ? MAX_PENDULUMS : STD_MAX_PENDULUMS;
            const clamped = Math.round(clampFinite(value, 1, cap, host.isPlus() ? 100 : 8));
            pendulumCount = clamped;
            if (Number(value) !== clamped) {
              host.setParam('pendulumCount', clamped);
            }
            break;
          }
          case 'gravity':
            gravity = clampFinite(value, 2, 25, 9.8);
            basinDirty = true;
            break;
          case 'lengthRatio':
            lengthRatio = clampFinite(value, 0.4, 1.6, 1.0);
            basinDirty = true;
            break;
          case 'massRatio':
            massRatio = clampFinite(value, 0.3, 2.5, 1.0);
            basinDirty = true;
            break;
          case 'damping':
            damping = clampFinite(value, 0, 0.025, 0);
            break;
          case 'trails':
            trails = Boolean(value);
            break;
          case 'showRods':
            showRods = Boolean(value);
            break;
          case 'regime': {
            const raw = String(value);
            if (isPlusChaosRegime(raw)) {
              plusRegime = raw;
              if (host.isPlus()) {
                activeRegime = plusRegime;
                if (activeRegime === 'lyapunov') {
                  pendulumCount = MAX_PENDULUMS;
                  host.setParam('pendulumCount', pendulumCount);
                }
                basinDirty = true;
                seedSwarm(initTheta1, initTheta2);
              }
            }
            break;
          }
        }
      },

      onPreset(controlId, presetId) {
        if (controlId === 'preset') {
          applyPreset(presetId);
        }
      },

      onAction(id) {
        if (id === 'kick') {
          const cap = host.isPlus() ? MAX_PENDULUMS : STD_MAX_PENDULUMS;
          const n = Math.min(pendulumCount, cap);
          for (let i = 0; i < n; i++) {
            omega2[i] += 4.2;
          }
          triggerBellSound(0.75, 0.85, true);
        } else if (id === 'clearTrails') {
          clearTrailBuffers();
        }
      },

      onReset() {
        seedSwarm(2.22, 2.75, 0, 0);
      },

      onPlusChange(active) {
        activeRegime = active ? plusRegime : 'standard';
        pendulumCount = active ? (plusRegime === 'lyapunov' ? 100 : 32) : Math.min(pendulumCount, 12);
        host.setParam('pendulumCount', pendulumCount);
        host.setStatus(active ? 'PLUS CHAOS' : 'LIVE', active ? 'pink' : 'cyan');
        basinDirty = true;
        seedSwarm(initTheta1, initTheta2);
      },

      onPointerDown(p) {
        pointerSnapshot = p;
        // Unlock audio politely on user gesture if enabled
        if (activeRegime === 'sonify' && !host.audio.isUnlocked && !host.audio.isMuted) {
          void host.audio.unlock();
        }

        // In Basin mode, clicking inside the fractal map launches from that exact (theta1, theta2)
        if (activeRegime === 'basin') {
          const { bx, by, size } = getBasinRect();
          if (p.x >= bx && p.x <= bx + size && p.y >= by && p.y <= by + size) {
            const t1New = ((p.x - bx) / size) * Math.PI * 2 - Math.PI;
            const t2New = ((p.y - by) / size) * Math.PI * 2 - Math.PI;
            seedSwarm(t1New, t2New, 0, 0);
            triggerBellSound((t1New + Math.PI) / (Math.PI * 2), 0.7, false);
            return;
          }
        }

        const { px, py, l1Px, l2Px } = getPivotAndLengths();
        const x1 = px + Math.sin(theta1[0]) * l1Px;
        const y1 = py + Math.cos(theta1[0]) * l1Px;
        const x2 = x1 + Math.sin(theta2[0]) * l2Px;
        const y2 = y1 + Math.cos(theta2[0]) * l2Px;

        const d2 = Math.hypot(p.x - x2, p.y - y2);
        const d1 = Math.hypot(p.x - x1, p.y - y1);
        if (d2 < 44) {
          dragBob = 2;
          updateDraggedBob(p);
        } else if (d1 < 44) {
          dragBob = 1;
          updateDraggedBob(p);
        }
      },

      onPointerMove(p) {
        pointerSnapshot = p;
        if (dragBob !== 0 && p.down) {
          updateDraggedBob(p);
        }
      },

      onPointerUp(p) {
        pointerSnapshot = p;
        dragBob = 0;
      },

      onPointerLeave(p) {
        pointerSnapshot = p;
        dragBob = 0;
      },

      onWheel(w) {
        gravity = clampFinite(gravity - Math.sign(w.deltaY) * 0.8, 2, 25, 9.8);
        host.setParam('gravity', Number(gravity.toFixed(1)));
        basinDirty = true;
      },

      onKeyDown(k) {
        if (k.code === 'Space') {
          k.preventDefault();
          host.setPaused(!host.isPaused());
        } else if (k.key === 'r' || k.key === 'R') {
          seedSwarm(initTheta1, initTheta2);
        } else if (k.key === 'k' || k.key === 'K') {
          omega2[0] += 4.2;
        }
      },

      update(dt, elapsed) {
        if (width <= 0 || height <= 0) return;

        advanceBasinScan();

        // Decay sonification visual rings
        for (let r = 0; r < ringR.length; r++) {
          if (ringAlpha[r] > 0.01) {
            ringR[r] += dt * 135;
            ringAlpha[r] = Math.max(0, ringAlpha[r] - dt * 1.6);
          }
        }

        if (dragBob !== 0) return;

        const cap = host.isPlus() ? MAX_PENDULUMS : STD_MAX_PENDULUMS;
        const n = Math.min(pendulumCount, cap);
        const m1 = 1.0;
        const m2 = massRatio;
        const l1 = 1.0;
        const l2 = lengthRatio;
        const subDt = dt / RK4_SUBSTEPS;

        const { px, py, l1Px, l2Px } = getPivotAndLengths();

        for (let i = 0; i < n; i++) {
          prevTheta1[i] = theta1[i];
          for (let s = 0; s < RK4_SUBSTEPS; s++) {
            stepSingleRk4(i, subDt, m1, m2, l1, l2);
          }

          // Track flips & trigger harmonic audio on primary pendulum
          if (i === 0) {
            const bucket = Math.floor((theta2[0] + Math.PI) / (Math.PI * 2));
            if (bucket !== prevFlipBucket[0]) {
              prevFlipBucket[0] = bucket;
              flipCounter++;
              const x2 = px + Math.sin(theta1[0]) * l1Px + Math.sin(theta2[0]) * l2Px;
              const y2 = py + Math.cos(theta1[0]) * l1Px + Math.cos(theta2[0]) * l2Px;
              spawnPulseRing(x2, y2);
              const norm = (wrapAngle(theta1[0]) + Math.PI) / (Math.PI * 2);
              triggerBellSound(norm, Math.min(1, Math.abs(omega2[0]) / 14), true);
            } else if (activeRegime === 'sonify') {
              computeAccelerations(
                theta1[0],
                theta2[0],
                omega1[0],
                omega2[0],
                m1,
                m2,
                l1,
                l2,
                gravity,
                damping,
                accOut
              );
              if (Math.abs(accOut[1]) > 55) {
                const norm = (wrapAngle(theta2[0]) + Math.PI) / (Math.PI * 2);
                triggerBellSound(norm, Math.min(1, Math.abs(accOut[1]) / 160), false);
              }
            }

            // Record phase portrait sample & Poincaré section crossing
            phaseT2[phaseHead] = wrapAngle(theta2[0]);
            phaseW2[phaseHead] = omega2[0];
            phaseHead = (phaseHead + 1) % phaseT2.length;
            if (phaseLen < phaseT2.length) phaseLen++;

            const p1 = wrapAngle(prevTheta1[0]);
            const c1 = wrapAngle(theta1[0]);
            if (p1 < 0 && c1 >= 0 && omega1[0] > 0.2) {
              poincareT2[poincareHead] = wrapAngle(theta2[0]);
              poincareW2[poincareHead] = omega2[0];
              poincareHead = (poincareHead + 1) % POINCARE_MAX;
              if (poincareCount < POINCARE_MAX) poincareCount++;
            }
          }

          // Append trail point for first 20 pendulums
          if (i < STD_MAX_PENDULUMS) {
            const x2 = px + Math.sin(theta1[i]) * l1Px + Math.sin(theta2[i]) * l2Px;
            const y2 = py + Math.cos(theta1[i]) * l1Px + Math.cos(theta2[i]) * l2Px;
            const base = i * TRAIL_LEN;
            trailX[base + trailHead[i]] = x2;
            trailY[base + trailHead[i]] = y2;
            trailHead[i] = (trailHead[i] + 1) % TRAIL_LEN;
            if (trailCount[i] < TRAIL_LEN) trailCount[i]++;
          }
        }

        // Compute conserved mechanical energy E = T + V for pendulum 0
        const t1 = theta1[0];
        const t2 = theta2[0];
        const w1 = omega1[0];
        const w2 = omega2[0];
        const T =
          0.5 * m1 * l1 * l1 * w1 * w1 +
          0.5 * m2 * (l1 * l1 * w1 * w1 + l2 * l2 * w2 * w2 + 2 * l1 * l2 * w1 * w2 * Math.cos(t1 - t2));
        const V = -(m1 + m2) * gravity * l1 * Math.cos(t1) - m2 * gravity * l2 * Math.cos(t2);
        totalEnergy = T + V;

        // Compute angular spread across swarm
        if (n > 1) {
          let spread = 0;
          for (let i = 1; i < n; i++) {
            const diff = Math.abs(wrapAngle(theta2[i] - theta2[0]));
            if (diff > spread) spread = diff;
          }
          maxSpread = spread;
        } else {
          maxSpread = 0;
        }

        if (elapsed - lastReadoutTime >= 0.16) {
          lastReadoutTime = elapsed;
          host.setReadout('energy', totalEnergy.toFixed(1), 'yellow');
          host.setReadout('lyapunov', maxSpread.toFixed(3), maxSpread > 1.2 ? 'pink' : 'cyan');
          host.setReadout('flips', String(flipCounter), 'pink');
        }
      },

      render(_elapsed) {
        const ctx = host.ctx2d;
        if (!ctx || width <= 0 || height <= 0) return;

        ctx.fillStyle = '#050609';
        ctx.fillRect(0, 0, width, height);

        // Technical lab grid
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let gx = 48; gx < width; gx += 48) {
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, height);
        }
        for (let gy = 48; gy < height; gy += 48) {
          ctx.moveTo(0, gy);
          ctx.lineTo(width, gy);
        }
        ctx.stroke();

        const { px, py, l1Px, l2Px } = getPivotAndLengths();
        const cap = host.isPlus() ? MAX_PENDULUMS : STD_MAX_PENDULUMS;
        const n = Math.min(pendulumCount, cap);

        // Draw phosphor trails
        if (trails) {
          const trailSwarm = Math.min(n, STD_MAX_PENDULUMS);
          ctx.lineWidth = trailSwarm > 6 ? 1.25 : 2.1;
          for (let i = trailSwarm - 1; i >= 0; i--) {
            const cnt = trailCount[i];
            if (cnt < 2) continue;
            const base = i * TRAIL_LEN;
            const start = (trailHead[i] - cnt + TRAIL_LEN) % TRAIL_LEN;
            ctx.strokeStyle = i === 0 ? '#00f0ff' : SWARM_COLORS[i % MAX_PENDULUMS];
            ctx.globalAlpha = i === 0 ? 0.85 : 0.35;
            ctx.beginPath();
            for (let k = 0; k < cnt; k++) {
              const idx = base + ((start + k) % TRAIL_LEN);
              if (k === 0) ctx.moveTo(trailX[idx], trailY[idx]);
              else ctx.lineTo(trailX[idx], trailY[idx]);
            }
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
        }

        // Lyapunov 100-pendulum ribbon connecting tips across perturbation spectrum
        if (activeRegime === 'lyapunov' && n >= 4) {
          ctx.lineWidth = 2.2;
          for (let i = 0; i < n - 1; i++) {
            const ax = px + Math.sin(theta1[i]) * l1Px + Math.sin(theta2[i]) * l2Px;
            const ay = py + Math.cos(theta1[i]) * l1Px + Math.cos(theta2[i]) * l2Px;
            const bx = px + Math.sin(theta1[i + 1]) * l1Px + Math.sin(theta2[i + 1]) * l2Px;
            const by = py + Math.cos(theta1[i + 1]) * l1Px + Math.cos(theta2[i + 1]) * l2Px;
            ctx.strokeStyle = SWARM_COLORS[i % MAX_PENDULUMS];
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.stroke();
          }
        }

        // Draw pendulum arms & bobs
        const drawRodsCount = activeRegime === 'lyapunov' ? Math.min(n, 24) : Math.min(n, 16);
        for (let i = drawRodsCount - 1; i >= 0; i--) {
          const x1 = px + Math.sin(theta1[i]) * l1Px;
          const y1 = py + Math.cos(theta1[i]) * l1Px;
          const x2 = x1 + Math.sin(theta2[i]) * l2Px;
          const y2 = y1 + Math.cos(theta2[i]) * l2Px;
          const isPrimary = i === 0;

          if (showRods) {
            ctx.strokeStyle = isPrimary ? '#f4f4f5' : SWARM_COLORS[i % MAX_PENDULUMS];
            ctx.globalAlpha = isPrimary ? 0.95 : 0.28;
            ctx.lineWidth = isPrimary ? 2.6 : 1.1;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
          }

          ctx.globalAlpha = isPrimary ? 1 : 0.7;
          ctx.fillStyle = isPrimary ? '#ffe600' : SWARM_COLORS[i % MAX_PENDULUMS];
          ctx.beginPath();
          ctx.arc(x1, y1, isPrimary ? 6.5 : 2.6, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = isPrimary ? '#ff2a85' : SWARM_COLORS[i % MAX_PENDULUMS];
          ctx.beginPath();
          ctx.arc(x2, y2, isPrimary ? 8.5 : 3.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Pivot anchor
        ctx.fillStyle = '#050609';
        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(px, py, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Sonification / flip shock rings
        for (let r = 0; r < ringR.length; r++) {
          if (ringAlpha[r] <= 0.01) continue;
          ctx.strokeStyle = `rgba(255, 42, 133, ${ringAlpha[r].toFixed(2)})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(ringX[r], ringY[r], ringR[r], 0, Math.PI * 2);
          ctx.stroke();
        }

        // Plus Mode: Phase Space Poincaré Portrait panel
        if (activeRegime === 'phase') {
          const { bx, by, size } = getBasinRect();
          ctx.save();
          ctx.fillStyle = 'rgba(10, 12, 18, 0.92)';
          ctx.strokeStyle = '#00f0ff';
          ctx.lineWidth = 2;
          ctx.fillRect(bx, by, size, size);
          ctx.strokeRect(bx, by, size, size);

          // Axes
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(bx, by + size * 0.5);
          ctx.lineTo(bx + size, by + size * 0.5);
          ctx.moveTo(bx + size * 0.5, by);
          ctx.lineTo(bx + size * 0.5, by + size);
          ctx.stroke();

          // Phase trajectory (theta2 in [-pi, pi], omega2 in [-18, 18])
          if (phaseLen > 1) {
            ctx.strokeStyle = 'rgba(0, 240, 255, 0.72)';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            const start = (phaseHead - phaseLen + phaseT2.length) % phaseT2.length;
            let prevSx = 0;
            for (let k = 0; k < phaseLen; k++) {
              const idx = (start + k) % phaseT2.length;
              const sx = bx + ((phaseT2[idx] + Math.PI) / (Math.PI * 2)) * size;
              const sy = by + (0.5 - clampFinite(phaseW2[idx] / 36, -0.48, 0.48, 0)) * size;
              if (k === 0 || Math.abs(sx - prevSx) > size * 0.45) ctx.moveTo(sx, sy);
              else ctx.lineTo(sx, sy);
              prevSx = sx;
            }
            ctx.stroke();
          }

          // Poincaré section dots
          ctx.fillStyle = '#ffe600';
          for (let k = 0; k < poincareCount; k++) {
            const sx = bx + ((poincareT2[k] + Math.PI) / (Math.PI * 2)) * size;
            const sy = by + (0.5 - clampFinite(poincareW2[k] / 36, -0.48, 0.48, 0)) * size;
            ctx.fillRect(sx - 2, sy - 2, 4, 4);
          }

          ctx.fillStyle = '#a1a1aa';
          ctx.font = 'bold 11px monospace';
          ctx.fillText(
            host.locale === 'tr' ? 'POINCARÉ KESİTİ (θ₂, ω₂)' : 'POINCARÉ SECTION (θ₂, ω₂)',
            bx + 10,
            by + 18
          );
          ctx.restore();
        }

        // Plus Mode: Fractal Flip-Time Basin Map panel
        if (activeRegime === 'basin') {
          const { bx, by, size } = getBasinRect();
          ctx.save();
          ctx.fillStyle = '#090d18';
          ctx.fillRect(bx, by, size, size);
          if (basinAux) {
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(basinAux.canvas, bx, by, size, size);
          }
          ctx.strokeStyle = '#ff2a85';
          ctx.lineWidth = 2;
          ctx.strokeRect(bx, by, size, size);

          // Crosshair for current pendulum (theta1, theta2)
          const curX = bx + ((wrapAngle(theta1[0]) + Math.PI) / (Math.PI * 2)) * size;
          const curY = by + ((wrapAngle(theta2[0]) + Math.PI) / (Math.PI * 2)) * size;
          ctx.strokeStyle = '#ffe600';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(curX, curY, 6, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 11px monospace';
          const basinPct = Math.round((basinRowCursor / BASIN_RES) * 100);
          const basinTitle =
            host.locale === 'tr' ? `TAKLA HAVZASI (θ₁, θ₂) ${basinPct}%` : `FLIP-TIME BASIN (θ₁, θ₂) ${basinPct}%`;
          ctx.fillText(basinTitle, bx + 10, by + 18);
          ctx.restore();
        }

        // Subtle pointer grab highlight
        if (pointerSnapshot.inside && dragBob !== 0) {
          ctx.strokeStyle = '#ffe600';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.arc(pointerSnapshot.x, pointerSnapshot.y, 16, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      },

      dispose() {
        basinAux = null;
        basinImg = null;
        basinPixels32 = null;
      },
    };
  },
};

export default doublePendulumPlugin;
