/**
 * Victory Proofer Cryptographic Envelope Pure Functional Core.
 * - Token envelope structural validation (RABBITHOLE-<TS>-<NONCE>-<SIG>)
 * - Shannon byte-entropy analysis for quantum randomness verification
 * - Boundary parsing and payload/signature separation
 */

export interface TokenEnvelopeInspection {
  trimmed: string;
  validFormat: boolean;
  prefix: string;
  payloadHex: string;
  signatureHex: string;
  entropyBitsPerByte: number;
}

/**
 * Computes Shannon information entropy in bits per character/byte:
 * H = - ∑ p_i * log2(p_i)
 */
export function computeShannonEntropy(str: string): number {
  if (!str || str.length === 0) return 0;

  const counts: Record<string, number> = {};
  const len = str.length;

  for (let i = 0; i < len; i++) {
    const ch = str[i];
    counts[ch] = (counts[ch] || 0) + 1;
  }

  let entropy = 0;
  for (const ch in counts) {
    const p = counts[ch] / len;
    entropy -= p * Math.log2(p);
  }

  return entropy;
}

/**
 * Inspects raw token input envelope for cryptographic formatting and entropy.
 */
export function inspectTokenEnvelope(rawInput: string): TokenEnvelopeInspection {
  const trimmed = (rawInput || '').trim();
  const parts = trimmed.split('-');

  const validFormat =
    parts.length === 4 &&
    parts[0].toUpperCase() === 'RABBITHOLE' &&
    /^[0-9A-Fa-f]{8}$/.test(parts[1]) &&
    /^[0-9A-Fa-f]{8}$/.test(parts[2]) &&
    /^[0-9A-Fa-f]{8}$/.test(parts[3]);

  const prefix = parts.length > 0 ? parts[0] : '';
  const payloadHex = parts.length >= 3 ? `${parts[1]}-${parts[2]}` : '';
  const signatureHex = parts.length >= 4 ? parts[3] : '';

  const entropyBitsPerByte = computeShannonEntropy(trimmed);

  return {
    trimmed,
    validFormat,
    prefix,
    payloadHex,
    signatureHex,
    entropyBitsPerByte,
  };
}
