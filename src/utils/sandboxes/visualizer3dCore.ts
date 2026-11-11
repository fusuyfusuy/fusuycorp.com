/**
 * Pure Functional Core for the 3D FFT Spectrum & Waterfall Audio Visualizer Sandbox.
 * - 3D isometric/cabinet waterfall perspective projection with depth scaling
 * - Stereo phase correlation and RMS / Peak dBFS metering
 * - Sample-accurate stereo acid synthesizer with Chamberlain 2-pole SVF filter
 * 
 * Zero DOM dependencies; 100% pure TypeScript operating on typed buffers.
 */

export interface ProjectedVertex {
  x: number;
  y: number;
  scale: number;
}

export interface StereoMetrics {
  correlation: number;
  rmsDb: number;
  peakDb: number;
}

export interface AcidSynthStepResult {
  left: Float32Array;
  right: Float32Array;
  noteHz: number;
}

/**
 * Projects a frequency bin vertex into 3D isometric/cabinet waterfall coordinates
 * with perspective depth recession and vertical amplitude displacement.
 */
export function projectWaterfallVertex(
  binNorm: number,
  ampNorm: number,
  depthNorm: number,
  width: number,
  height: number,
  tiltAngle = 0.62
): ProjectedVertex {
  const safeBin = Math.max(0, Math.min(1, Number.isFinite(binNorm) ? binNorm : 0.5));
  const safeAmp = Math.max(0, Math.min(1, Number.isFinite(ampNorm) ? ampNorm : 0));
  const depth = Math.max(0, Math.min(1, Number.isFinite(depthNorm) ? depthNorm : 0));
  const safeW = Number.isFinite(width) && width > 0 ? Math.min(1e7, width) : 0;
  const safeH = Number.isFinite(height) && height > 0 ? Math.min(1e7, height) : 0;
  const safeTilt = Number.isFinite(tiltAngle) ? Math.max(-Math.PI, Math.min(Math.PI, tiltAngle)) : 0.62;
  // Perspective foreshortening: objects further away scale down smoothly
  const scale = 1.0 / (1.0 + 1.25 * depth);

  // Centered frequency axis
  const span = safeW * 0.82;
  const x = safeW * 0.5 + (safeBin - 0.5) * span * scale;

  // Vertical baseline shifts upward and shrinks as it recedes into the background
  const depthOffsetY = depth * (safeH * 0.38 * Math.sin(safeTilt));
  const ampDisplacement = safeAmp * (safeH * 0.44) * scale;
  const y = safeH * 0.72 - depthOffsetY - ampDisplacement;

  return { x, y, scale };
}

/**
 * Computes stereo phase correlation in [-1, +1], RMS dBFS, and Peak dBFS across audio buffers.
 */
export function computeStereoMetrics(
  leftPcm: Float32Array,
  rightPcm: Float32Array
): StereoMetrics {
  const n = Math.min(leftPcm.length, rightPcm.length);
  if (n === 0) {
    return { correlation: 1.0, rmsDb: -96.0, peakDb: -96.0 };
  }

  let sumLR = 0.0;
  let sumLL = 0.0;
  let sumRR = 0.0;
  let maxPeak = 0.0;

  for (let i = 0; i < n; i++) {
    const rawL = leftPcm[i];
    const rawR = rightPcm[i];
    const l = Number.isFinite(rawL) ? Math.max(-1e6, Math.min(1e6, rawL)) : 0.0;
    const r = Number.isFinite(rawR) ? Math.max(-1e6, Math.min(1e6, rawR)) : 0.0;

    sumLR += l * r;
    sumLL += l * l;
    sumRR += r * r;

    const absL = Math.abs(l);
    const absR = Math.abs(r);
    if (absL > maxPeak) maxPeak = absL;
    if (absR > maxPeak) maxPeak = absR;
  }

  const denom = Math.sqrt(sumLL * sumRR);
  const correlation = denom > 1e-12 ? Math.max(-1.0, Math.min(1.0, sumLR / denom)) : 1.0;

  const rmsLinear = Math.sqrt((sumLL + sumRR) / (2.0 * n));
  const rmsDb = 20.0 * Math.log10(Math.max(1e-5, rmsLinear));
  const peakDb = 20.0 * Math.log10(Math.max(1e-5, maxPeak));

  return { correlation, rmsDb, peakDb };
}

/**
 * Pentatonic acid bassline note sequence in Hz.
 */
export const ACID_NOTE_SEQUENCE: readonly number[] = [
  110.00, // A2
  110.00, // A2
  220.00, // A3
  130.81, // C3
  164.81, // E3
  110.00, // A2
  146.83, // D3
  196.00, // G3
  110.00, // A2
  220.00, // A3
  293.66, // D4
  164.81, // E3
  130.81, // C3
  110.00, // A2
  98.00,  // G2
  123.47, // B2
];

