/**
 * Greenroom Esoteric Lab — Discrete-Time Quantum Walk (`quantum-walk`).
 * - Aharonov-Davidovich-Zagury (1993) 1D & 2D Discrete-Time Quantum Walk using
 *   strictly unitary `Float64Array` complex-amplitude spinors (total probability `∑|ψ|² ≡ 1.0`).
 * - Coin operators: Hadamard (`H` / `H⊗H`), Grover (`Y` / 4×4 Grover diffusion), and
 *   phase-biased SU(2) rotation (`coinAngle`, `coinPhase`).
 * - Live 1D side-by-side comparison vs classical binomial random walk (`σ_Q ∝ t` vs `σ_C ∝ √t`),
 *   probability density + Argand complex phase wheel visualization.
 * - Interactive measurement/collapse click + stochastic phase-damping decoherence slider
 *   demonstrating the quantum-to-classical transition.
 * - Nyquist-clamped quantum-phase harmonic WebAudio via `host.audio` (`untrackNode` on `onended`).
 */

import { clampFinite, warnOnce } from '../engine/diagnostics.ts';
import type {
  CanvasSize,
  ControlSpec,
  ControlValue,
  PointerInput,
  SandboxHostApi,
  SandboxPlugin,
  SandboxPluginInstance,
} from '../engine/types.ts';

type DimensionMode = '1d' | '2d';
type CoinId = 'hadamard' | 'grover' | 'biased';

const VALID_DIMS = new Set<string>(['1d', '2d']);
const VALID_COINS = new Set<string>(['hadamard', 'grover', 'biased']);

const N1D = 161;
const CENTER_1D = Math.floor(N1D / 2);
const G2D = 45;
const CENTER_2D = Math.floor(G2D / 2);
const SITES_2D = G2D * G2D;
const INV_SQRT2 = Math.SQRT1_2;

const QUANTUM_SCALE_HZ = [196.0, 220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];

const QUANTUM_CONTROLS: readonly ControlSpec[] = [
  {
    kind: 'readout',
    id: 'telemetry',
    columns: 3,
    items: [
      { id: 'stepCount', label: { tr: 'ADIM (t)', en: 'STEP (t)' }, value: '0', tone: 'cyan' },
      { id: 'normVal', label: { tr: 'NORM ∑|ψ|²', en: 'NORM ∑|ψ|²' }, value: '1.000', tone: 'lime' },
      { id: 'spreadVal', label: { tr: 'YAYILIM σQ', en: 'SPREAD σQ' }, value: '0.00', tone: 'yellow' },
    ],
  },
  {
    kind: 'preset',
    id: 'dimension',
    label: { tr: 'UZAY BOYUTU', en: 'LATTICE DIMENSION' },
    activeId: '1d',
    columns: 2,
    options: [
      { id: '1d', label: { tr: '1D KUANTUM vs KLASİK', en: '1D QUANTUM vs CLASSICAL' } },
      { id: '2d', label: { tr: '2D SPINÖR KAFES', en: '2D SPINOR LATTICE' } },
    ],
  },
  {
    kind: 'select',
    id: 'coin',
    label: { tr: 'ÜNİTER PARA OPERATÖRÜ', en: 'UNITARY COIN OPERATOR' },
    value: 'hadamard',
    options: [
      { value: 'hadamard', label: { tr: 'Hadamard (H / H⊗H)', en: 'Hadamard (H / H⊗H)' } },
      { value: 'grover', label: { tr: 'Grover Difüzyon', en: 'Grover Diffusion' } },
      { value: 'biased', label: { tr: 'Faz Sapmalı SU(2)', en: 'Phase-Biased SU(2)' } },
    ],
  },
  {
    kind: 'slider',
    id: 'stepsPerSec',
    label: { tr: 'EVRİM HIZI', en: 'EVOLUTION RATE' },
    min: 1,
    max: 30,
    step: 1,
    value: 8,
    unit: 'Hz',
  },
  {
    kind: 'slider',
    id: 'decoherence',
    label: { tr: 'DEKOHERANS (FAZ GÜRÜLTÜSÜ)', en: 'DECOHERENCE (PHASE NOISE)' },
    min: 0,
    max: 1,
    step: 0.02,
    value: 0,
    precision: 2,
  },
  {
    kind: 'slider',
    id: 'coinAngle',
    label: { tr: 'SU(2) AÇISI (θ)', en: 'SU(2) ANGLE (θ)' },
    min: 0.05,
    max: 1.52,
    step: 0.02,
    value: 0.79,
    precision: 2,
    unit: 'rad',
  },
  {
    kind: 'slider',
    id: 'coinPhase',
    label: { tr: 'FAZ SAPMASI (φ)', en: 'PHASE BIAS (φ)' },
    min: -3.14,
    max: 3.14,
    step: 0.05,
    value: 0,
    precision: 2,
    unit: 'rad',
  },
  {
    kind: 'toggle',
    id: 'showClassical',
    label: { tr: 'KLASİK BİNOM KARŞILAŞTIR', en: 'CLASSICAL OVERLAY' },
    value: true,
    onLabel: { tr: 'AÇIK', en: 'ON' },
    offLabel: { tr: 'GİZLE', en: 'HIDE' },
  },
  {
    kind: 'button',
    id: 'measureNow',
    label: { tr: '👁 PROJEKTİF ÖLÇÜM (ÇÖKÜŞ)', en: '👁 PROJECTIVE MEASURE' },
    variant: 'accent',
  },
];

