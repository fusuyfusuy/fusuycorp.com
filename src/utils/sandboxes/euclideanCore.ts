/**
 * Pure Functional Core for the Euclidean Polyrhythm Wheel Sandbox.
 * - Bjorklund Necklace Algorithm E(k, n, rot) operating on Uint8Array
 * - Offline Sample-Accurate Multi-Kit PCM Synthesizer (Float32Array)
 *   - 808: Punchy analog drum synthesis + 2-pole SVF acid bass (zero white-noise hiss)
 *   - fm: 2-Operator Chowning FM percussive & DX bass synthesis
 *   - marimba: Euler-Bernoulli modal bar resonators (100% pitched acoustic modes)
 *   - synth: Polyrhythmic harmonic chord pluck arpeggiator
 */

export type EuclideanVoiceType = 'KICK' | 'SNARE' | 'HIHAT' | 'BASS';
export type EuclideanKitId = '808' | 'fm' | 'marimba' | 'synth';

export interface EuclideanPreset {
  id: string;
  tracks: Array<{ hits: number; steps: number; rotation: number }>;
  bpm: number;
  kit: EuclideanKitId;
}

export const EUCLIDEAN_PRESETS: Record<string, EuclideanPreset> = {
  techno: {
    id: 'techno',
    bpm: 128,
    kit: '808',
    tracks: [
      { hits: 4, steps: 16, rotation: 0 },
      { hits: 2, steps: 8, rotation: 2 },
      { hits: 7, steps: 16, rotation: 1 },
      { hits: 5, steps: 16, rotation: 0 },
    ],
  },
  tresillo: {
    id: 'tresillo',
    bpm: 118,
    kit: 'marimba',
    tracks: [
      { hits: 4, steps: 16, rotation: 0 },
      { hits: 3, steps: 8, rotation: 0 },
      { hits: 5, steps: 8, rotation: 1 },
      { hits: 5, steps: 16, rotation: 3 },
    ],
  },
  balkan: {
    id: 'balkan',
    bpm: 136,
    kit: 'fm',
    tracks: [
      { hits: 3, steps: 7, rotation: 0 },
      { hits: 2, steps: 7, rotation: 2 },
      { hits: 4, steps: 7, rotation: 1 },
      { hits: 5, steps: 14, rotation: 0 },
    ],
  },
  african: {
    id: 'african',
    bpm: 124,
    kit: 'marimba',
    tracks: [
      { hits: 4, steps: 12, rotation: 0 },
      { hits: 5, steps: 12, rotation: 2 },
      { hits: 7, steps: 12, rotation: 1 },
      { hits: 5, steps: 12, rotation: 5 },
    ],
  },
  polyrhythm: {
    id: 'polyrhythm',
    bpm: 122,
    kit: 'synth',
    tracks: [
      { hits: 3, steps: 12, rotation: 0 },
      { hits: 4, steps: 12, rotation: 1 },
      { hits: 5, steps: 12, rotation: 2 },
      { hits: 7, steps: 12, rotation: 0 },
    ],
  },
  chaos: {
    id: 'chaos',
    bpm: 140,
    kit: 'fm',
    tracks: [
      { hits: 5, steps: 16, rotation: 0 },
      { hits: 4, steps: 11, rotation: 2 },
      { hits: 7, steps: 13, rotation: 1 },
      { hits: 5, steps: 9, rotation: 3 },
    ],
  },
};

const BASS_PENTATONIC_HZ = new Float32Array([
  110.0,  // A2
  130.81, // C3
  146.83, // D3
  164.81, // E3
  196.0,  // G3
  220.0,  // A3
]);

const MARIMBA_SCALE_HZ = new Float32Array([
  164.81, // E3
  196.0,  // G3
  220.0,  // A3
  261.63, // C4
  293.66, // D4
  329.63, // E4
]);

const SYNTH_CHORD_HZ = new Float32Array([
  220.0,  // A3
  261.63, // C4
  293.66, // D4
  329.63, // E4
  392.0,  // G4
  440.0,  // A4
]);

