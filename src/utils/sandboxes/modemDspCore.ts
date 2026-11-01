/**
 * Pure Functional Core for the Acoustic Modem & Telecom DSP Sandbox.
 * - Normalized unit-average-power IQ constellation mappings (FSK, QPSK, 16-QAM)
 * - AWGN channel simulation via Box-Muller transform + Maximum-Likelihood minimum-distance slicer
 * - Exact Shannon-Hartley capacity and analytical erfc-based theoretical BER calculation
 * - Sample-accurate passband modulated audio PCM synthesis
 * 
 * Zero DOM dependencies; 100% pure TypeScript operating on typed buffers.
 */

export type ModemScheme = 'FSK' | 'QPSK' | 'QAM16';

export interface ConstellationPoint {
  i: number;
  q: number;
}

export interface AwgnTransmissionResult {
  txI: number;
  txQ: number;
  rxI: number;
  rxQ: number;
  decodedSymbol: number;
  symbolError: boolean;
}

export interface ShannonMetrics {
  capacityBps: number;
  spectralEfficiency: number;
  theoreticalBer: number;
}

/**
 * Abramowitz & Stegun (7.1.26) rational Chebyshev approximation for complementary error function.
 * Max error < 1.5e-7 across full domain.
 */
export function erfc(x: number): number {
  const z = Math.abs(x);
  const t = 1.0 / (1.0 + 0.3275911 * z);
  const poly = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  const ans = poly * Math.exp(-z * z);
  return x >= 0 ? ans : 2.0 - ans;
}

/**
 * Normalizes IQ constellation points so expected average power E[I^2 + Q^2] = 1.0.
 */
export function mapConstellationSymbol(scheme: ModemScheme, symbolIndex: number): ConstellationPoint {
  if (scheme === 'FSK') {
    // 2-point unit-power constellation on I axis
    const bit = (symbolIndex & 1);
    return {
      i: bit === 0 ? -1.0 : 1.0,
      q: 0.0,
    };
  }

  if (scheme === 'QPSK') {
    // 4-point unit-power Gray constellation: points at (+- 1/sqrt(2), +- 1/sqrt(2))
    const s = ((symbolIndex % 4) + 4) % 4;
    const invSqrt2 = 1.0 / Math.SQRT2;
    switch (s) {
      case 0: return { i: invSqrt2, q: invSqrt2 };
      case 1: return { i: -invSqrt2, q: invSqrt2 };
      case 2: return { i: -invSqrt2, q: -invSqrt2 };
      default: return { i: invSqrt2, q: -invSqrt2 };
    }
  }

  // 16-QAM: 16 points on grid {-3, -1, 1, 3} x {-3, -1, 1, 3}
  // Average power E[i^2 + q^2] = 10 -> normalized by 1 / sqrt(10)
  const norm16 = 1.0 / Math.sqrt(10);
  const s = ((symbolIndex % 16) + 16) % 16;
  const col = s % 4;
  const row = Math.floor(s / 4);
  const grid = [-3, -1, 1, 3];
  return {
    i: grid[col] * norm16,
    q: grid[row] * norm16,
  };
}

/**
 * Returns constellation size (number of alphabet symbols) for a modulation scheme.
 */
export function getAlphabetSize(scheme: ModemScheme): number {
  switch (scheme) {
    case 'FSK': return 2;
    case 'QPSK': return 4;
    case 'QAM16': return 16;
  }
}

/**
 * Transmits a single symbol through an Additive White Gaussian Noise (AWGN) channel
 * parameterized by SNR in dB, using uniform variates u1, u2 in (0, 1].
 * Decodes via maximum-likelihood Euclidean minimum-distance slicer.
 */
export function transmitThroughAwgn(
  scheme: ModemScheme,
  symbolIndex: number,
  snrDb: number,
  u1: number,
  u2: number
): AwgnTransmissionResult {
  const tx = mapConstellationSymbol(scheme, symbolIndex);
  
  // Guard against zero / non-positive logarithms
  const safeU1 = Math.max(1e-12, Math.min(0.9999999, u1));
  const safeU2 = Math.max(0, Math.min(0.9999999, u2));

  // Box-Muller transform generates standard normal pair N(0, 1)
  const radius = Math.sqrt(-2.0 * Math.log(safeU1));
  const theta = 2.0 * Math.PI * safeU2;
  const z0 = radius * Math.cos(theta);
  const z1 = radius * Math.sin(theta);

  // For unit signal power Ps = 1, complex noise variance N0 = 1 / SNR_linear
  // Real and imaginary components each have variance sigma^2 = N0 / 2
  const snrLinear = Math.pow(10, snrDb / 10);
  const sigma = 1.0 / Math.sqrt(2.0 * Math.max(1e-9, snrLinear));

  const rxI = tx.i + z0 * sigma;
  const rxQ = tx.q + z1 * sigma;

  // Maximum-likelihood minimum Euclidean distance detector
  const alphabetSize = getAlphabetSize(scheme);
  let bestSymbol = 0;
  let minDistanceSq = Infinity;

  for (let k = 0; k < alphabetSize; k++) {
    const pt = mapConstellationSymbol(scheme, k);
    const di = pt.i - rxI;
    const dq = pt.q - rxQ;
    const distSq = di * di + dq * dq;
    if (distSq < minDistanceSq) {
      minDistanceSq = distSq;
      bestSymbol = k;
    }
  }

  const normalizedSentSymbol = ((symbolIndex % alphabetSize) + alphabetSize) % alphabetSize;
  return {
    txI: tx.i,
    txQ: tx.q,
    rxI,
    rxQ,
    decodedSymbol: bestSymbol,
    symbolError: bestSymbol !== normalizedSentSymbol,
  };
}

