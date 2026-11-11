/**
 * Pure Functional Core for the Gabor Granular Cloud Shredder Sandbox.
 * - Synthesizes time-evolving 2.5s harmonic wavetable buffers (Float32Array)
 *   so scrubbing scanPosition [0..1] morphs through distinct musical timbres:
 *   - bells: 5-step Chowning FM crystalline bell arpeggio across time
 *   - bass: Resonant 2-pole SVF acid bass sweep across 5 notes & filter cutoff
 *   - drone: 6-voice harmonic choir morphing through formant bands across time
 *   - pad: Lush detuned polyphonic string/pad chord progression with slow chorus sweep
 *   - vocal: 3-formant vowel morphing choir (A -> E -> I -> O -> U) across buffer
 *   - glitch: 16-slice pitched IDM harmonic micro-percussion & arpeggio matrix (zero white-noise hiss)
 * - Computes Gabor equal-power overlap grain normalization: g = baseGain / sqrt(max(1, rate * dur))
 * - Computes zero-endpoint window curves (Hanning, Gaussian, Trapezoid) for click-free grain envelopes
 * - Pre-computes waveform peak bins and reversed PCM buffers in Float32Array
 */

export type GranularBankId = 'bells' | 'bass' | 'drone' | 'pad' | 'vocal' | 'glitch';
export type GrainWindowShape = 'hanning' | 'gaussian' | 'trapezoid';

/**
 * Equal-power Gabor grain amplitude scaling so overlapping clouds never clip.
 */
export function computeGaborGrainGain(grainRate: number, grainDurationSec: number, baseGain = 0.36): number {
  const safeRate = Number.isFinite(grainRate) && grainRate > 0 ? grainRate : 35;
  const safeDur = Number.isFinite(grainDurationSec) && grainDurationSec > 0 ? grainDurationSec : 0.06;
  const safeBase = Math.max(0.0, Math.min(1.0, Number.isFinite(baseGain) ? baseGain : 0.36));
  const overlap = Math.max(1, safeRate * safeDur);
  return Math.min(0.4, safeBase / Math.sqrt(overlap));
}

/**
 * Generates a zero-endpoint (curve[0] = 0, curve[N-1] = 0) grain envelope curve
 * for WebAudio AudioParam.setValueCurveAtTime, eliminating boundary clicks.
 */
export function computeGrainWindowCurve(
  shape: GrainWindowShape,
  peakGain: number,
  length = 64
): Float32Array {
  const rawLen = Number.isFinite(length) ? Math.trunc(length) : 64;
  const n = Math.max(8, Math.min(8192, rawLen));
  const out = new Float32Array(n);
  const gain = Math.max(0.0001, Math.min(1.0, Number.isFinite(peakGain) ? peakGain : 0.25));
  const denom = n - 1;

  for (let i = 0; i < n; i++) {
    if (i === 0 || i === denom) {
      out[i] = 0;
      continue;
    }
    const u = i / denom; // 0..1
    let w = 0;
    if (shape === 'gaussian') {
      // Truncated Gaussian tapered by raised cosine at endpoints so boundaries hit exact 0
      const sigma = 0.28;
      const z = (u - 0.5) / sigma;
      const g = Math.exp(-0.5 * z * z);
      const taper = Math.sin(Math.PI * u);
      w = g * taper;
    } else if (shape === 'trapezoid') {
      // 20% linear attack, 60% flat plateau, 20% linear release
      if (u < 0.2) {
        w = u / 0.2;
      } else if (u > 0.8) {
        w = (1.0 - u) / 0.2;
      } else {
        w = 1.0;
      }
    } else {
      // 'hanning': w(t) = 0.5 * (1 - cos(2*pi*t/D))
      w = 0.5 * (1 - Math.cos(2 * Math.PI * u));
    }
    out[i] = w * gain;
  }
  return out;
}

/**
 * Returns a time-reversed copy of a PCM buffer for reverse grain playback.
 */
export function reverseBufferPcm(pcm: Float32Array): Float32Array {
  const len = pcm.length;
  const rev = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    const v = pcm[len - 1 - i];
    rev[i] = Number.isFinite(v) ? v : 0;
  }
  return rev;
}