/**
 * Bjorklund Euclidean rhythm generator E(k, n) with cyclic necklace rotation.
 * Returns a Uint8Array of length `steps` containing 1 for active pulses and 0 for rests.
 */
export function computeEuclideanPattern(
  hits: number,
  steps: number,
  rotation = 0
): Uint8Array {
  const rawSteps = Number.isFinite(steps) ? Math.floor(steps) : 16;
  const rawHits = Number.isFinite(hits) ? Math.floor(hits) : 0;
  const n = Math.max(2, Math.min(32, rawSteps > 0 ? rawSteps : 16));
  const k = Math.max(0, Math.min(n, rawHits));
  const out = new Uint8Array(n);

  if (k <= 0) return out;
  if (k >= n) {
    out.fill(1);
    return out;
  }

  const groups: number[][] = [];
  for (let i = 0; i < n; i++) {
    groups.push([i < k ? 1 : 0]);
  }

  let countZero = n - k;
  let countOne = k;

  while (countZero > 0) {
    const minCount = Math.min(countOne, countZero);
    for (let i = 0; i < minCount; i++) {
      groups[i].push(...groups[groups.length - 1 - i]);
    }
    groups.splice(groups.length - minCount, minCount);
    if (countOne > countZero) {
      countOne -= countZero;
    } else {
      const temp = countZero - countOne;
      countZero = temp;
      countOne = minCount;
    }
    if (countZero <= 1 && groups.length <= 2) break;
  }

  const flat = new Uint8Array(n);
  let idx = 0;
  for (const seq of groups) {
    for (const val of seq) {
      if (idx < n) flat[idx++] = val;
    }
  }

  const safeRot = Number.isFinite(rotation) ? Math.trunc(rotation) : 0;
  const rot = ((safeRot % n) + n) % n;
  for (let i = 0; i < n; i++) {
    out[i] = flat[(i - rot + n) % n];
  }
  return out;
}

/**
 * Removes DC offset, applies anti-click cosine attack & release tapers so both
 * endpoints are strictly 0.0, and normalizes peak amplitude to `targetPeak`.
 */
export function finalizePcmBuffer(buf: Float32Array, targetPeak: number): Float32Array {
  const n = buf.length;
  if (n === 0) return buf;
  const safePeak = Math.max(0, Math.min(1.0, Number.isFinite(targetPeak) ? targetPeak : 0.5));

  // 1. 1-pole high-pass DC blocker (~25 Hz at 44.1 kHz) to eliminate asymmetric transient drift
  let prevX = 0;
  let prevY = 0;
  const rCoeff = 0.996;
  for (let i = 0; i < n; i++) {
    const rawX = buf[i];
    const x = Number.isFinite(rawX) ? rawX : 0;
    const y = x - prevX + rCoeff * prevY;
    prevX = x;
    prevY = y;
    buf[i] = y;
  }

  // 2. Apply zero-endpoint half-cosine attack & release tapers
  const headLen = Math.min(48, Math.max(4, Math.floor(n * 0.025)));
  const tailLen = Math.min(256, Math.max(8, Math.floor(n * 0.18)));
  const tailStart = n - tailLen;

  let weightedSum = 0;
  let weightTotal = 0;

  for (let i = 0; i < n; i++) {
    let w = 1.0;
    if (i < headLen) {
      w = 0.5 * (1 - Math.cos(Math.PI * (i / headLen)));
    } else if (i >= tailStart) {
      w = 0.5 * (1 + Math.cos(Math.PI * ((i - tailStart) / Math.max(1, tailLen - 1))));
    }
    const s = buf[i] * w;
    buf[i] = s;
    weightedSum += s;
    weightTotal += w;
  }

  // 3. Remove any residual DC bias modulated by the window so endpoints remain strictly 0.0
  const dcCorrection = weightTotal > 1e-6 ? weightedSum / weightTotal : 0;
  let maxAbs = 0;

  for (let i = 0; i < n; i++) {
    let w = 1.0;
    if (i < headLen) {
      w = 0.5 * (1 - Math.cos(Math.PI * (i / headLen)));
    } else if (i >= tailStart) {
      w = 0.5 * (1 + Math.cos(Math.PI * ((i - tailStart) / Math.max(1, tailLen - 1))));
    }
    const s = buf[i] - dcCorrection * w;
    buf[i] = s;
    const a = Math.abs(s);
    if (a > maxAbs) maxAbs = a;
  }

  buf[0] = 0;
  buf[n - 1] = 0;

  if (maxAbs > 1e-6) {
    const scale = safePeak / maxAbs;
    for (let i = 0; i < n; i++) {
      buf[i] *= scale;
    }
  }
  return buf;
}

