/**
 * Pure Functional Core for the Optical WebAudio Theremin Sandbox.
 * - Continuous-to-scale dynamic pitch quantization with note name & cents deviation readout
 * - Frame-rate-independent exponential portamento and volume envelope follower
 * - Optical motion centroid tracking on luma frame differences
 * - Fourier harmonic coefficients mimicking Clara Rockmore's heterodyne tube-saturated Theremin timbre
 * 
 * Zero DOM dependencies; 100% pure TypeScript operating on typed buffers.
 */

export interface ThereminGlideState {
  freq: number;
  vol: number;
}

export interface ScaleQuantizationResult {
  quantizedHz: number;
  nearestNoteName: string;
  centsDeviation: number;
}

export interface OpticalCentroidResult {
  normX: number;
  normY: number;
  motionEnergy: number;
}

export interface MusicalScale {
  id: string;
  name: string;
  intervals: readonly number[];
}

export interface VowelFormantResult {
  f1: number;
  f2: number;
  q1: number;
  q2: number;
  vowelLabel: string;
}

export interface HeterodyneBeatResult {
  primaryHz: number;
  secondaryHz: number;
  beatHz: number;
  subOctaveHz: number;
}

export const THEREMIN_SCALES: readonly MusicalScale[] = [
  { id: 'free', name: 'Continuous (Free / Clara)', intervals: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
  { id: 'micro', name: 'Microtonal Free', intervals: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
  { id: 'chromatic', name: 'Chromatic (12-TET)', intervals: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
  { id: 'hirajoshi', name: 'Hirajoshi (Japan)', intervals: [0, 2, 3, 7, 8] },
  { id: 'pentatonic', name: 'Minor Pentatonic', intervals: [0, 3, 5, 7, 10] },
  { id: 'penta', name: 'Minor Pentatonic', intervals: [0, 3, 5, 7, 10] },
  { id: 'blues', name: 'Blues Hexatonic', intervals: [0, 3, 5, 6, 7, 10] },
  { id: 'harmonic_minor', name: 'Harmonic Minor', intervals: [0, 2, 3, 5, 7, 8, 11] },
  { id: 'cyber', name: 'Cyber Dorian', intervals: [0, 2, 3, 5, 7, 9, 10] },
  { id: 'dorian', name: 'Dorian Modal', intervals: [0, 2, 3, 5, 7, 9, 10] },
  { id: 'major', name: 'Major (Ionian)', intervals: [0, 2, 4, 5, 7, 9, 11] },
  { id: 'minor', name: 'Natural Minor (Aeolian)', intervals: [0, 2, 3, 5, 7, 8, 10] },
];

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;

/**
 * Frame-rate-independent exponential glide smoothing for frequency and volume.
 */
export function stepThereminGlide(
  currFreq: number,
  targetFreq: number,
  currVol: number,
  targetVol: number,
  dtSec: number,
  glideMs: number
): ThereminGlideState {
  const safeTargetFreq = Math.max(20, Math.min(4000, Number.isFinite(targetFreq) ? targetFreq : 440));
  const safeCurrFreq = Math.max(20, Math.min(4000, Number.isFinite(currFreq) ? currFreq : safeTargetFreq));
  const safeTargetVol = Math.max(0, Math.min(1, Number.isFinite(targetVol) ? targetVol : 0));
  const safeCurrVol = Math.max(0, Math.min(1, Number.isFinite(currVol) ? currVol : safeTargetVol));
  const dt = Math.max(0.0001, Math.min(1.0, Number.isFinite(dtSec) ? dtSec : 0.016));
  const tauFreq = Math.max(0.001, (Number.isFinite(glideMs) ? Math.max(0, glideMs) : 25) / 1000.0);
  const alphaFreq = 1.0 - Math.exp(-dt / tauFreq);
  const nextFreq = safeCurrFreq + (safeTargetFreq - safeCurrFreq) * alphaFreq;

  const tauVol = 0.025; // 25ms smoothing for volume envelope follower
  const alphaVol = 1.0 - Math.exp(-dt / tauVol);
  const nextVol = safeCurrVol + (safeTargetVol - safeCurrVol) * alphaVol;

  return {
    freq: Math.max(20, Math.min(4000, nextFreq)),
    vol: Math.max(0, Math.min(1, nextVol)),
  };
}

/**
 * Continuous-to-scale pitch attraction with note name and cents deviation readout.
 */
export function quantizePitchToScale(
  freqHz: number,
  rootMidi: number,
  scaleIntervals: readonly number[],
  snapAmount: number
): ScaleQuantizationResult {
  const safeFreq = Math.max(10, Math.min(20000, Number.isFinite(freqHz) ? freqHz : 440));
  const safeRoot = Number.isFinite(rootMidi) ? Math.max(0, Math.min(127, rootMidi)) : 57;
  const intervals = scaleIntervals.length > 0 ? scaleIntervals : THEREMIN_SCALES[0].intervals;
  const midiExact = 69.0 + 12.0 * Math.log2(safeFreq / 440.0);

  // Search neighbor octaves for closest scale degree
  let bestTargetMidi = Math.round(midiExact);
  let bestDist = Infinity;

  for (let oct = -5; oct <= 5; oct++) {
    for (let i = 0; i < intervals.length; i++) {
      const iv = intervals[i];
      if (!Number.isFinite(iv)) continue;
      const candidateMidi = safeRoot + oct * 12 + iv;
      const dist = Math.abs(candidateMidi - midiExact);
      if (dist < bestDist) {
        bestDist = dist;
        bestTargetMidi = candidateMidi;
      }
    }
  }

  const targetHz = 440.0 * Math.pow(2.0, (bestTargetMidi - 69.0) / 12.0);
  const snap = Math.max(0.0, Math.min(1.0, Number.isFinite(snapAmount) ? snapAmount : 0));

  // Interpolate in log-pitch domain
  const quantizedHz = safeFreq * Math.pow(targetHz / safeFreq, snap);

  const roundedMidi = Math.round(bestTargetMidi);
  const noteIdx = ((roundedMidi % 12) + 12) % 12;
  const octaveNum = Math.floor(roundedMidi / 12) - 1;
  const nearestNoteName = `${NOTE_NAMES[noteIdx]}${octaveNum}`;

  const centsDeviation = 1200.0 * Math.log2(safeFreq / targetHz);

  return {
    quantizedHz,
    nearestNoteName,
    centsDeviation,
  };
}

/**
 * Optical motion centroid tracker computing hand position from consecutive frame luma differences.
 */
export function computeOpticalCentroid(
  currLuma: Uint8Array,
  prevLuma: Uint8Array,
  width: number,
  height: number,
  threshold: number
): OpticalCentroidResult {
  const w = Number.isFinite(width) ? Math.trunc(width) : 0;
  const h = Number.isFinite(height) ? Math.trunc(height) : 0;
  if (w <= 0 || h <= 0) {
    return { normX: 0.5, normY: 0.5, motionEnergy: 0 };
  }
  const totalPixels = w * h;
  const limit = Math.min(totalPixels, Math.min(currLuma.length, prevLuma.length));
  if (limit <= 0) {
    return { normX: 0.5, normY: 0.5, motionEnergy: 0 };
  }
  const safeThresh = Number.isFinite(threshold) ? Math.max(0, threshold) : 24;

  let sumWeight = 0;
  let sumX = 0;
  let sumY = 0;
  let totalDiff = 0;

  for (let p = 0; p < limit; p++) {
    const diff = Math.abs(currLuma[p] - prevLuma[p]);
    if (diff > safeThresh) {
      const x = p % w;
      const y = Math.floor(p / w);
      sumWeight += diff;
      sumX += x * diff;
      sumY += y * diff;
      totalDiff += diff;
    }
  }

  if (sumWeight === 0) {
    return { normX: 0.5, normY: 0.5, motionEnergy: 0 };
  }

  const normX = Math.max(0.0, Math.min(1.0, (sumX / sumWeight) / Math.max(1, w - 1)));
  const normY = Math.max(0.0, Math.min(1.0, (sumY / sumWeight) / Math.max(1, h - 1)));
  const motionEnergy = Math.min(1.0, totalDiff / (limit * 28));

  return { normX, normY, motionEnergy };
}

/**
 * Computes Fourier harmonic weights (32 harmonics) mimicking Clara Rockmore's heterodyne tube-saturated cello-like timbre.
 */
export function computeThereminFormantHarmonics(timbreNorm: number): Float32Array {
  const numHarmonics = 32;
  const harmonics = new Float32Array(numHarmonics);
  harmonics[0] = 0.0; // DC offset
  harmonics[1] = 1.0; // Fundamental sine

  const t = Math.max(0.0, Math.min(1.0, Number.isFinite(timbreNorm) ? timbreNorm : 0.45));

  for (let h = 2; h < numHarmonics; h++) {
    // Clara Rockmore vintage tube timbre: rich 2nd, 3rd, and 4th harmonics with high-frequency roll-off
    const tubeWeight = (1.0 / (h * 0.95)) * Math.exp(-h * 0.18);
    harmonics[h] = tubeWeight * t * 0.55;
  }

  return harmonics;
}

const VOWEL_TABLE = [
  { label: '/u/', f1: 310, f2: 870, q1: 6.5, q2: 8.0 },
  { label: '/o/', f1: 450, f2: 850, q1: 6.0, q2: 7.5 },
  { label: '/a/', f1: 730, f2: 1090, q1: 5.5, q2: 7.0 },
  { label: '/e/', f1: 530, f2: 1840, q1: 6.0, q2: 8.5 },
  { label: '/i/', f1: 270, f2: 2290, q1: 7.0, q2: 9.5 },
] as const;

/**
 * Computes continuous vocal-tract formant filter frequencies (F1, F2) across [0..1] morph axis.
 */
export function computeVowelFormant(morphNorm: number): VowelFormantResult {
  const m = Math.max(0.0, Math.min(1.0, Number.isFinite(morphNorm) ? morphNorm : 0.5));
  const scaled = m * (VOWEL_TABLE.length - 1);
  const idx0 = Math.min(VOWEL_TABLE.length - 1, Math.floor(scaled));
  const idx1 = Math.min(VOWEL_TABLE.length - 1, idx0 + 1);
  const frac = scaled - idx0;

  const v0 = VOWEL_TABLE[idx0];
  const v1 = VOWEL_TABLE[idx1];

  return {
    f1: v0.f1 + (v1.f1 - v0.f1) * frac,
    f2: v0.f2 + (v1.f2 - v0.f2) * frac,
    q1: v0.q1 + (v1.q1 - v0.q1) * frac,
    q2: v0.q2 + (v1.q2 - v0.q2) * frac,
    vowelLabel: frac < 0.5 ? v0.label : v1.label,
  };
}

/**
 * Computes dual-oscillator heterodyne beat frequencies and sub-harmonic tracking.
 */
export function computeHeterodyneBeat(
  baseFreqHz: number,
  detuneCents: number
): HeterodyneBeatResult {
  const f1 = Math.max(20, Math.min(4000, Number.isFinite(baseFreqHz) ? baseFreqHz : 220));
  const cents = Math.max(-100, Math.min(100, Number.isFinite(detuneCents) ? detuneCents : 12));
  const f2 = f1 * Math.pow(2.0, cents / 1200.0);
  const beatHz = Math.abs(f2 - f1);
  return {
    primaryHz: f1,
    secondaryHz: f2,
    beatHz,
    subOctaveHz: f1 * 0.5,
  };
}

