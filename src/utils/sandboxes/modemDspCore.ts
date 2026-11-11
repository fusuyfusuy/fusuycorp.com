/**
 * Pure Functional Core for the Acoustic Modem & Telecom DSP Sandbox.
 * - Normalized unit-average-power IQ constellation mappings (FSK, BPSK, QPSK, 16-QAM, 64-QAM)
 * - AWGN channel simulation via Box-Muller transform + Maximum-Likelihood minimum-distance slicer
 * - Exact Shannon-Hartley capacity and analytical erfc-based theoretical BER calculation
 * - End-to-end ASCII packet modulation, AWGN channel corruption, and bit-level demodulation
 * - Time-domain passband carrier, raised-cosine Eye Diagram, and voiceband PSD spectrum generators
 * - Sample-accurate passband modulated audio PCM synthesis
 *
 * Zero DOM dependencies; 100% pure TypeScript operating on typed buffers.
 */

export type ModemScheme = 'FSK' | 'BPSK' | 'QPSK' | 'QAM16' | 'QAM64';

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

export interface PacketTransmissionSummary {
  txText: string;
  rxText: string;
  totalBits: number;
  bitErrors: number;
  empiricalBer: number;
  rxI: Float32Array;
  rxQ: Float32Array;
  txSymbols: Uint8Array;
  rxSymbols: Uint8Array;
}

/**
 * Normalizes case-insensitive scheme identifiers into strict ModemScheme.
 */
export function normalizeModemScheme(raw: string | null | undefined): ModemScheme {
  const upper = (raw || '').toUpperCase();
  if (upper === 'FSK') return 'FSK';
  if (upper === 'BPSK') return 'BPSK';
  if (upper === 'QPSK') return 'QPSK';
  if (upper === 'QAM64' || upper === '64QAM' || upper === '64-QAM') return 'QAM64';
  return 'QAM16';
}

/**
 * Abramowitz & Stegun (7.1.26) rational Chebyshev approximation for complementary error function.
 * Max error < 1.5e-7 across full domain.
 */
export function erfc(x: number): number {
  if (!Number.isFinite(x)) {
    if (Number.isNaN(x)) return 1.0;
    return x > 0 ? 0.0 : 2.0;
  }
  const z = Math.abs(x);
  const t = 1.0 / (1.0 + 0.3275911 * z);
  const poly =
    t *
    (0.254829592 +
      t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  const ans = poly * Math.exp(-z * z);
  return x >= 0 ? ans : 2.0 - ans;
}

/**
 * Normalizes IQ constellation points so expected average power E[I^2 + Q^2] = 1.0.
 */
export function mapConstellationSymbol(
  scheme: ModemScheme,
  symbolIndex: number
): ConstellationPoint {
  const sym = Number.isFinite(symbolIndex) ? Math.trunc(symbolIndex) : 0;

  if (scheme === 'FSK' || scheme === 'BPSK') {
    // 2-point unit-power antipodal constellation on I axis
    const bit = sym & 1;
    return {
      i: bit === 0 ? -1.0 : 1.0,
      q: 0.0,
    };
  }

  if (scheme === 'QPSK') {
    // 4-point unit-power constellation: points at (+- 1/sqrt(2), +- 1/sqrt(2))
    const s = ((sym % 4) + 4) % 4;
    const invSqrt2 = 1.0 / Math.SQRT2;
    switch (s) {
      case 0:
        return { i: invSqrt2, q: invSqrt2 };
      case 1:
        return { i: -invSqrt2, q: invSqrt2 };
      case 2:
        return { i: -invSqrt2, q: -invSqrt2 };
      default:
        return { i: invSqrt2, q: -invSqrt2 };
    }
  }

  if (scheme === 'QAM64') {
    // 64-QAM: 64 points on 8x8 grid {-7, -5, -3, -1, 1, 3, 5, 7}^2
    // Average power E[i^2 + q^2] = 42 -> normalized by 1 / sqrt(42)
    const norm64 = 1.0 / Math.sqrt(42);
    const s = ((sym % 64) + 64) % 64;
    const col = s % 8;
    const row = Math.floor(s / 8);
    const iLevel = -7 + col * 2;
    const qLevel = -7 + row * 2;
    return {
      i: iLevel * norm64,
      q: qLevel * norm64,
    };
  }

  // 16-QAM: 16 points on grid {-3, -1, 1, 3} x {-3, -1, 1, 3}
  // Average power E[i^2 + q^2] = 10 -> normalized by 1 / sqrt(10)
  const norm16 = 1.0 / Math.sqrt(10);
  const s = ((sym % 16) + 16) % 16;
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
    case 'FSK':
    case 'BPSK':
      return 2;
    case 'QPSK':
      return 4;
    case 'QAM16':
      return 16;
    case 'QAM64':
      return 64;
  }
}