function phaseToHsl(phaseRad: number, lightness = 56): string {
  const deg = (((phaseRad * 180) / Math.PI) % 360 + 360) % 360;
  return `hsl(${deg.toFixed(0)}, 92%, ${lightness}%)`;
}

function createQuantumWalkInstance(host: SandboxHostApi): SandboxPluginInstance {
  let dim: DimensionMode = '1d';
  let coin: CoinId = 'hadamard';
  let stepsPerSec = 8;
  let decoherence = 0;
  let coinAngle = Math.PI * 0.25;
  let coinPhase = 0;
  let showClassical = true;

  // 1D complex spinor arrays (Float64Array for machine-precision unitarity)
  const upRe = new Float64Array(N1D);
  const upIm = new Float64Array(N1D);
  const dnRe = new Float64Array(N1D);
  const dnIm = new Float64Array(N1D);
  const nextUpRe = new Float64Array(N1D);
  const nextUpIm = new Float64Array(N1D);
  const nextDnRe = new Float64Array(N1D);
  const nextDnIm = new Float64Array(N1D);
  const prob1D = new Float64Array(N1D);
  const classical = new Float64Array(N1D);
  const nextClassical = new Float64Array(N1D);

  // 2D complex 4-spinor arrays (dirs: 0=U, 1=D, 2=L, 3=R)
  const psi2Re = new Float64Array(SITES_2D * 4);
  const psi2Im = new Float64Array(SITES_2D * 4);
  const nxt2Re = new Float64Array(SITES_2D * 4);
  const nxt2Im = new Float64Array(SITES_2D * 4);
  const prob2D = new Float64Array(SITES_2D);

  // Hoisted zero-GC scratch arrays for step2D coin/decoherence transforms
  const step2TmpRe = new Float64Array(4);
  const step2TmpIm = new Float64Array(4);
  const step2MidRe = new Float64Array(4);
  const step2MidIm = new Float64Array(4);
  const step2DecRe = new Float64Array(4);
  const step2DecIm = new Float64Array(4);

  let stepCount = 0;
  let totalNorm = 1.0;
  let sigmaQ = 0;
  let sigmaC = 0;
  let meanPhase = 0;
  let stepAccum = 0;
  let audioCooldown = 0;
  let readoutAccum = 0;

  // Visual collapse flash ring
  let collapseX = 0;
  let collapseY = 0;
  let collapseFlash = 0;

  let viewW = 0;
  let viewH = 0;

  function playQuantumChord(spreadNorm: number, phaseRad: number, isCollapse: boolean): void {
    if (audioCooldown > 0 || host.audio.isMuted || host.audio.isDisposed) return;
    const ctx = host.audio.ctx;
    const master = host.audio.masterGain;
    if (!ctx || !master || ctx.state !== 'running') return;

    audioCooldown = isCollapse ? 0.08 : 0.16;
    const idx = Math.min(
      QUANTUM_SCALE_HZ.length - 1,
      Math.max(0, Math.floor(clampFinite(spreadNorm, 0, 1, 0.3) * QUANTUM_SCALE_HZ.length))
    );
    const detuneFactor = 1 + 0.06 * Math.sin(phaseRad);
    const baseFreq = host.audio.clampFreq(QUANTUM_SCALE_HZ[idx] * detuneFactor, 80);

    const freqs = isCollapse ? [baseFreq, host.audio.clampFreq(baseFreq * 1.5, 80)] : [baseFreq];
    const now = ctx.currentTime;
    const dur = isCollapse ? 0.32 : 0.12;

    for (let i = 0; i < freqs.length; i++) {
      const osc = host.audio.createOscillator(isCollapse ? 'triangle' : 'sine', freqs[i]);
      if (!osc) continue;
      const gain = host.audio.trackNode(ctx.createGain());
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(isCollapse ? 0.1 : 0.045, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(gain);
      gain.connect(master);

      osc.onended = () => {
        osc.onended = null;
        host.audio.untrackNode(osc);
        host.audio.untrackNode(gain);
        try {
          osc.disconnect();
          gain.disconnect();
        } catch (err) {
          warnOnce('quantum-walk:audio-disconnect', 'Error disconnecting quantum walk audio nodes', err);
        }
      };

      osc.start(now);
      osc.stop(now + dur + 0.02);
    }
  }

  function seed1D(centerIdx = CENTER_1D): void {
    upRe.fill(0);
    upIm.fill(0);
    dnRe.fill(0);
    dnIm.fill(0);
    classical.fill(0);

    const c = Math.max(0, Math.min(N1D - 1, centerIdx));
    // Symmetric Hadamard initial state: (|↑> + i|↓>) / sqrt(2)
    upRe[c] = INV_SQRT2;
    dnIm[c] = INV_SQRT2;
    classical[c] = 1.0;

    stepCount = 0;
    computeObservables1D();
  }

  function seed2D(cx = CENTER_2D, cy = CENTER_2D): void {
    psi2Re.fill(0);
    psi2Im.fill(0);
    const sx = Math.max(0, Math.min(G2D - 1, cx));
    const sy = Math.max(0, Math.min(G2D - 1, cy));
    const base = (sy * G2D + sx) * 4;
    // Balanced 4-coin initial state (|U> - |D> - |L> + |R>) / 2 (symmetric under Grover & H⊗H)
    psi2Re[base + 0] = 0.5;
    psi2Re[base + 1] = -0.5;
    psi2Re[base + 2] = -0.5;
    psi2Re[base + 3] = 0.5;

    stepCount = 0;
    computeObservables2D();
  }

  function renormalize1D(): void {
    let sum = 0;
    for (let i = 0; i < N1D; i++) {
      sum += upRe[i] * upRe[i] + upIm[i] * upIm[i] + dnRe[i] * dnRe[i] + dnIm[i] * dnIm[i];
    }
    if (!Number.isFinite(sum) || sum <= 1e-15) {
      seed1D(CENTER_1D);
      return;
    }
    const inv = 1 / Math.sqrt(sum);
    for (let i = 0; i < N1D; i++) {
      upRe[i] *= inv;
      upIm[i] *= inv;
      dnRe[i] *= inv;
      dnIm[i] *= inv;
    }
  }

  function renormalize2D(): void {
    let sum = 0;
    for (let i = 0; i < psi2Re.length; i++) {
      sum += psi2Re[i] * psi2Re[i] + psi2Im[i] * psi2Im[i];
    }
    if (!Number.isFinite(sum) || sum <= 1e-15) {
      seed2D(CENTER_2D, CENTER_2D);
      return;
    }
    const inv = 1 / Math.sqrt(sum);
    for (let i = 0; i < psi2Re.length; i++) {
      psi2Re[i] *= inv;
      psi2Im[i] *= inv;
    }
  }

  function computeObservables1D(): void {
    let norm = 0;
    let meanX = 0;
    let meanX2 = 0;
    let cMeanX = 0;
    let cMeanX2 = 0;
    let sumRe = 0;
    let sumIm = 0;

    for (let i = 0; i < N1D; i++) {
      const p = upRe[i] * upRe[i] + upIm[i] * upIm[i] + dnRe[i] * dnRe[i] + dnIm[i] * dnIm[i];
      prob1D[i] = p;
      norm += p;
      const x = i - CENTER_1D;
      meanX += x * p;
      meanX2 += x * x * p;
      const cp = classical[i];
      cMeanX += x * cp;
      cMeanX2 += x * x * cp;
      sumRe += upRe[i] + dnRe[i];
      sumIm += upIm[i] + dnIm[i];
    }

    totalNorm = norm;
    sigmaQ = Math.sqrt(Math.max(0, meanX2 - meanX * meanX));
    sigmaC = Math.sqrt(Math.max(0, cMeanX2 - cMeanX * cMeanX));
    meanPhase = Math.atan2(sumIm, sumRe);
  }

  function computeObservables2D(): void {
    let norm = 0;
    let sumX = 0;
    let sumY = 0;
    let sumRe = 0;
    let sumIm = 0;

    for (let y = 0; y < G2D; y++) {
      const row = y * G2D;
      for (let x = 0; x < G2D; x++) {
        const idx = row + x;
        const b = idx * 4;
        let p = 0;
        for (let k = 0; k < 4; k++) {
          const re = psi2Re[b + k];
          const im = psi2Im[b + k];
          p += re * re + im * im;
          sumRe += re;
          sumIm += im;
        }
        prob2D[idx] = p;
        norm += p;
        sumX += x * p;
        sumY += y * p;
      }
    }

    let var2D = 0;
    if (norm > 0) {
      const invNorm = 1 / norm;
      const meanX = sumX * invNorm;
      const meanY = sumY * invNorm;
      for (let y = 0; y < G2D; y++) {
        const dy = y - meanY;
        const dy2 = dy * dy;
        const row = y * G2D;
        for (let x = 0; x < G2D; x++) {
          const p = prob2D[row + x];
          if (p > 0) {
            const dx = x - meanX;
            var2D += (dx * dx + dy2) * p;
          }
        }
      }
      var2D *= invNorm;
    }

    totalNorm = norm;
    sigmaQ = Math.sqrt(Math.max(0, var2D));
    sigmaC = Math.sqrt(stepCount);
    meanPhase = Math.atan2(sumIm, sumRe);
  }

  function step1D(): void {
    nextUpRe.fill(0);
    nextUpIm.fill(0);
    nextDnRe.fill(0);
    nextDnIm.fill(0);
    nextClassical.fill(0);

    const cTh = Math.cos(coinAngle);
    const sTh = Math.sin(coinAngle);
    const cPh = Math.cos(coinPhase);
    const sPh = Math.sin(coinPhase);

    for (let i = 0; i < N1D; i++) {
      // Classical binomial random walk step (periodic boundary)
      const cp = classical[i];
      if (cp > 0) {
        nextClassical[(i - 1 + N1D) % N1D] += cp * 0.5;
        nextClassical[(i + 1) % N1D] += cp * 0.5;
      }

      let aRe = upRe[i];
      let aIm = upIm[i];
      let bRe = dnRe[i];
      let bIm = dnIm[i];
      if (aRe === 0 && aIm === 0 && bRe === 0 && bIm === 0) continue;

      // Stochastic phase damping decoherence (strictly norm-preserving random unit phase per spinor)
      if (decoherence > 0.001) {
        const phi1 = (Math.random() * 2 - 1) * Math.PI * decoherence;
        const phi2 = (Math.random() * 2 - 1) * Math.PI * decoherence;
        const c1 = Math.cos(phi1);
        const s1 = Math.sin(phi1);
        const c2 = Math.cos(phi2);
        const s2 = Math.sin(phi2);
        const naRe = aRe * c1 - aIm * s1;
        const naIm = aRe * s1 + aIm * c1;
        const nbRe = bRe * c2 - bIm * s2;
        const nbIm = bRe * s2 + bIm * c2;
        aRe = naRe;
        aIm = naIm;
        bRe = nbRe;
        bIm = nbIm;
      }

      let outUpRe = 0;
      let outUpIm = 0;
      let outDnRe = 0;
      let outDnIm = 0;

      if (coin === 'hadamard') {
        outUpRe = (aRe + bRe) * INV_SQRT2;
        outUpIm = (aIm + bIm) * INV_SQRT2;
        outDnRe = (aRe - bRe) * INV_SQRT2;
        outDnIm = (aIm - bIm) * INV_SQRT2;
      } else if (coin === 'grover') {
        // Balanced symmetric Y coin: (1/sqrt2) * [[1, i], [i, 1]]
        outUpRe = (aRe - bIm) * INV_SQRT2;
        outUpIm = (aIm + bRe) * INV_SQRT2;
        outDnRe = (-aIm + bRe) * INV_SQRT2;
        outDnIm = (aRe + bIm) * INV_SQRT2;
      } else {
        // Unitary SU(2) coin: [[cos θ, e^{iφ} sin θ], [e^{-iφ} sin θ, -cos θ]]
        const ebRe = cPh * bRe - sPh * bIm;
        const ebIm = cPh * bIm + sPh * bRe;
        const eaRe = cPh * aRe + sPh * aIm;
        const eaIm = cPh * aIm - sPh * aRe;
        outUpRe = cTh * aRe + sTh * ebRe;
        outUpIm = cTh * aIm + sTh * ebIm;
        outDnRe = sTh * eaRe - cTh * bRe;
        outDnIm = sTh * eaIm - cTh * bIm;
      }

      // Conditional shift operator: |↑> shifts left, |↓> shifts right (periodic torus)
      const leftIdx = (i - 1 + N1D) % N1D;
      const rightIdx = (i + 1) % N1D;
      nextUpRe[leftIdx] += outUpRe;
      nextUpIm[leftIdx] += outUpIm;
      nextDnRe[rightIdx] += outDnRe;
      nextDnIm[rightIdx] += outDnIm;
    }

    upRe.set(nextUpRe);
    upIm.set(nextUpIm);
    dnRe.set(nextDnRe);
    dnIm.set(nextDnIm);
    classical.set(nextClassical);

    stepCount++;
    if (stepCount % 32 === 0) renormalize1D();
    computeObservables1D();
  }

  function mixPairInto(
    ar: number,
    ai: number,
    br: number,
    bi: number,
    cTh: number,
    sTh: number,
    cPh: number,
    sPh: number,
    outRe: Float64Array,
    outIm: Float64Array,
    idxA: number,
    idxB: number
  ): void {
    const ebR = cPh * br - sPh * bi;
    const ebI = cPh * bi + sPh * br;
    const eaR = cPh * ar + sPh * ai;
    const eaI = cPh * ai - sPh * ar;
    outRe[idxA] = cTh * ar + sTh * ebR;
    outIm[idxA] = cTh * ai + sTh * ebI;
    outRe[idxB] = sTh * eaR - cTh * br;
    outIm[idxB] = sTh * eaI - cTh * bi;
  }

  function step2D(): void {
    nxt2Re.fill(0);
    nxt2Im.fill(0);

    const cTh = Math.cos(coinAngle);
    const sTh = Math.sin(coinAngle);
    const cPh = Math.cos(coinPhase);
    const sPh = Math.sin(coinPhase);

    for (let y = 0; y < G2D; y++) {
      for (let x = 0; x < G2D; x++) {
        const b = (y * G2D + x) * 4;
        let r0 = psi2Re[b];
        let i0 = psi2Im[b];
        let r1 = psi2Re[b + 1];
        let i1 = psi2Im[b + 1];
        let r2 = psi2Re[b + 2];
        let i2 = psi2Im[b + 2];
        let r3 = psi2Re[b + 3];
        let i3 = psi2Im[b + 3];

        if (r0 === 0 && i0 === 0 && r1 === 0 && i1 === 0 && r2 === 0 && i2 === 0 && r3 === 0 && i3 === 0) {
          continue;
        }

        if (decoherence > 0.001) {
          step2DecRe[0] = r0;
          step2DecRe[1] = r1;
          step2DecRe[2] = r2;
          step2DecRe[3] = r3;
          step2DecIm[0] = i0;
          step2DecIm[1] = i1;
          step2DecIm[2] = i2;
          step2DecIm[3] = i3;
          for (let k = 0; k < 4; k++) {
            const ph = (Math.random() * 2 - 1) * Math.PI * decoherence;
            const c = Math.cos(ph);
            const s = Math.sin(ph);
            const ar = step2DecRe[k];
            const ai = step2DecIm[k];
            step2DecRe[k] = ar * c - ai * s;
            step2DecIm[k] = ar * s + ai * c;
          }
          r0 = step2DecRe[0];
          r1 = step2DecRe[1];
          r2 = step2DecRe[2];
          r3 = step2DecRe[3];
          i0 = step2DecIm[0];
          i1 = step2DecIm[1];
          i2 = step2DecIm[2];
          i3 = step2DecIm[3];
        }

        if (coin === 'grover') {
          // 4x4 Grover diffusion: G_{jk} = 0.5 - delta_{jk}
          const avgRe = 0.5 * (r0 + r1 + r2 + r3);
          const avgIm = 0.5 * (i0 + i1 + i2 + i3);
          step2TmpRe[0] = avgRe - r0;
          step2TmpIm[0] = avgIm - i0;
          step2TmpRe[1] = avgRe - r1;
          step2TmpIm[1] = avgIm - i1;
          step2TmpRe[2] = avgRe - r2;
          step2TmpIm[2] = avgIm - i2;
          step2TmpRe[3] = avgRe - r3;
          step2TmpIm[3] = avgIm - i3;
        } else if (coin === 'hadamard') {
          // 4x4 Tensor Hadamard H ⊗ H
          step2TmpRe[0] = 0.5 * (r0 + r1 + r2 + r3);
          step2TmpIm[0] = 0.5 * (i0 + i1 + i2 + i3);
          step2TmpRe[1] = 0.5 * (r0 - r1 + r2 - r3);
          step2TmpIm[1] = 0.5 * (i0 - i1 + i2 - i3);
          step2TmpRe[2] = 0.5 * (r0 + r1 - r2 - r3);
          step2TmpIm[2] = 0.5 * (i0 + i1 - i2 - i3);
          step2TmpRe[3] = 0.5 * (r0 - r1 - r2 + r3);
          step2TmpIm[3] = 0.5 * (i0 - i1 - i2 + i3);
        } else {
          // Unitary SU(2) ⊗ SU(2) via two sequential 2x2 rotations (exact unitary!)
          mixPairInto(r0, i0, r1, i1, cTh, sTh, cPh, sPh, step2MidRe, step2MidIm, 0, 1);
          mixPairInto(r2, i2, r3, i3, cTh, sTh, cPh, sPh, step2MidRe, step2MidIm, 2, 3);
          mixPairInto(step2MidRe[0], step2MidIm[0], step2MidRe[2], step2MidIm[2], cTh, sTh, cPh, sPh, step2TmpRe, step2TmpIm, 0, 2);
          mixPairInto(step2MidRe[1], step2MidIm[1], step2MidRe[3], step2MidIm[3], cTh, sTh, cPh, sPh, step2TmpRe, step2TmpIm, 1, 3);
        }

        // Shift: 0=Up (y-1), 1=Down (y+1), 2=Left (x-1), 3=Right (x+1)
        const upIdx = (((y - 1 + G2D) % G2D) * G2D + x) * 4 + 0;
        const dnIdx = (((y + 1) % G2D) * G2D + x) * 4 + 1;
        const ltIdx = (y * G2D + ((x - 1 + G2D) % G2D)) * 4 + 2;
        const rtIdx = (y * G2D + ((x + 1) % G2D)) * 4 + 3;

        nxt2Re[upIdx] += step2TmpRe[0];
        nxt2Im[upIdx] += step2TmpIm[0];
        nxt2Re[dnIdx] += step2TmpRe[1];
        nxt2Im[dnIdx] += step2TmpIm[1];
        nxt2Re[ltIdx] += step2TmpRe[2];
        nxt2Im[ltIdx] += step2TmpIm[2];
        nxt2Re[rtIdx] += step2TmpRe[3];
        nxt2Im[rtIdx] += step2TmpIm[3];
      }
    }

    psi2Re.set(nxt2Re);
    psi2Im.set(nxt2Im);
    stepCount++;
    if (stepCount % 24 === 0) renormalize2D();
    computeObservables2D();
  }

  function performBornMeasurement(): void {
    const r = Math.random();
    let acc = 0;
    if (dim === '1d') {
      let chosen = CENTER_1D;
      for (let i = 0; i < N1D; i++) {
        acc += prob1D[i];
        if (r <= acc) {
          chosen = i;
          break;
        }
      }
      seed1D(chosen);
      collapseX = ((chosen + 0.5) / N1D) * viewW;
      collapseY = viewH * 0.4;
      collapseFlash = 1.0;
    } else {
      let chosen = CENTER_2D * G2D + CENTER_2D;
      for (let i = 0; i < SITES_2D; i++) {
        acc += prob2D[i];
        if (r <= acc) {
          chosen = i;
          break;
        }
      }
      const cx = chosen % G2D;
      const cy = Math.floor(chosen / G2D);
      seed2D(cx, cy);
      const gridPx = Math.min(viewW, viewH) * 0.84;
      const ox = (viewW - gridPx) * 0.5;
      const oy = (viewH - gridPx) * 0.5;
      collapseX = ox + ((cx + 0.5) / G2D) * gridPx;
      collapseY = oy + ((cy + 0.5) / G2D) * gridPx;
      collapseFlash = 1.0;
    }
    playQuantumChord(0.65, meanPhase, true);
    syncReadouts();
  }

  function syncReadouts(): void {
    host.setReadout('stepCount', String(stepCount), 'cyan');
    host.setReadout('normVal', totalNorm.toFixed(3), 'lime');
    host.setReadout(
      'spreadVal',
      dim === '1d' && showClassical ? `${sigmaQ.toFixed(1)} / ${sigmaC.toFixed(1)}` : sigmaQ.toFixed(2),
      'yellow'
    );
    host.setStatus(
      decoherence > 0.05
        ? host.locale === 'tr'
          ? `DEKOHERAN (${Math.round(decoherence * 100)}%)`
          : `DECOHERENT (${Math.round(decoherence * 100)}%)`
        : host.locale === 'tr'
          ? 'ÜNİTER EVRİM'
          : 'UNITARY COHERENT',
      decoherence > 0.05 ? 'yellow' : 'cyan'
    );
  }

  function render1D(ctx: CanvasRenderingContext2D): void {
    const padX = 28;
    const topY = 26;
    const probH = Math.max(80, viewH * 0.54);
    const baseY = topY + probH;
    const plotW = Math.max(80, viewW - padX * 2);

    // Subtle probability grid lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = topY + (probH * i) / 4;
      ctx.beginPath();
      ctx.moveTo(padX, y);
      ctx.lineTo(padX + plotW, y);
      ctx.stroke();
    }

    let maxP = 0.02;
    for (let i = 0; i < N1D; i++) {
      if (prob1D[i] > maxP) maxP = prob1D[i];
      if (showClassical && classical[i] > maxP) maxP = classical[i];
    }

    const barW = plotW / N1D;
    // Quantum probability density bars colored by complex phase arg(psi_up + psi_dn)
    for (let i = 0; i < N1D; i++) {
      const p = prob1D[i];
      if (p < 1e-6) continue;
      const h = (p / maxP) * (probH - 12);
      const x = padX + i * barW;
      const phase = Math.atan2(upIm[i] + dnIm[i], upRe[i] + dnRe[i]);
      ctx.fillStyle = phaseToHsl(phase, 58);
      ctx.fillRect(x, baseY - h, Math.max(1.5, barW - 0.5), h);
    }

    // Classical binomial random walk envelope overlay
    if (showClassical) {
      ctx.beginPath();
      for (let i = 0; i < N1D; i++) {
        const x = padX + (i + 0.5) * barW;
        const y = baseY - (classical[i] / maxP) * (probH - 12);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = '#ffe600';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Lower panel: real/imag spinor waveform + Argand phase wheel
    const lowerTop = baseY + 24;
    const lowerH = Math.max(60, viewH - lowerTop - 18);
    const wheelR = Math.max(24, Math.min(54, lowerH * 0.42));
    const wheelCx = viewW - padX - wheelR - 8;
    const wheelCy = lowerTop + lowerH * 0.5;
    const waveW = Math.max(80, wheelCx - wheelR - padX - 20);
    const waveMidY = lowerTop + lowerH * 0.5;

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.beginPath();
    ctx.moveTo(padX, waveMidY);
    ctx.lineTo(padX + waveW, waveMidY);
    ctx.stroke();

    // Real component ribbon (cyan)
    ctx.beginPath();
    const scaleAmp = lowerH * 0.42 / Math.max(0.15, Math.sqrt(maxP));
    for (let i = 0; i < N1D; i++) {
      const x = padX + (i / (N1D - 1)) * waveW;
      const y = waveMidY - (upRe[i] + dnRe[i]) * scaleAmp;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Imaginary component ribbon (magenta)
    ctx.beginPath();
    for (let i = 0; i < N1D; i++) {
      const x = padX + (i / (N1D - 1)) * waveW;
      const y = waveMidY - (upIm[i] + dnIm[i]) * scaleAmp;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = '#ff2a85';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Argand Complex Phase Wheel
    drawPhaseWheel(ctx, wheelCx, wheelCy, wheelR);

    // Legend labels
    ctx.font = '700 10px "JetBrains Mono", ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#00f0ff';
    ctx.fillText('Re(ψ)', padX, lowerTop + 10);
    ctx.fillStyle = '#ff2a85';
    ctx.fillText('Im(ψ)', padX + 46, lowerTop + 10);
    if (showClassical) {
      ctx.fillStyle = '#ffe600';
      ctx.fillText(
        host.locale === 'tr'
          ? `--- KLASİK BİNOM (σC=${sigmaC.toFixed(1)}) vs KUANTUM (σQ=${sigmaQ.toFixed(1)})`
          : `--- CLASSICAL BINOMIAL (σC=${sigmaC.toFixed(1)}) vs QUANTUM (σQ=${sigmaQ.toFixed(1)})`,
        padX,
        topY - 8
      );
    }
  }

  function render2D(ctx: CanvasRenderingContext2D): void {
    const gridPx = Math.max(80, Math.min(viewW, viewH) * 0.84);
    const ox = (viewW - gridPx) * 0.5;
    const oy = (viewH - gridPx) * 0.5;
    const cell = gridPx / G2D;

    let maxP = 0.005;
    for (let i = 0; i < SITES_2D; i++) {
      if (prob2D[i] > maxP) maxP = prob2D[i];
    }

    ctx.strokeStyle = 'rgba(0, 240, 255, 0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(ox - 1, oy - 1, gridPx + 2, gridPx + 2);

    for (let y = 0; y < G2D; y++) {
      for (let x = 0; x < G2D; x++) {
        const idx = y * G2D + x;
        const p = prob2D[idx];
        if (p < maxP * 0.004) continue;
        const b = idx * 4;
        const sumR = psi2Re[b] + psi2Re[b + 1] + psi2Re[b + 2] + psi2Re[b + 3];
        const sumI = psi2Im[b] + psi2Im[b + 1] + psi2Im[b + 2] + psi2Im[b + 3];
        const phase = Math.atan2(sumI, sumR);
        const intensity = Math.pow(Math.min(1, p / maxP), 0.55);
        ctx.fillStyle = phaseToHsl(phase, 18 + intensity * 56);
        ctx.fillRect(ox + x * cell, oy + y * cell, cell + 0.5, cell + 0.5);
      }
    }

    // Corner Argand phase wheel
    drawPhaseWheel(ctx, viewW - 56, viewH - 56, 32);
  }

  function drawPhaseWheel(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
    const segs = 36;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, a0, a1);
      ctx.strokeStyle = phaseToHsl(a0, 58);
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    // Mean phase phasor arrow
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(meanPhase) * (r - 6), cy + Math.sin(meanPhase) * (r - 6));
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#00f0ff';
    ctx.beginPath();
    ctx.arc(cx, cy, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  seed1D(CENTER_1D);
  syncReadouts();

  return {
    resize(size: CanvasSize) {
      viewW = size.width;
      viewH = size.height;
    },

    update(dt: number) {
      const safeDt = clampFinite(dt, 0, 0.1, 1 / 60);
      audioCooldown = Math.max(0, audioCooldown - safeDt);
      collapseFlash = Math.max(0, collapseFlash - safeDt * 2.2);

      stepAccum += safeDt * stepsPerSec;
      const nSteps = Math.min(6, Math.floor(stepAccum));
      if (nSteps > 0) {
        stepAccum -= nSteps;
        for (let i = 0; i < nSteps; i++) {
          if (dim === '1d') step1D();
          else step2D();
        }
        playQuantumChord(Math.min(1, sigmaQ / 35), meanPhase, false);
      }

      readoutAccum += safeDt;
      if (readoutAccum >= 0.1) {
        readoutAccum = 0;
        syncReadouts();
      }
    },

    render() {
      const ctx = host.ctx2d;
      if (!ctx || viewW <= 0 || viewH <= 0) return;

      ctx.fillStyle = '#05080f';
      ctx.fillRect(0, 0, viewW, viewH);

      if (dim === '1d') render1D(ctx);
      else render2D(ctx);

      if (collapseFlash > 0.01) {
        ctx.save();
        ctx.strokeStyle = `rgba(255, 230, 0, ${collapseFlash.toFixed(3)})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(collapseX, collapseY, (1 - collapseFlash) * 72 + 8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    },

    onControl(id: string, value: ControlValue) {
      if (id === 'coin' && typeof value === 'string' && VALID_COINS.has(value)) {
        coin = value as CoinId;
        if (dim === '1d') seed1D(CENTER_1D);
        else seed2D(CENTER_2D, CENTER_2D);
        syncReadouts();
      } else if (id === 'stepsPerSec') {
        stepsPerSec = clampFinite(value, 1, 30, stepsPerSec);
      } else if (id === 'decoherence') {
        decoherence = clampFinite(value, 0, 1, decoherence);
        syncReadouts();
      } else if (id === 'coinAngle') {
        coinAngle = clampFinite(value, 0.05, 1.52, coinAngle);
      } else if (id === 'coinPhase') {
        coinPhase = clampFinite(value, -Math.PI, Math.PI, coinPhase);
      } else if (id === 'showClassical') {
        showClassical = Boolean(value);
      }
    },

    onPreset(controlId: string, presetId: string) {
      if (controlId === 'dimension' && VALID_DIMS.has(presetId)) {
        dim = presetId as DimensionMode;
        host.setActivePreset('dimension', dim);
        if (dim === '1d') seed1D(CENTER_1D);
        else seed2D(CENTER_2D, CENTER_2D);
        syncReadouts();
      }
    },

    onAction(id: string) {
      if (id === 'measureNow') {
        void host.audio.unlock();
        performBornMeasurement();
      }
    },

    onReset() {
      decoherence = 0;
      coinAngle = Math.PI * 0.25;
      coinPhase = 0;
      host.setParam('decoherence', decoherence);
      host.setParam('coinAngle', Number(coinAngle.toFixed(2)));
      host.setParam('coinPhase', 0);
      if (dim === '1d') seed1D(CENTER_1D);
      else seed2D(CENTER_2D, CENTER_2D);
      syncReadouts();
    },

    onPointerDown(pointer: PointerInput) {
      void host.audio.unlock();
      if (viewW <= 0 || viewH <= 0) return;

      if (dim === '1d') {
        const padX = 28;
        const plotW = Math.max(80, viewW - padX * 2);
        const site = Math.max(0, Math.min(N1D - 1, Math.floor(((pointer.x - padX) / plotW) * N1D)));
        seed1D(site);
        collapseX = pointer.x;
        collapseY = pointer.y;
        collapseFlash = 1.0;
      } else {
        const gridPx = Math.max(80, Math.min(viewW, viewH) * 0.84);
        const ox = (viewW - gridPx) * 0.5;
        const oy = (viewH - gridPx) * 0.5;
        const gx = Math.max(0, Math.min(G2D - 1, Math.floor(((pointer.x - ox) / gridPx) * G2D)));
        const gy = Math.max(0, Math.min(G2D - 1, Math.floor(((pointer.y - oy) / gridPx) * G2D)));
        seed2D(gx, gy);
        collapseX = pointer.x;
        collapseY = pointer.y;
        collapseFlash = 1.0;
      }

      playQuantumChord(0.75, meanPhase, true);
      syncReadouts();
    },

    dispose() {
      // Zero external handles; AudioKit disposes all tracked nodes automatically.
    },
  };
}

const quantumWalkPlugin: SandboxPlugin = {
  slug: 'quantum-walk',
  backend: 'canvas2d',
  hudTitle: { tr: 'AYRIK ZAMANLI KUANTUM YÜRÜYÜŞÜ', en: 'DISCRETE-TIME QUANTUM WALK' },
  tip: {
    tr: 'Tıkla: dalga fonksiyonunu o konuma çökert · Dekoheransı artırıp klasik Gauss geçişini izle',
    en: 'Click: collapse wavefunction to site · Raise decoherence to witness quantum-to-classical transition',
  },
  accentColor: '#00f0ff',
  controls: QUANTUM_CONTROLS,
  context2dOptions: { alpha: false },
  maxDpr: 2,
  showTransport: true,
  showAudioToggle: true,
  cursor: 'crosshair',
  create: createQuantumWalkInstance,
};

export default quantumWalkPlugin;
