/**
 * Pure Functional Core for Bytebeat Algorithmic Music & 8-Bit Chiptune Tracker Sandboxes.
 * - 8 Curated canonical C/JS bytebeat algorithmic functions with interactive parameter modulation
 * - 1-pole highpass DC blocker filter eliminating speaker-popping offsets
 * - Authentic NES 2A03 15-bit LFSR pseudo-random / metallic noise generator
 * - Sample-accurate chiptune voice renderer (NES triangle staircase, variable pulse, 2-op FM, bitcrusher)
 * 
 * Zero DOM dependencies; 100% pure TypeScript operating on typed buffers.
 */

export type ChiptuneWaveType = 'pulse12' | 'pulse25' | 'pulse50' | 'triangle' | 'noise' | 'fm2op';

export interface BytebeatFormulaDef {
  id: string;
  name: string;
  expr: string;
  defaultP1: number;
  defaultP2: number;
  author: string;
}

export interface DcBlockerResult {
  y: number;
  nextX: number;
  nextY: number;
}

export interface Lfsr15Result {
  nextState: number;
  out: number;
}

export const BYTEBEAT_FORMULAS: readonly BytebeatFormulaDef[] = [
  {
    id: 'sierpinski',
    name: '01. Sierpinski Harmony',
    expr: '(t * (p1 | 5) & (t >> 7)) | (t * (p2 | 3) & (t >> 10))',
    defaultP1: 5,
    defaultP2: 3,
    author: 'viznut',
  },
  {
    id: 'counterpoint',
    name: '02. Counterpoint Machine',
    expr: '(t >> 6 | t | t >> (t >> 16)) * (p1 | 10) + ((t >> 11) & (p2 | 7))',
    defaultP1: 10,
    defaultP2: 7,
    author: 'tejeez',
  },
  {
    id: 'lost_space',
    name: '03. Lost in Space',
    expr: '(t * 5 & t >> 7) | (t * 3 & t >> (p1 | 10)) | (t * (p2 | 2) & t >> 8)',
    defaultP1: 10,
    defaultP2: 2,
    author: 'skytoph',
  },
  {
    id: 'acid_trance',
    name: '04. Bitwise Acid Trance',
    expr: '((t >> 7 | t | t >> 6) * (p1 | 10) + ((t >> (p2 | 10)) & t))',
    defaultP1: 10,
    defaultP2: 10,
    author: 'ryg',
  },
  {
    id: 'arpeggio',
    name: '05. Melodic Arpeggio',
    expr: '(t * (0xCA98 >> (t >> 9 & 14) & 15)) | (t >> (p1 | 8))',
    defaultP1: 8,
    defaultP2: 4,
    author: 'kragen',
  },
  {
    id: 'robot_groove',
    name: '06. Robotic Groove',
    expr: '(t * ((t >> 9 | t >> 13) & (p1 | 15)) & (p2 | 129))',
    defaultP1: 15,
    defaultP2: 129,
    author: 'mu6k',
  },
  {
    id: 'glitch_ambient',
    name: '07. Glitch Ambient',
    expr: '((t * 3) & (t >> 10)) ^ ((t * (p1 | 5)) >> 11) ^ ((t * (p2 | 7)) >> 13)',
    defaultP1: 5,
    defaultP2: 7,
    author: 'xpansive',
  },
  {
    id: 'overdrive_funk',
    name: '08. Overdrive Funk',
    expr: '(t >> 7 | t | t >> 6) * (p1 | 4) + ((t >> 8) & (p2 | 16))',
    defaultP1: 4,
    defaultP2: 16,
    author: 'harism',
  },
];

/**
 * Evaluates 8 curated, musically rich canonical Bytebeat algorithms with interactive parameters p1, p2, returning [0..255].
 */
export function evaluateBytebeatSample(
  formulaIndex: number,
  t: number,
  p1: number,
  p2: number
): number {
  const idx = ((formulaIndex % BYTEBEAT_FORMULAS.length) + BYTEBEAT_FORMULAS.length) % BYTEBEAT_FORMULAS.length;
  const time = t | 0;
  const param1 = p1 | 0;
  const param2 = p2 | 0;

  let val = 0;
  switch (idx) {
    case 0:
      val = (time * (param1 || 5) & (time >> 7)) | (time * (param2 || 3) & (time >> 10));
      break;
    case 1:
      val = ((time >> 6 | time | (time >> (time >> 16))) * (param1 || 10) + ((time >> 11) & (param2 || 7)));
      break;
    case 2:
      val = (time * 5 & time >> 7) | (time * 3 & time >> (param1 || 10)) | (time * (param2 || 2) & time >> 8);
      break;
    case 3:
      val = ((time >> 7 | time | time >> 6) * (param1 || 10) + ((time >> (param2 || 10)) & time));
      break;
    case 4:
      val = (time * (0xCA98 >> ((time >> 9) & 14) & 15)) | (time >> (param1 || 8));
      break;
    case 5:
      val = (time * (((time >> 9) | (time >> 13)) & (param1 || 15)) & (param2 || 129));
      break;
    case 6:
      val = ((time * 3) & (time >> 10)) ^ ((time * (param1 || 5)) >> 11) ^ ((time * (param2 || 7)) >> 13);
      break;
    default:
      val = ((time >> 7 | time | time >> 6) * (param1 || 4) + ((time >> 8) & (param2 || 16)));
      break;
  }

  return (val | 0) & 255;
}