/**
 * Synthesizes a sample-accurate stereo acid synth voice step with Chamberlain 2-pole SVF lowpass filter.
 */
export function synthesizeAcidDemoStep(
  stepIndex: number,
  sampleRate: number,
  stepDurationSec: number,
  cutoffNorm: number,
  resonanceNorm: number
): AcidSynthStepResult {
  const sr = Math.max(8000, Math.min(192000, Number.isFinite(sampleRate) && sampleRate > 0 ? sampleRate : 44100));
  const dur = Math.max(0.02, Math.min(10.0, Number.isFinite(stepDurationSec) && stepDurationSec > 0 ? stepDurationSec : 0.125));
  const numSamples = Math.max(1, Math.floor(sr * dur));

  const left = new Float32Array(numSamples);
  const right = new Float32Array(numSamples);

  const rawStep = Number.isFinite(stepIndex) ? Math.trunc(stepIndex) : 0;
  const step = ((rawStep % ACID_NOTE_SEQUENCE.length) + ACID_NOTE_SEQUENCE.length) % ACID_NOTE_SEQUENCE.length;
  const noteHz = ACID_NOTE_SEQUENCE[step];
  const safeCutoff = Math.max(0, Math.min(1, Number.isFinite(cutoffNorm) ? cutoffNorm : 0.5));
  const safeRes = Math.max(0, Math.min(0.98, Number.isFinite(resonanceNorm) ? resonanceNorm : 0.5));

  let phase = 0.0;
  const phaseInc = noteHz / sr;

  // 2-pole State Variable Filter state variables
  let lowL = 0.0, bandL = 0.0;
  let lowR = 0.0, bandR = 0.0;

  const qDamping = Math.max(0.08, 1.0 - safeRes * 0.90);
  const attackSamples = Math.max(1, Math.floor(sr * 0.004));
  const releaseSamples = Math.max(1, Math.floor(sr * 0.012));

  for (let i = 0; i < numSamples; i++) {
    const t = i / numSamples;
    // Exponential filter decay envelope
    const envDecay = Math.exp(-t * 4.2);
    // Smooth attack, exponential body decay, and exact-zero cosine release tail to prevent truncation clicks
    const attackEnv = i < attackSamples ? 0.5 * (1.0 - Math.cos(Math.PI * (i / attackSamples))) : 1.0;
    const rem = numSamples - 1 - i;
    const releaseEnv = rem < releaseSamples ? 0.5 * (1.0 - Math.cos(Math.PI * (rem / releaseSamples))) : 1.0;
    const envAmp = attackEnv * releaseEnv * Math.exp(-t * 2.8);

    // PolyBLEP bandlimited sawtooth oscillator + sub harmonic
    phase = (phase + phaseInc) % 1.0;
    let saw = 2.0 * phase - 1.0;
    if (phase < phaseInc) {
      const dt = phase / phaseInc;
      saw -= dt + dt - dt * dt - 1.0;
    } else if (phase > 1.0 - phaseInc) {
      const dt = (phase - 1.0) / phaseInc;
      saw -= dt * dt + dt + dt + 1.0;
    }
    const sub = Math.sin(Math.PI * 2.0 * (noteHz * 0.5) * (i / sr));
    const rawMono = 0.72 * saw + 0.28 * sub;

    // Resonant lowpass cutoff sweeps from 180 Hz to ~5500 Hz
    const curCutoff = 180.0 + (safeCutoff * 4600.0 + 800.0) * envDecay;
    const fCoeff = 2.0 * Math.sin((Math.PI * Math.min(sr * 0.44, curCutoff)) / (sr * 2.0));

    // 2x oversampled Chamberlain SVF step for numerical stability
    for (let os = 0; os < 2; os++) {
      // Left channel
      lowL += fCoeff * bandL;
      const highL = rawMono - lowL - qDamping * bandL;
      bandL += fCoeff * highL;

      // Right channel with subtle stereo widening harmonic detune
      const rawR = rawMono * 0.94 + 0.06 * Math.sin(phase * 4.0 * Math.PI);
      lowR += fCoeff * bandR;
      const highR = rawR - lowR - qDamping * bandR;
      bandR += fCoeff * highR;
    }

    // Soft saturation clipping via tanh
    left[i] = Math.tanh(lowL * 1.75) * envAmp * 0.75;
    right[i] = Math.tanh(lowR * 1.75) * envAmp * 0.75;
  }

  return { left, right, noteHz };
}
