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

export const THEREMIN_SCALES: readonly MusicalScale[] = [
  { id: 'free', name: 'Continuous (Free / Clara)', intervals: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
  { id: 'chromatic', name: 'Chromatic (12-TET)', intervals: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
  { id: 'major', name: 'Major (Ionian)', intervals: [0, 2, 4, 5, 7, 9, 11] },
  { id: 'minor', name: 'Natural Minor (Aeolian)', intervals: [0, 2, 3, 5, 7, 8, 10] },
  { id: 'pentatonic', name: 'Minor Pentatonic', intervals: [0, 3, 5, 7, 10] },
  { id: 'blues', name: 'Blues Hexatonic', intervals: [0, 3, 5, 6, 7, 10] },
  { id: 'dorian', name: 'Dorian Modal', intervals: [0, 2, 3, 5, 7, 9, 10] },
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
  const dt = Math.max(0.0001, dtSec);
  const tauFreq = Math.max(0.001, glideMs / 1000.0);
  const alphaFreq = 1.0 - Math.exp(-dt / tauFreq);
  const nextFreq = currFreq + (targetFreq - currFreq) * alphaFreq;

  const tauVol = 0.025; // 25ms smoothing for volume envelope follower
  const alphaVol = 1.0 - Math.exp(-dt / tauVol);
  const nextVol = currVol + (targetVol - currVol) * alphaVol;

  return {
    freq: Number.isFinite(nextFreq) ? Math.max(20, Math.min(4000, nextFreq)) : targetFreq,
    vol: Number.isFinite(nextVol) ? Math.max(0, Math.min(1, nextVol)) : targetVol,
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
  const safeFreq = Math.max(10, Number.isFinite(freqHz) ? freqHz : 440);
  const midiExact = 69.0 + 12.0 * Math.log2(safeFreq / 440.0);

  // Search neighbor octaves for closest scale degree
  let bestTargetMidi = rootMidi;
  let bestDist = Infinity;

  for (let oct = -5; oct <= 5; oct++) {
    for (let i = 0; i < scaleIntervals.length; i++) {
      const candidateMidi = rootMidi + oct * 12 + scaleIntervals[i];
      const dist = Math.abs(candidateMidi - midiExact);
      if (dist < bestDist) {
        bestDist = dist;
        bestTargetMidi = candidateMidi;
      }
    }
  }

  const targetHz = 440.0 * Math.pow(2.0, (bestTargetMidi - 69.0) / 12.0);
  const snap = Math.max(0.0, Math.min(1.0, snapAmount));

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
  const totalPixels = width * height;
  const limit = Math.min(totalPixels, Math.min(currLuma.length, prevLuma.length));
  if (limit <= 0) {
    return { normX: 0.5, normY: 0.5, motionEnergy: 0 };
  }

  let sumWeight = 0;
  let sumX = 0;
  let sumY = 0;
  let totalDiff = 0;

  for (let p = 0; p < limit; p++) {
    const diff = Math.abs(currLuma[p] - prevLuma[p]);
    if (diff > threshold) {
      const x = p % width;
      const y = Math.floor(p / width);
      sumWeight += diff;
      sumX += x * diff;
      sumY += y * diff;
      totalDiff += diff;
    }
  }

  if (sumWeight === 0) {
    return { normX: 0.5, normY: 0.5, motionEnergy: 0 };
  }

  const normX = Math.max(0.0, Math.min(1.0, (sumX / sumWeight) / Math.max(1, width - 1)));
  const normY = Math.max(0.0, Math.min(1.0, (sumY / sumWeight) / Math.max(1, height - 1)));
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

  const t = Math.max(0.0, Math.min(1.0, timbreNorm));

  for (let h = 2; h < numHarmonics; h++) {
    // Clara Rockmore vintage tube timbre: rich 2nd, 3rd, and 4th harmonics with high-frequency roll-off
    const tubeWeight = (1.0 / (h * 0.95)) * Math.exp(-h * 0.18);
    harmonics[h] = tubeWeight * t * 0.55;
  }

  return harmonics;
}