/**
 * Computes exact Shannon-Hartley channel capacity and analytical theoretical BER.
 */
export function computeShannonMetrics(
  bandwidthHz: number,
  snrDb: number,
  scheme: ModemScheme
): ShannonMetrics {
  const snrLinear = Math.pow(10, snrDb / 10);
  const capacityBps = bandwidthHz * Math.log2(1.0 + snrLinear);
  const spectralEfficiency = Math.log2(1.0 + snrLinear);

  let theoreticalBer: number;
  if (scheme === 'QAM16') {
    // 16-QAM theoretical BER approximation
    theoreticalBer = 0.375 * erfc(Math.sqrt(snrLinear / 10.0));
  } else if (scheme === 'QPSK') {
    // QPSK theoretical BER
    theoreticalBer = 0.5 * erfc(Math.sqrt(snrLinear / 2.0));
  } else {
    // FSK theoretical coherent/orthogonal BER
    theoreticalBer = 0.5 * erfc(Math.sqrt(snrLinear / 4.0));
  }

  return {
    capacityBps,
    spectralEfficiency,
    theoreticalBer: Math.max(0, Math.min(0.5, theoreticalBer)),
  };
}

/**
 * Synthesizes a clean passband modulated carrier audio buffer (Float32Array) for audible modem telemetry.
 */
export function synthesizeModemFramePcm(
  scheme: ModemScheme,
  symbols: Uint8Array,
  sampleRate: number,
  baudRate: number,
  carrierHz: number
): Float32Array {
  const sr = Math.max(8000, sampleRate || 44100);
  const baud = Math.max(10, baudRate || 300);
  const samplesPerSymbol = Math.max(1, Math.floor(sr / baud));
  const totalSamples = symbols.length * samplesPerSymbol;
  const pcm = new Float32Array(totalSamples);
  const twoPi = Math.PI * 2;

  if (scheme === 'FSK') {
    // Continuous Phase Frequency Shift Keying (CPFSK)
    const f0 = carrierHz - baud * 0.5; // space
    const f1 = carrierHz + baud * 0.5; // mark
    let phase = 0;
    for (let s = 0; s < symbols.length; s++) {
      const bit = symbols[s] & 1;
      const freq = bit === 0 ? f0 : f1;
      const phaseInc = (twoPi * freq) / sr;
      const offset = s * samplesPerSymbol;
      for (let i = 0; i < samplesPerSymbol; i++) {
        phase += phaseInc;
        // Window edges to prevent click
        const win = Math.sin((Math.PI * i) / samplesPerSymbol);
        pcm[offset + i] = Math.sin(phase) * 0.65 * Math.min(1, win + 0.15);
      }
    }
    return pcm;
  }

  // QPSK & 16-QAM IQ Passband Modulation: s(t) = I*cos(wc*t) - Q*sin(wc*t)
  const carrierInc = (twoPi * carrierHz) / sr;
  let phase = 0;
  for (let s = 0; s < symbols.length; s++) {
    const pt = mapConstellationSymbol(scheme, symbols[s]);
    const offset = s * samplesPerSymbol;
    for (let i = 0; i < samplesPerSymbol; i++) {
      phase += carrierInc;
      // Raised cosine pulse shape
      const env = 0.5 * (1.0 - Math.cos((twoPi * i) / samplesPerSymbol));
      const sT = pt.i * Math.cos(phase) - pt.q * Math.sin(phase);
      pcm[offset + i] = sT * env * 0.75;
    }
  }

  return pcm;
}

/**
 * Encodes ASCII string into an array of bits (0 or 1).
 */
export function encodeAsciiToBits(text: string): Uint8Array {
  const bits = new Uint8Array(text.length * 8);
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i) & 0xff;
    for (let b = 0; b < 8; b++) {
      bits[i * 8 + (7 - b)] = (code >> b) & 1;
    }
  }
  return bits;
}

/**
 * Groups bits into constellation symbols according to scheme (1, 2, or 4 bits per symbol).
 */
export function packBitsToSymbols(bits: Uint8Array, scheme: ModemScheme): Uint8Array {
  const bitsPerSymbol = scheme === 'FSK' ? 1 : scheme === 'QPSK' ? 2 : 4;
  const numSymbols = Math.ceil(bits.length / bitsPerSymbol);
  const symbols = new Uint8Array(numSymbols);

  for (let s = 0; s < numSymbols; s++) {
    let val = 0;
    for (let b = 0; b < bitsPerSymbol; b++) {
      const bitIdx = s * bitsPerSymbol + b;
      const bit = bitIdx < bits.length ? bits[bitIdx] : 0;
      val = (val << 1) | (bit & 1);
    }
    symbols[s] = val;
  }

  return symbols;
}