/**
 * Downsamples a PCM buffer into min/max peak pairs (stride 2: [min, max])
 * for fast Canvas2D background waveform rendering without per-frame allocations.
 */
export function computeWaveformPeaks(pcm: Float32Array, bins = 240): Float32Array {
  const rawBins = Number.isFinite(bins) ? Math.trunc(bins) : 240;
  const numBins = Math.max(16, Math.min(4096, rawBins));
  const peaks = new Float32Array(numBins * 2);
  const len = pcm.length;
  if (len === 0) return peaks;

  const samplesPerBin = len / numBins;
  for (let b = 0; b < numBins; b++) {
    const start = Math.floor(b * samplesPerBin);
    const end = Math.min(len, Math.floor((b + 1) * samplesPerBin));
    let minVal = 0;
    let maxVal = 0;
    for (let i = start; i < end; i++) {
      const v = pcm[i];
      if (!Number.isFinite(v)) continue;
      if (v < minVal) minVal = v;
      if (v > maxVal) maxVal = v;
    }
    peaks[b * 2] = minVal;
    peaks[b * 2 + 1] = maxVal;
  }
  return peaks;
}

/**
 * Synthesizes a 2.5-second time-evolving mono PCM buffer (Float32Array) for granular scrubbing.
 * Every bank is zero-endpoint tapered at segment boundaries to guarantee click-free scrubbing.
 */