/**
 * 1-pole highpass DC blocker filter (pole = 0.995) to eliminate speaker pops and non-zero DC offsets.
 * Difference equation: y[n] = x[n] - x[n-1] + R * y[n-1].
 */
export function applyDcBlocker(
  sampleNorm: number,
  prevX: number,
  prevY: number,
  pole = 0.995
): DcBlockerResult {
  const y = sampleNorm - prevX + pole * prevY;
  return {
    y: Number.isFinite(y) ? y : 0.0,
    nextX: sampleNorm,
    nextY: Number.isFinite(y) ? y : 0.0,
  };
}

/**
 * Authentic NES 2A03 15-bit Linear Feedback Shift Register (LFSR) noise generator.
 * Taps: bit 0 and bit 1 in normal mode; bit 0 and bit 6 in periodic / metallic mode.
 */
export function stepLfsr15(
  state: number,
  metallicMode: boolean
): Lfsr15Result {
  const s = (state & 0x7fff) || 0x0001;
  const bit0 = s & 1;
  const bitOther = (s >> (metallicMode ? 6 : 1)) & 1;
  const feedback = bit0 ^ bitOther;
  const nextState = ((s >> 1) | (feedback << 14)) & 0x7fff;
  return {
    nextState,
    out: bit0,
  };
}

/**
 * Sample-accurate chiptune voice renderer with NES triangle staircase, variable duty pulse,
 * 2-operator FM, and bitcrusher quantization.
 */
export function synthesizeChiptuneVoicePcm(
  waveType: ChiptuneWaveType,
  freqHz: number,
  durationSec: number,
  sampleRate: number,
  bitcrushBits: number
): Float32Array {
  const sr = Math.max(8000, sampleRate || 44100);
  const dur = Math.max(0.005, durationSec || 0.1);
  const length = Math.floor(sr * dur);
  const out = new Float32Array(length);

  const safeFreq = Math.max(20, Math.min(sr * 0.45, freqHz || 440));
  const phaseInc = safeFreq / sr;
  let phase = 0.0;
  let lfsrState = 0x5555;

  const duty = waveType === 'pulse12' ? 0.125 : waveType === 'pulse25' ? 0.25 : 0.50;
  const steps = (bitcrushBits >= 1 && bitcrushBits <= 15) ? Math.pow(2, bitcrushBits - 1) : 0;
  const attackSamples = Math.max(1, Math.floor(sr * 0.002));
  const noiseHoldSamples = Math.max(1, Math.round(sr / 12000));
  let heldNoise = -0.75;

  for (let i = 0; i < length; i++) {
    const t = i / sr;
    // Anti-click attack and exponential release
    const envAttack = Math.min(1.0, i / attackSamples);
    const envRelease = Math.max(0.0, 1.0 - (i / length) * 0.96);
    const env = envAttack * envRelease;

    phase = (phase + phaseInc) % 1.0;
    let s = 0.0;

    switch (waveType) {
      case 'pulse12':
      case 'pulse25':
      case 'pulse50':
        s = phase < duty ? 0.78 : -0.78;
        break;

      case 'triangle': {
        // Authentic NES 16-step staircase waveform (32-step cycle: 15 down, 15 up)
        const step = Math.floor(phase * 32.0);
        const rawLevel = step < 16 ? (15 - step) : (step - 16);
        s = (rawLevel / 7.5) - 1.0;
        break;
      }

      case 'noise': {
        if (i % noiseHoldSamples === 0) {
          const stepRes = stepLfsr15(lfsrState, false);
          lfsrState = stepRes.nextState;
          heldNoise = stepRes.out === 1 ? 0.75 : -0.75;
        }
        s = heldNoise;
        break;
      }

      case 'fm2op': {
        // 2-Operator Chowning FM chiptune voice (2:1 modulator ratio)
        const mod = Math.sin(Math.PI * 2.0 * (safeFreq * 2.0) * t);
        s = Math.sin(Math.PI * 2.0 * safeFreq * t + 2.2 * mod * env);
        break;
      }
    }

    s *= env;

    // Optional bitcrush amplitude quantization
    if (steps > 0) {
      s = Math.round(s * steps) / steps;
    }

    out[i] = Math.max(-1.0, Math.min(1.0, s));
  }

  return out;
}
