#!/usr/bin/env node
import crypto from 'node:crypto';

export const SECRET_SALT = 'FUSUY_RABBITHOLE_GENESIS_2026_SALT_984392';

/**
 * Generate a Proof-of-Victory Token
 */
export function generateToken(timestampSec = Math.floor(Date.now() / 1000), nonceHex = null) {
  const tsHex = timestampSec.toString(16).toUpperCase().padStart(8, '0');
  const nonce = nonceHex || crypto.randomBytes(4).toString('hex').toUpperCase();
  const payload = `${tsHex}:${nonce}`;
  const hmac = crypto.createHmac('sha256', SECRET_SALT).update(payload).digest('hex').toUpperCase();
  const sig = hmac.slice(0, 8);
  return `RABBITHOLE-${tsHex}-${nonce}-${sig}`;
}

/**
 * Verify a Proof-of-Victory Token
 */
export function verifyToken(token) {
  if (!token || typeof token !== 'string') {
    return { valid: false, error: 'Token must be a non-empty string' };
  }

  const parts = token.trim().split('-');
  if (parts.length !== 4 || parts[0] !== 'RABBITHOLE') {
    return { valid: false, error: 'Malformed token structure. Expected: RABBITHOLE-<TS>-<NONCE>-<SIG>' };
  }

  const [_, tsHex, nonceHex, sigHex] = parts;
  if (!/^[0-9A-Fa-f]{8}$/.test(tsHex) || !/^[0-9A-Fa-f]{8}$/.test(nonceHex) || !/^[0-9A-Fa-f]{8}$/.test(sigHex)) {
    return { valid: false, error: 'Invalid hexadecimal segment formatting' };
  }

  const payload = `${tsHex.toUpperCase()}:${nonceHex.toUpperCase()}`;
  const expectedHmac = crypto.createHmac('sha256', SECRET_SALT).update(payload).digest('hex').toUpperCase();
  const expectedSig = expectedHmac.slice(0, 8);

  const isMatch = crypto.timingSafeEqual(
    Buffer.from(sigHex.toUpperCase(), 'utf-8'),
    Buffer.from(expectedSig, 'utf-8')
  );

  if (!isMatch) {
    return { valid: false, error: 'Cryptographic signature mismatch. Token is forged or invalid.' };
  }

  const timestampSec = parseInt(tsHex, 16);
  const solveDate = new Date(timestampSec * 1000);

  return {
    valid: true,
    timestampSec,
    solveDateIso: solveDate.toISOString(),
    solveDateLocal: solveDate.toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' }),
    nonce: nonceHex
  };
}

// CLI Execution if run directly
if (process.argv[1] && process.argv[1].endsWith('verify-token.mjs') && process.argv[2]) {
  const inputToken = process.argv[2];
  console.log(`\n======================================================`);
  console.log(`🕵️ VERIFYING EASTER EGG PROOF-OF-VICTORY TOKEN`);
  console.log(`Token: ${inputToken}`);
  console.log(`======================================================\n`);

  const result = verifyToken(inputToken);
  if (result.valid) {
    console.log(`✅ [STATUS: VALID MATHEMATICAL PROOF]`);
    console.log(`📅 Solved At (UTC):     ${result.solveDateIso}`);
    console.log(`📍 Solved At (Istanbul): ${result.solveDateLocal}`);
    console.log(`⏱️ Unix Timestamp:       ${result.timestampSec}`);
    console.log(`🎲 Nonce Entropy:        ${result.nonce}`);
    console.log(`\n🏆 User has genuinely conquered the Rabbithole ARG and reverse-engineered the shell bug!`);
  } else {
    console.log(`❌ [STATUS: INVALID / FORGED TOKEN]`);
    console.log(`Reason: ${result.error}`);
    process.exit(1);
  }
}