export function synthesizeGranularBank(bank: string, sampleRate = 44100): Float32Array {
  const sr = Math.max(8000, Math.min(96000, Number.isFinite(sampleRate) && sampleRate > 0 ? sampleRate : 44100));
  const duration = 2.5;
  const length = Math.floor(sr * duration);
  const data = new Float32Array(length);
  const twoPi = Math.PI * 2;

  if (bank === 'bells') {
    // Overlapping Chowning FM crystal bell strikes spaced across the 2.5s scrub timeline
    const notes = [440.0, 523.25, 659.25, 783.99, 987.77, 1174.66]; // A4, C5, E5, G5, B5, D6
    const strikeTimes = [0.0, 0.45, 0.9, 1.35, 1.8, 2.15];
    for (let i = 0; i < length; i++) {
      const t = i / sr;
      let sample = 0;
      for (let s = 0; s < notes.length; s++) {
        const localT = t - strikeTimes[s];
        if (localT <= 0) continue;
        const fc = notes[s];
        const fm = fc * 1.4142;
        const attack = Math.min(1, localT / 0.006);
        const decay = Math.exp(-localT * 2.2);
        const env = attack * decay;
        const modIdx = 2.1 * Math.exp(-localT * 4.5);
        const shimmer = 0.28 * Math.sin(twoPi * fc * 2.0 * localT) * Math.exp(-localT * 3.0);
        sample += (Math.sin(twoPi * fc * localT + modIdx * Math.sin(twoPi * fm * localT)) + shimmer) * env;
      }
      const edgeTaper = Math.min(1, t / 0.01, (duration - t) / 0.02);
      data[i] = Math.tanh(sample * 0.55) * edgeTaper;
    }
    return data;
  }

  if (bank === 'bass') {
    // Time-evolving SVF resonant acid bassline (scrubbing X sweeps filter cutoff & root note)
    const bassNotes = [110.0, 130.81, 146.83, 164.81, 196.0]; // A2, C3, D3, E3, G3
    let phase = 0;
    let subPhase = 0;
    let low = 0;
    let band = 0;
    let smoothFreq = bassNotes[0];
    for (let i = 0; i < length; i++) {
      const t = i / sr;
      const normT = t / duration;
      const targetF0 = bassNotes[Math.min(4, Math.floor(normT * 5))];
      smoothFreq += (targetF0 - smoothFreq) * 0.002; // Smooth portamento avoids frequency step clicks
      phase = (phase + smoothFreq / sr) % 1.0;
      subPhase = (subPhase + (smoothFreq * 0.5) / sr) % 1.0;
      const saw = 2 * phase - 1;
      const sub = Math.sin(twoPi * subPhase);
      const raw = 0.65 * saw + 0.35 * sub;

      // Cutoff sweeps from 260 Hz at left to 2400 Hz at right with rhythmic LFO modulation
      const lfo = 0.5 + 0.5 * Math.sin(twoPi * 3.0 * t);
      const cutoff = 260 + normT * 1800 + lfo * 450;
      const fCoeff = 2 * Math.sin((Math.PI * Math.min(sr * 0.4, cutoff)) / (sr * 2));
      for (let os = 0; os < 2; os++) {
        low += fCoeff * band;
        const high = raw - low - 0.38 * band;
        band += fCoeff * high;
      }
      const edgeTaper = Math.min(1, t / 0.01, (duration - t) / 0.02);
      data[i] = Math.tanh(1.5 * low) * 0.72 * edgeTaper;
    }
    return data;
  }

  if (bank === 'drone') {
    // Harmonic choir chord morphing across formant frequencies as scanPosition moves 0 -> 1
    const chord = [110.0, 164.81, 220.0, 261.63, 329.63, 392.0]; // Am9
    let low = 0;
    let band = 0;
    for (let i = 0; i < length; i++) {
      const t = i / sr;
      const normT = t / duration;
      let sum = 0;
      for (let c = 0; c < chord.length; c++) {
        const f = chord[c] * (1 + 0.002 * Math.sin(twoPi * 0.8 * t + c));
        sum += Math.sin(twoPi * f * t) + 0.4 * Math.sin(twoPi * f * 2 * t);
      }
      const raw = sum * 0.14;
      // Formant peak sweeps 350 Hz -> 2200 Hz across buffer position (2x oversampled SVF for low-SR stability)
      const formantHz = 350 + 1850 * (0.5 - 0.5 * Math.cos(twoPi * normT));
      const fCoeff = 2 * Math.sin((Math.PI * Math.min(sr * 0.4, formantHz)) / (sr * 2));
      for (let os = 0; os < 2; os++) {
        low += fCoeff * band;
        const high = raw - low - 0.35 * band;
        band += fCoeff * high;
      }
      const edgeTaper = Math.min(1, t / 0.01, (duration - t) / 0.02);
      data[i] = Math.tanh(1.4 * (0.65 * low + 0.55 * band)) * edgeTaper;
    }
    return data;
  }

  if (bank === 'pad') {
    // Warm lush detuned polyphonic synth pad morphing from Fmaj7 to Em7 to Am9 across 2.5s
    const chords = [
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [164.81, 196.0, 246.94, 293.66], // Em7
      [220.0, 261.63, 329.63, 493.88], // Amadd9
    ];
    const detunes = [-0.004, 0.0, 0.0045];
    for (let i = 0; i < length; i++) {
      const t = i / sr;
      const normT = t / duration;
      const pos = normT * 2;
      const idxA = Math.min(1, Math.floor(pos));
      const idxB = idxA + 1;
      const mix = 0.5 - 0.5 * Math.cos(Math.PI * (pos - idxA));
      let sig = 0;
      for (let v = 0; v < 4; v++) {
        const fA = chords[idxA][v];
        const fB = chords[idxB][v];
        for (let d = 0; d < detunes.length; d++) {
          const det = 1 + detunes[d];
          const sA = Math.sin(twoPi * fA * det * t) + 0.25 * Math.sin(twoPi * fA * det * 2 * t);
          const sB = Math.sin(twoPi * fB * det * t) + 0.25 * Math.sin(twoPi * fB * det * 2 * t);
          sig += (1 - mix) * sA + mix * sB;
        }
      }
      const shimmer = 0.15 * Math.sin(twoPi * 880 * t) * (0.5 + 0.5 * Math.sin(twoPi * 1.2 * t));
      const edgeTaper = Math.min(1, t / 0.015, (duration - t) / 0.02);
      data[i] = Math.tanh((sig * 0.085 + shimmer) * 1.2) * 0.75 * edgeTaper;
    }
    return data;
  }

  if (bank === 'vocal') {
    // 3-Formant Vowel Choir morphing smoothly across A -> E -> I -> O -> U
    const vowels = [
      [730, 1090, 2440], // A
      [530, 1840, 2480], // E
      [270, 2290, 3010], // I
      [570, 840, 2410],  // O
      [300, 870, 2240],  // U
    ];
    const f0Base = 146.83; // D3
    const f0Fifth = 220.0; // A3
    for (let i = 0; i < length; i++) {
      const t = i / sr;
      const normT = t / duration;
      const vPos = normT * (vowels.length - 1);
      const vIdx = Math.min(vowels.length - 2, Math.floor(vPos));
      const vFrac = vPos - vIdx;
      const f1 = vowels[vIdx][0] + (vowels[vIdx + 1][0] - vowels[vIdx][0]) * vFrac;
      const f2 = vowels[vIdx][1] + (vowels[vIdx + 1][1] - vowels[vIdx][1]) * vFrac;
      const f3 = vowels[vIdx][2] + (vowels[vIdx + 1][2] - vowels[vIdx][2]) * vFrac;

      const vibrato = 1 + 0.0035 * Math.sin(twoPi * 5.2 * t);
      const fA = f0Base * vibrato;
      const fB = f0Fifth * (1 - 0.003 * Math.cos(twoPi * 4.7 * t));

      // Synthesize formant-weighted harmonics directly for clean zero-noise vocal timbre
      let voice = 0;
      const nyquistLimit = sr * 0.48;
      for (let h = 1; h <= 22; h++) {
        const fh = fA * h;
        if (fh >= nyquistLimit) break;
        const d1 = (fh - f1) / 110;
        const d2 = (fh - f2) / 160;
        const d3 = (fh - f3) / 220;
        const amp =
          Math.exp(-0.5 * d1 * d1) +
          0.65 * Math.exp(-0.5 * d2 * d2) +
          0.35 * Math.exp(-0.5 * d3 * d3);
        voice += amp * Math.sin(twoPi * fh * t);
      }
      for (let h = 1; h <= 14; h++) {
        const fh = fB * h;
        if (fh >= nyquistLimit) break;
        const d1 = (fh - f1) / 120;
        const d2 = (fh - f2) / 170;
        const amp = 0.55 * (Math.exp(-0.5 * d1 * d1) + 0.5 * Math.exp(-0.5 * d2 * d2));
        voice += amp * Math.sin(twoPi * fh * t + 0.7);
      }
      const edgeTaper = Math.min(1, t / 0.015, (duration - t) / 0.02);
      data[i] = Math.tanh(voice * 0.28) * 0.76 * edgeTaper;
    }
    return data;
  }

  // 'glitch' (or legacy 'noise'): 16-slice Pitched IDM Harmonic Glitch & FM Micro-Percussion (zero white-noise hiss, zero boundary steps)
  const glitchScale = [220.0, 261.63, 329.63, 392.0, 440.0, 523.25, 659.25, 783.99];
  const sliceDur = duration / 16;
  for (let i = 0; i < length; i++) {
    const t = i / sr;
    const sliceIdx = Math.min(15, Math.floor(t / sliceDur));
    const localT = t - sliceIdx * sliceDur;
    const f0 = glitchScale[(sliceIdx * 3) % glitchScale.length];
    const ratio = sliceIdx % 2 === 0 ? 1.5 : 2.0;
    const modIdx = 2.4 * Math.exp(-localT * 16.0);
    // Smooth raised-sine window per slice guarantees zero step discontinuity at slice boundaries
    const sliceWindow = Math.sin(Math.PI * Math.min(1, localT / sliceDur));
    const env = Math.min(1, localT / 0.004) * Math.exp(-localT * 8.5) * sliceWindow;
    const sig = Math.sin(twoPi * f0 * localT + modIdx * Math.sin(twoPi * f0 * ratio * localT));
    const harmonicFold = Math.tanh(sig * 2.2);
    data[i] = harmonicFold * env * 0.78;
  }
  return data;
}