/**
 * Synthesizes a deterministic, sample-accurate Float32Array PCM buffer for a given
 * Euclidean ring voice, sound kit, and step pitch index.
 */
export function synthesizeEuclideanVoice(
  voice: EuclideanVoiceType,
  kit: EuclideanKitId,
  sampleRate = 44100,
  stepIdx = 0
): Float32Array {
  const sr = Math.max(8000, Math.min(96000, Number.isFinite(sampleRate) && sampleRate > 0 ? sampleRate : 44100));
  const twoPi = Math.PI * 2;
  const safeStep = Number.isFinite(stepIdx) ? Math.trunc(stepIdx) : 0;
  const noteSlot = Math.abs(safeStep) % 6;

  if (kit === 'marimba') {
    if (voice === 'KICK') {
      // Deep tuned hollow log drum (A1/E2 modal bars)
      const len = Math.floor(sr * 0.22);
      const buf = new Float32Array(len);
      let p1 = 0;
      let p2 = 0;
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const f0 = 73.42 + 45 * Math.exp(-t / 0.015);
        p1 += (twoPi * f0) / sr;
        p2 += (twoPi * f0 * 2.76) / sr;
        const env1 = Math.sin(Math.min(1, t / 0.003) * (Math.PI / 2)) * Math.exp(-t / 0.065);
        const env2 = Math.exp(-t / 0.018);
        buf[i] = Math.tanh(1.6 * (Math.sin(p1) * env1 + 0.35 * Math.sin(p2) * env2));
      }
      return finalizePcmBuffer(buf, 0.52);
    }
    if (voice === 'SNARE') {
      // Rosewood balafon slap bar (D4 = 293.66 Hz + 3.98x overtone)
      const len = Math.floor(sr * 0.14);
      const buf = new Float32Array(len);
      const f0 = 293.66;
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const attack = Math.min(1, t / 0.002);
        const m1 = Math.sin(twoPi * f0 * t) * Math.exp(-t / 0.042);
        const m2 = Math.sin(twoPi * f0 * 3.98 * t) * Math.exp(-t / 0.012);
        const m3 = Math.sin(twoPi * f0 * 9.2 * t) * Math.exp(-t / 0.004);
        buf[i] = attack * (0.72 * m1 + 0.22 * m2 + 0.06 * m3);
      }
      return finalizePcmBuffer(buf, 0.45);
    }
    if (voice === 'HIHAT') {
      // West-African pitched Agogo bell tick (E5 + B5)
      const len = Math.floor(sr * 0.06);
      const buf = new Float32Array(len);
      const f0 = noteSlot % 2 === 0 ? 659.25 : 783.99;
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const attack = Math.min(1, t / 0.0015);
        const b1 = Math.sin(twoPi * f0 * t) * Math.exp(-t / 0.018);
        const b2 = Math.sin(twoPi * f0 * 2.41 * t) * Math.exp(-t / 0.007);
        buf[i] = attack * (0.75 * b1 + 0.25 * b2);
      }
      return finalizePcmBuffer(buf, 0.30);
    }
    // BASS: Tuned Marimba pentatonic phrase
    const len = Math.floor(sr * 0.22);
    const buf = new Float32Array(len);
    const f0 = MARIMBA_SCALE_HZ[noteSlot];
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const attack = Math.min(1, t / 0.003);
      const hold = t < 0.06 ? 1.0 : Math.exp(-(t - 0.06) / 0.055);
      const m1 = Math.sin(twoPi * f0 * t);
      const m2 = Math.sin(twoPi * f0 * 3.98 * t) * Math.exp(-t / 0.02);
      buf[i] = attack * hold * (0.82 * m1 + 0.18 * m2);
    }
    return finalizePcmBuffer(buf, 0.46);
  }

  if (kit === 'fm') {
    if (voice === 'KICK') {
      // Chowning 2-Op Woody FM Kick
      const len = Math.floor(sr * 0.24);
      const buf = new Float32Array(len);
      let phaseC = 0;
      let phaseM = 0;
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const fc = 55 + 135 * Math.exp(-t / 0.024);
        const fm = fc * 1.5;
        phaseC += (twoPi * fc) / sr;
        phaseM += (twoPi * fm) / sr;
        const modIdx = 2.8 * Math.exp(-t / 0.018);
        const env = t < 0.05 ? Math.min(1, t / 0.002) : Math.exp(-(t - 0.05) / 0.06);
        buf[i] = Math.sin(phaseC + modIdx * Math.sin(phaseM)) * env;
      }
      return finalizePcmBuffer(buf, 0.54);
    }
    if (voice === 'SNARE') {
      // Glassy FM Rimshot / Snare
      const len = Math.floor(sr * 0.13);
      const buf = new Float32Array(len);
      let phaseC = 0;
      let phaseM = 0;
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const fc = 185 + 90 * Math.exp(-t / 0.015);
        const fm = fc * 2.414;
        phaseC += (twoPi * fc) / sr;
        phaseM += (twoPi * fm) / sr;
        const modIdx = 3.6 * Math.exp(-t / 0.014);
        const env = Math.min(1, t / 0.0015) * Math.exp(-t / 0.032);
        buf[i] = Math.sin(phaseC + modIdx * Math.sin(phaseM)) * env;
      }
      return finalizePcmBuffer(buf, 0.45);
    }
    if (voice === 'HIHAT') {
      // Crystalline FM Metallic Bell Hat (bandlimited 2-op phase modulation)
      const len = Math.floor(sr * 0.055);
      const buf = new Float32Array(len);
      const fc = 540;
      const fm = fc * 2.4142;
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const modIdx = 1.6 * Math.exp(-t / 0.009);
        const env = Math.min(1, t / 0.0018) * Math.exp(-t / 0.015);
        buf[i] = Math.sin(twoPi * fc * t + modIdx * Math.sin(twoPi * fm * t)) * env;
      }
      return finalizePcmBuffer(buf, 0.30);
    }
    // BASS: DX7 Solid FM Bass Pluck
    const len = Math.floor(sr * 0.24);
    const buf = new Float32Array(len);
    const fc = BASS_PENTATONIC_HZ[noteSlot];
    const fm = fc * 1.0;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const attack = Math.min(1, t / 0.003);
      const sustain = t < 0.085 ? 1.0 : Math.exp(-(t - 0.085) / 0.055);
      const modIdx = 0.55 + 2.4 * Math.exp(-t / 0.045);
      buf[i] = Math.sin(twoPi * fc * t + modIdx * Math.sin(twoPi * fm * t)) * attack * sustain;
    }
    return finalizePcmBuffer(buf, 0.48);
  }

  if (kit === 'synth') {
    // 4-ring Polyrhythmic Harmonic Pluck Choir
    const len = Math.floor(sr * (voice === 'HIHAT' ? 0.11 : 0.24));
    const buf = new Float32Array(len);
    let f0 = 110.0;
    if (voice === 'KICK') f0 = noteSlot % 2 === 0 ? 110.0 : 87.31; // A2 / F2 warm bass root
    else if (voice === 'SNARE') f0 = noteSlot % 2 === 0 ? 329.63 : 392.0; // E4 / G4 fifth/seventh
    else if (voice === 'HIHAT') f0 = SYNTH_CHORD_HZ[noteSlot] * 2.0; // Upper octave bell pluck
    else f0 = SYNTH_CHORD_HZ[noteSlot]; // Melodic mid-voice

    let low = 0;
    let band = 0;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const attack = Math.min(1, t / 0.004);
      const decayTau = voice === 'HIHAT' ? 0.032 : 0.075;
      const holdDur = voice === 'HIHAT' ? 0.02 : 0.08;
      const env = t < holdDur ? attack : Math.exp(-(t - holdDur) / decayTau);

      // Rich detuned dual-oscillator chord pluck
      const osc1 = Math.sin(twoPi * f0 * t) + 0.45 * Math.sin(twoPi * f0 * 2.002 * t);
      const osc2 = 0.25 * Math.sin(twoPi * f0 * 1.498 * t);
      const raw = (osc1 + osc2) * 0.6;

      // Gentle 2-pole SVF lowpass warm smoothing
      const cutoff = Math.min(sr * 0.4, f0 * (2.5 + 3.5 * Math.exp(-t / 0.06)));
      const fCoeff = 2 * Math.sin((Math.PI * cutoff) / sr);
      low += fCoeff * band;
      const high = raw - low - 0.55 * band;
      band += fCoeff * high;

      buf[i] = low * env;
    }
    return finalizePcmBuffer(buf, voice === 'HIHAT' ? 0.30 : 0.46);
  }

  // Default Kit: '808' (Punchy Analog TR-808 + Chamberlin SVF Acid Bass — Zero Hiss)
  if (voice === 'KICK') {
    const len = Math.floor(sr * 0.26);
    const buf = new Float32Array(len);
    let phase = 0;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      // Sweeps 195 Hz -> 54 Hz so chest punch and speaker fundamental are both strong
      const freq = 54 + 141 * Math.exp(-t / 0.026);
      phase += (twoPi * freq) / sr;
      const attack = Math.min(1, t / 0.002);
      const hold = t < 0.065 ? 1.0 - 0.2 * (t / 0.065) : 0.8 * Math.exp(-(t - 0.065) / 0.065);
      // Fundamental + warm 2nd harmonic punch + woody 4ms beater transient
      const body = Math.sin(phase) + 0.28 * Math.sin(phase * 2);
      const click = Math.sin(twoPi * 620 * t) * Math.exp(-t / 0.0035) * 0.35;
      buf[i] = Math.tanh(1.75 * (body * attack * hold + click));
    }
    return finalizePcmBuffer(buf, 0.55);
  }

  if (voice === 'SNARE') {
    const len = Math.floor(sr * 0.14);
    const buf = new Float32Array(len);
    let p1 = 0;
    let p2 = 0;
    let bpLow = 0;
    let bpBand = 0;
    let lfsr = 0x5a3c;
    const fCoeff = 2 * Math.sin((Math.PI * Math.min(sr * 0.24, 2100)) / sr);

    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const f1 = 132 + 108 * Math.exp(-t / 0.020);
      const f2 = 242 + 130 * Math.exp(-t / 0.015);
      p1 += (twoPi * f1) / sr;
      p2 += (twoPi * f2) / sr;

      const attack = Math.min(1, t / 0.0015);
      const bodyEnv = t < 0.035 ? attack : Math.exp(-(t - 0.035) / 0.032);
      const drumhead = (0.72 * Math.sin(p1) + 0.28 * Math.sin(p2)) * bodyEnv;

      // Ultra-tight 22ms crisp wire transient (avoids any long "ssssst" tail)
      const bit = ((lfsr >> 0) ^ (lfsr >> 2) ^ (lfsr >> 3) ^ (lfsr >> 5)) & 1;
      lfsr = ((lfsr >> 1) | (bit << 15)) & 0xffff;
      const white = (lfsr / 32768.0) - 1.0;
      bpLow += fCoeff * bpBand;
      const bpHigh = white - bpLow - 0.45 * bpBand;
      bpBand += fCoeff * bpHigh;
      const snapEnv = Math.exp(-t / 0.011);

      buf[i] = drumhead * 0.88 + bpBand * snapEnv * 0.12;
    }
    return finalizePcmBuffer(buf, 0.48);
  }

  if (voice === 'HIHAT') {
    // Bandlimited 6-oscillator metallic percussion tick (zero aliasing, zero white-noise hiss)
    const len = Math.floor(sr * 0.048);
    const buf = new Float32Array(len);
    const ratios = [342, 468, 540, 645, 748, 812];
    let bpLow = 0;
    let bpBand = 0;
    const fCoeff = 2 * Math.sin((Math.PI * Math.min(sr * 0.24, 2400)) / sr);

    for (let i = 0; i < len; i++) {
      const t = i / sr;
      let metal = 0;
      for (let r = 0; r < 6; r++) {
        const w = twoPi * ratios[r] * t;
        metal += (Math.sin(w) + 0.33 * Math.sin(w * 3)) * 0.16;
      }
      bpLow += fCoeff * bpBand;
      const bpHigh = metal - bpLow - 0.55 * bpBand;
      bpBand += fCoeff * bpHigh;

      const env = Math.min(1, t / 0.0018) * Math.exp(-t / 0.010);
      buf[i] = bpBand * env;
    }
    return finalizePcmBuffer(buf, 0.30);
  }

  // BASS: 2x-oversampled Chamberlin SVF Resonant Acid Bass with bandlimited additive sawtooth
  const len = Math.floor(sr * 0.24);
  const buf = new Float32Array(len);
  const f0 = BASS_PENTATONIC_HZ[noteSlot];
  let low = 0;
  let band = 0;

  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const w0 = twoPi * f0 * t;
    // Bandlimited 6-harmonic sawtooth (zero phase jump at t=0, zero Nyquist aliasing)
    const saw =
      (Math.sin(w0) -
        0.5 * Math.sin(w0 * 2) +
        0.3333 * Math.sin(w0 * 3) -
        0.25 * Math.sin(w0 * 4) +
        0.2 * Math.sin(w0 * 5) -
        0.1667 * Math.sin(w0 * 6)) *
      0.62;
    const sub = Math.sin(w0 * 0.5);
    const raw = 0.68 * saw + 0.32 * sub;

    const cutoff = Math.min(sr * 0.42, 340 + 1650 * Math.exp(-t / 0.055));
    const fCoeff = 2 * Math.sin((Math.PI * cutoff) / (sr * 2));
    const qDamp = 0.45; // Resonant Q ~ 2.2 without self-oscillation

    // 2x oversampled SVF step for stability
    for (let os = 0; os < 2; os++) {
      low += fCoeff * band;
      const high = raw - low - qDamp * band;
      band += fCoeff * high;
    }

    const attack = Math.min(1, t / 0.003);
    const sustain = t < 0.085 ? attack : Math.exp(-(t - 0.085) / 0.055);
    buf[i] = Math.tanh(1.35 * low) * sustain;
  }
  return finalizePcmBuffer(buf, 0.48);
}

/**
 * Computes ratio of low/mid tonal energy (< 1400 Hz via moving-average lowpass)
 * to high-frequency hiss energy (> 3500 Hz via first-difference highpass).
 */
export function computeTonalToHissRatio(buf: Float32Array): number {
  if (buf.length < 16) return 1;
  let lowMidEnergy = 0;
  let highDiffEnergy = 0;
  const win = 8;
  for (let i = win; i < buf.length; i++) {
    let avg = 0;
    for (let k = 0; k < win; k++) {
      const s = buf[i - k];
      avg += Number.isFinite(s) ? s : 0;
    }
    avg /= win;
    lowMidEnergy += avg * avg;

    const cur = Number.isFinite(buf[i]) ? buf[i] : 0;
    const prev = Number.isFinite(buf[i - 1]) ? buf[i - 1] : 0;
    const diff = cur - prev;
    highDiffEnergy += diff * diff;
  }
  return lowMidEnergy / Math.max(1e-9, highDiffEnergy);
}
