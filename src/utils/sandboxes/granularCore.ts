/**
 * Pure Functional Core for the Gabor Granular Cloud Shredder Sandbox.
 * - Synthesizes time-evolving 2.5s harmonic wavetable buffers (Float32Array)
 *   so scrubbing scanPosition [0..1] morphs through distinct musical timbres:
 *   - bells: 5-step Chowning FM crystalline bell arpeggio across time
 *   - bass: Resonant 2-pole SVF acid bass sweep across 4 notes & filter cutoff
 *   - drone: 5-voice harmonic choir morphing through formant bands across time
 *   - glitch: 16-slice pitched IDM harmonic micro-percussion & arpeggio matrix (zero white-noise hiss)
 * - Computes Gabor equal-power overlap grain normalization: g = baseGain / sqrt(max(1, rate * dur))
 */

export type GranularBankId = 'bells' | 'bass' | 'drone' | 'glitch';

/**
 * Equal-power Gabor grain amplitude scaling so overlapping clouds never clip.
 */
export function computeGaborGrainGain(grainRate: number, grainDurationSec: number, baseGain = 0.36): number {
  const overlap = Math.max(1, (Number.isFinite(grainRate) ? grainRate : 35) * (Number.isFinite(grainDurationSec) ? grainDurationSec : 0.06));
  return Math.min(0.40, baseGain / Math.sqrt(overlap));
}

/**
 * Synthesizes a 2.5-second time-evolving mono PCM buffer (Float32Array) for granular scrubbing.
 */
export function synthesizeGranularBank(bank: string, sampleRate = 44100): Float32Array {
  const sr = Math.max(8000, Math.min(96000, sampleRate || 44100));
  const duration = 2.5;
  const length = Math.floor(sr * duration);
  const data = new Float32Array(length);
  const twoPi = Math.PI * 2;

  if (bank === 'bells') {
    // 5 evolving FM crystal bell strikes spaced across the 2.5s scrub timeline
    const notes = [440.0, 523.25, 659.25, 783.99, 987.77]; // A4, C5, E5, G5, B5
    for (let i = 0; i < length; i++) {
      const t = i / sr;
      const segIdx = Math.min(4, Math.floor(t / 0.5));
      const localT = t - segIdx * 0.5;
      const fc = notes[segIdx];
      const fm = fc * 1.414;
      const modIdx = 2.2 * Math.exp(-localT * 5.0);
      const env = Math.min(1, localT / 0.004) * Math.exp(-localT * 2.4);
      const shimmer = 0.3 * Math.sin(twoPi * fc * 2.0 * t) * Math.exp(-localT * 3.2);
      data[i] = 0.65 * (Math.sin(twoPi * fc * t + modIdx * Math.sin(twoPi * fm * t)) + shimmer) * env;
    }
    return data;
  }

  if (bank === 'bass') {
    // Time-evolving SVF resonant acid bassline (scrubbing X sweeps filter cutoff & root note)
    const bassNotes = [110.0, 130.81, 146.83, 164.81, 196.0]; // A2, C3, D3, E3, G3
    let phase = 0;
    let low = 0;
    let band = 0;
    for (let i = 0; i < length; i++) {
      const t = i / sr;
      const normT = t / duration;
      const f0 = bassNotes[Math.min(4, Math.floor(normT * 5))];
      phase = (phase + f0 / sr) % 1.0;
      const saw = 2 * phase - 1;
      const sub = Math.sin(twoPi * (f0 * 0.5) * t);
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
      data[i] = Math.tanh(1.5 * low) * 0.72;
    }
    return data;
  }

  if (bank === 'drone') {
    // Harmonic choir chord morphing across formant frequencies as scanPosition moves 0 -> 1
    const chord = [110.0, 164.81, 220.0, 261.63, 329.63, 392.0]; // Am7(9)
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
      // Formant peak sweeps 350 Hz -> 2200 Hz across buffer position
      const formantHz = 350 + 1850 * (0.5 - 0.5 * Math.cos(twoPi * normT));
      const fCoeff = 2 * Math.sin((Math.PI * Math.min(sr * 0.4, formantHz)) / sr);
      low += fCoeff * band;
      const high = raw - low - 0.35 * band;
      band += fCoeff * high;
      data[i] = Math.tanh(1.4 * (0.65 * low + 0.55 * band));
    }
    return data;
  }

  // 'glitch': 16-slice Pitched IDM Harmonic Glitch & FM Micro-Percussion (zero white-noise hiss)
  const glitchScale = [220.0, 261.63, 329.63, 392.0, 440.0, 523.25, 659.25, 783.99];
  const sliceDur = duration / 16;
  for (let i = 0; i < length; i++) {
    const t = i / sr;
    const sliceIdx = Math.min(15, Math.floor(t / sliceDur));
    const localT = t - sliceIdx * sliceDur;
    const f0 = glitchScale[(sliceIdx * 3) % glitchScale.length];
    const ratio = sliceIdx % 2 === 0 ? 1.5 : 2.0;
    const modIdx = 2.6 * Math.exp(-localT * 18.0);
    const env = Math.min(1, localT / 0.002) * Math.exp(-localT * 11.0);
    const sig = Math.sin(twoPi * f0 * localT + modIdx * Math.sin(twoPi * f0 * ratio * localT));
    // 4-bit stepped harmonic quantization for authentic glitch texture without white noise
    const quantized = Math.round(sig * 8) / 8;
    data[i] = quantized * env * 0.72;
  }
  return data;
}