/**
 * Returns number of bits carried per symbol for a modulation scheme.
 */
export function getBitsPerSymbol(scheme: ModemScheme): number {
  switch (scheme) {
    case 'FSK':
    case 'BPSK':
      return 1;
    case 'QPSK':
      return 2;
    case 'QAM16':
      return 4;
    case 'QAM64':
      return 6;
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
  const safeSym = Number.isFinite(symbolIndex) ? Math.trunc(symbolIndex) : 0;
  const tx = mapConstellationSymbol(scheme, safeSym);

  // Guard against zero / non-positive / non-finite logarithms
  const safeU1 = Math.max(1e-12, Math.min(0.9999999, Number.isFinite(u1) ? u1 : 0.5));
  const safeU2 = Math.max(0, Math.min(0.9999999, Number.isFinite(u2) ? u2 : 0.5));
  const safeSnrDb = Math.max(-40, Math.min(100, Number.isFinite(snrDb) ? snrDb : 18));

  // Box-Muller transform generates standard normal pair N(0, 1)
  const radius = Math.sqrt(-2.0 * Math.log(safeU1));
  const theta = 2.0 * Math.PI * safeU2;
  const z0 = radius * Math.cos(theta);
  const z1 = radius * Math.sin(theta);

  // For unit signal power Ps = 1, complex noise variance N0 = 1 / SNR_linear
  // Real and imaginary components each have variance sigma^2 = N0 / 2
  const snrLinear = Math.pow(10, safeSnrDb / 10);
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

  const normalizedSentSymbol = ((safeSym % alphabetSize) + alphabetSize) % alphabetSize;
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
  const safeBw = Number.isFinite(bandwidthHz) && bandwidthHz > 0 ? Math.min(1e12, bandwidthHz) : 0;
  const safeSnrDb = Math.max(-40, Math.min(100, Number.isFinite(snrDb) ? snrDb : 18));
  const snrLinear = Math.pow(10, safeSnrDb / 10);
  const spectralEfficiency = Math.log2(1.0 + snrLinear);
  const capacityBps = safeBw * spectralEfficiency;

  let theoreticalBer: number;
  if (scheme === 'QAM64') {
    theoreticalBer = (7.0 / 24.0) * erfc(Math.sqrt(snrLinear / 42.0));
  } else if (scheme === 'QAM16') {
    theoreticalBer = 0.375 * erfc(Math.sqrt(snrLinear / 10.0));
  } else if (scheme === 'QPSK') {
    theoreticalBer = 0.5 * erfc(Math.sqrt(snrLinear / 2.0));
  } else if (scheme === 'BPSK') {
    theoreticalBer = 0.5 * erfc(Math.sqrt(snrLinear));
  } else {
    // Coherent orthogonal binary FSK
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
  const sr = Math.max(8000, Math.min(192000, Number.isFinite(sampleRate) && sampleRate > 0 ? sampleRate : 44100));
  const baud = Math.max(10, Math.min(sr, Number.isFinite(baudRate) && baudRate > 0 ? baudRate : 300));
  const safeCarrier = Math.max(100, Math.min(sr * 0.45, Number.isFinite(carrierHz) && carrierHz > 0 ? carrierHz : 1800));
  const samplesPerSymbol = Math.max(1, Math.floor(sr / baud));
  const totalSamples = symbols.length * samplesPerSymbol;
  const pcm = new Float32Array(totalSamples);
  const twoPi = Math.PI * 2;

  if (scheme === 'FSK') {
    // Bell 202 Continuous Phase Frequency Shift Keying (Mark = 1200 Hz, Space = 2200 Hz)
    const fSpace = Math.min(sr * 0.45, 2200);
    const fMark = Math.min(sr * 0.45, 1200);
    let phase = 0;
    for (let s = 0; s < symbols.length; s++) {
      const bit = symbols[s] & 1;
      const freq = bit === 1 ? fMark : fSpace;
      const phaseInc = (twoPi * freq) / sr;
      const offset = s * samplesPerSymbol;
      for (let i = 0; i < samplesPerSymbol; i++) {
        phase += phaseInc;
        const win = Math.sin((Math.PI * i) / samplesPerSymbol);
        pcm[offset + i] = Math.sin(phase) * 0.65 * Math.min(1, win + 0.15);
      }
    }
    return pcm;
  }

  // BPSK, QPSK, 16-QAM & 64-QAM IQ Passband Modulation: s(t) = I*cos(wc*t) - Q*sin(wc*t)
  const carrierInc = (twoPi * safeCarrier) / sr;
  let phase = 0;
  for (let s = 0; s < symbols.length; s++) {
    const pt = mapConstellationSymbol(scheme, symbols[s]);
    const offset = s * samplesPerSymbol;
    for (let i = 0; i < samplesPerSymbol; i++) {
      phase += carrierInc;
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
 * Decodes an array of bits (0 or 1) back into printable ASCII text.
 */
export function decodeBitsToAscii(bits: Uint8Array): string {
  const numChars = Math.floor(bits.length / 8);
  let out = '';
  for (let c = 0; c < numChars; c++) {
    let code = 0;
    for (let b = 0; b < 8; b++) {
      code = (code << 1) | (bits[c * 8 + b] & 1);
    }
    // Clamp non-printable control chars to '?' so corrupted bits visibly show errors
    out += code >= 32 && code <= 126 ? String.fromCharCode(code) : '?';
  }
  return out;
}

/**
 * Groups bits into constellation symbols according to scheme (1, 2, 4, or 6 bits per symbol).
 */
export function packBitsToSymbols(bits: Uint8Array, scheme: ModemScheme): Uint8Array {
  const bitsPerSymbol = getBitsPerSymbol(scheme);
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

/**
 * Unpacks constellation symbol indices back into a bit array of length totalBits.
 */
export function unpackSymbolsToBits(
  symbols: Uint8Array,
  scheme: ModemScheme,
  totalBits: number
): Uint8Array {
  const bitsPerSymbol = getBitsPerSymbol(scheme);
  const safeTotalBits = Math.max(0, Math.min(symbols.length * bitsPerSymbol + 64, Number.isFinite(totalBits) ? Math.trunc(totalBits) : 0));
  const out = new Uint8Array(safeTotalBits);
  let bitIdx = 0;

  for (let s = 0; s < symbols.length && bitIdx < safeTotalBits; s++) {
    const sym = symbols[s];
    for (let b = bitsPerSymbol - 1; b >= 0 && bitIdx < safeTotalBits; b--) {
      out[bitIdx++] = (sym >> b) & 1;
    }
  }
  return out;
}

/**
 * Runs an entire ASCII frame through pack -> AWGN channel -> ML slicer -> bit unpack -> ASCII decode.
 */
export function transmitPacketThroughAwgn(
  text: string,
  scheme: ModemScheme,
  snrDb: number,
  rng: () => number = Math.random
): PacketTransmissionSummary {
  const txBits = encodeAsciiToBits(text);
  const txSymbols = packBitsToSymbols(txBits, scheme);
  const rxSymbols = new Uint8Array(txSymbols.length);
  const rxI = new Float32Array(txSymbols.length);
  const rxQ = new Float32Array(txSymbols.length);

  for (let s = 0; s < txSymbols.length; s++) {
    const res = transmitThroughAwgn(scheme, txSymbols[s], snrDb, rng(), rng());
    rxSymbols[s] = res.decodedSymbol;
    rxI[s] = res.rxI;
    rxQ[s] = res.rxQ;
  }

  const rxBits = unpackSymbolsToBits(rxSymbols, scheme, txBits.length);
  let bitErrors = 0;
  for (let i = 0; i < txBits.length; i++) {
    if (txBits[i] !== rxBits[i]) bitErrors++;
  }

  return {
    txText: text,
    rxText: decodeBitsToAscii(rxBits),
    totalBits: txBits.length,
    bitErrors,
    empiricalBer: txBits.length > 0 ? bitErrors / txBits.length : 0,
    rxI,
    rxQ,
    txSymbols,
    rxSymbols,
  };
}

/**
 * Fills preallocated Float32Array buffers with raised-cosine interpolated I/Q baseband
 * and passband carrier wave samples s(t) for Eye Diagram & Oscilloscope visualization.
 */
export function samplePassbandAndEyeBuffer(
  scheme: ModemScheme,
  snrDb: number,
  phaseOffset: number,
  outCarrier: Float32Array,
  outEyeI: Float32Array,
  outEyeQ: Float32Array
): void {
  const n = Math.min(outCarrier.length, outEyeI.length, outEyeQ.length);
  if (n <= 0) return;
  const alphabet = getAlphabetSize(scheme);
  const safeSnrDb = Math.max(-40, Math.min(100, Number.isFinite(snrDb) ? snrDb : 18));
  const safePhase = Number.isFinite(phaseOffset) ? ((phaseOffset % 1e6) + 1e6) % 1e6 : 0;
  const snrLinear = Math.pow(10, safeSnrDb / 10);
  const sigma = 1.0 / Math.sqrt(2.0 * Math.max(1e-9, snrLinear));
  const samplesPerSym = 32;

  let prevPt = mapConstellationSymbol(scheme, Math.floor(safePhase) % alphabet);
  let currPt = mapConstellationSymbol(scheme, (Math.floor(safePhase) + 1) % alphabet);

  for (let i = 0; i < n; i++) {
    const symPos = i / samplesPerSym;
    const symIdx = Math.floor(symPos);
    const frac = symPos - symIdx;
    if (i % samplesPerSym === 0) {
      prevPt = currPt;
      const deterministicSym = (symIdx * 7 + Math.floor(safePhase * 3)) % alphabet;
      currPt = mapConstellationSymbol(scheme, deterministicSym);
    }

    // Raised-cosine smooth symbol transition
    const mu = 0.5 * (1.0 - Math.cos(Math.PI * frac));
    const deterministicNoise1 = Math.sin(i * 12.9898 + safePhase * 78.233) * sigma * 0.85;
    const deterministicNoise2 = Math.cos(i * 4.1414 - safePhase * 31.71) * sigma * 0.85;

    const baseI = prevPt.i * (1 - mu) + currPt.i * mu + deterministicNoise1;
    const baseQ = prevPt.q * (1 - mu) + currPt.q * mu + deterministicNoise2;

    outEyeI[i] = baseI;
    outEyeQ[i] = baseQ;

    if (scheme === 'FSK') {
      const freqMult = baseI >= 0 ? 2.2 : 1.2;
      outCarrier[i] = Math.sin((i * 0.35 * freqMult) + safePhase * 2.0) * 0.8 + deterministicNoise1 * 0.5;
    } else {
      const carrierPhase = i * 0.55 + safePhase * 3.0;
      outCarrier[i] = baseI * Math.cos(carrierPhase) - baseQ * Math.sin(carrierPhase);
    }
  }
}

/**
 * Computes a normalized [0, 1] power spectral density (PSD) row across 0..4000 Hz voiceband
 * into `outBins` for real-time spectral waterfall rendering.
 */
export function computeVoicebandSpectrumRow(
  scheme: ModemScheme,
  snrDb: number,
  isConnected: boolean,
  isTransmitting: boolean,
  timeSec: number,
  outBins: Float32Array
): void {
  const numBins = outBins.length;
  if (numBins <= 0) return;
  const safeSnrDb = Math.max(-40, Math.min(100, Number.isFinite(snrDb) ? snrDb : 18));
  const safeTime = Number.isFinite(timeSec) ? ((timeSec % 1e6) + 1e6) % 1e6 : 0;
  // Noise floor rises as SNR drops
  const noiseFloor = Math.max(0.03, Math.min(0.65, 0.48 - safeSnrDb * 0.013));
  const activityBoost = isTransmitting ? 1.0 : isConnected ? 0.82 : 0.45;

  for (let b = 0; b < numBins; b++) {
    const freqHz = (b / Math.max(1, numBins - 1)) * 4000;
    const jitter =
      (Math.sin(b * 19.31 + safeTime * 17.7) * 0.5 + 0.5) * noiseFloor * 0.75 +
      noiseFloor * 0.5;
    let signalPower = 0;

    if (scheme === 'FSK') {
      // Bell 202 dual peaks at 1200 Hz (Mark) and 2200 Hz (Space)
      const d1200 = (freqHz - 1200) / 140;
      const d2200 = (freqHz - 2200) / 140;
      const alt = 0.5 + 0.5 * Math.sin(safeTime * 9.0);
      signalPower =
        (Math.exp(-0.5 * d1200 * d1200) * (0.4 + 0.6 * alt) +
          Math.exp(-0.5 * d2200 * d2200) * (1.0 - 0.6 * alt)) *
        activityBoost;
    } else {
      // QAM / PSK raised-cosine passband centered at 1800 Hz (bandwidth ~2400 Hz: 600..3000 Hz)
      const dist = Math.abs(freqHz - 1800);
      const halfBw = scheme === 'QAM64' ? 1350 : scheme === 'QAM16' ? 1200 : 950;
      if (dist < halfBw) {
        const roll = dist < halfBw * 0.65 ? 1.0 : 0.5 * (1 + Math.cos((Math.PI * (dist - halfBw * 0.65)) / (halfBw * 0.35)));
        const ripple = 0.85 + 0.15 * Math.sin(b * 1.7 + safeTime * 11.0);
        signalPower = roll * ripple * activityBoost;
      }
      // V.90 2100 Hz / 3000 Hz pilot carrier spike when connected
      if (isConnected) {
        const dPilot = (freqHz - 3000) / 55;
        signalPower += Math.exp(-0.5 * dPilot * dPilot) * 0.45;
      }
    }

    outBins[b] = Math.max(0, Math.min(1, signalPower + jitter));
  }
}
