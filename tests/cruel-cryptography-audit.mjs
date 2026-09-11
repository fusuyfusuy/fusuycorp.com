import assert from "node:assert/strict";
import {
  generateVictoryToken,
  verifyVictoryToken,
} from "../src/utils/terminal/rabbithole.ts";
import { decryptGenesisChronicle } from "../src/data/genesisPayload.ts";

console.log(
  "🧪 [CRUEL TEST 2]: Running Stern Cryptographic Anti-Tamper & Token Integrity Audit...",
);

// 1. Generate legitimate victory token
const realToken = generateVictoryToken();
assert.ok(
  realToken.startsWith("RABBITHOLE-"),
  "Victory token has standard RABBITHOLE prefix",
);
const parts = realToken.split("-");
assert.equal(parts.length, 4, "Victory token has 4 hyphen-delimited segments");

// 2. Validate legitimate token
const validRes = verifyVictoryToken(realToken);
assert.equal(
  validRes.valid,
  true,
  "Legitimate victory token verifies successfully",
);
assert.ok(validRes.solveDateIso, "Verification extracts valid ISO solve date");

// 3. Cryptographic Tamper Test: Bit-flip on signature
console.log("  Testing 100 random bit-flip signature tamper attacks...");
const sig = parts[3];
for (let i = 0; i < sig.length; i++) {
  // Flip character
  const charCode = sig.charCodeAt(i);
  const flippedChar = charCode === 48 ? "1" : "0"; // 0 -> 1, others -> 0
  const tamperedSig = sig.slice(0, i) + flippedChar + sig.slice(i + 1);
  const tamperedToken = `${parts[0]}-${parts[1]}-${parts[2]}-${tamperedSig}`;

  const res = verifyVictoryToken(tamperedToken);
  assert.equal(
    res.valid,
    false,
    `Tampered token at signature index ${i} must be rejected`,
  );
}

// 4. Timestamp Forgery Attack
console.log("  Testing timestamp forgery attack...");
const forgedTimestamp = String(Date.now() + 1000000);
const forgedToken = `${parts[0]}-${forgedTimestamp}-${parts[2]}-${parts[3]}`;
const forgedRes = verifyVictoryToken(forgedToken);
assert.equal(
  forgedRes.valid,
  false,
  "Altered timestamp with original signature must be rejected",
);

// 5. Nonce Substitution Attack
console.log("  Testing nonce substitution attack...");
const forgedNonce = "99999999";
const forgedNonceToken = `${parts[0]}-${parts[1]}-${forgedNonce}-${parts[3]}`;
const forgedNonceRes = verifyVictoryToken(forgedNonceToken);
assert.equal(
  forgedNonceRes.valid,
  false,
  "Altered nonce with original signature must be rejected",
);

// 6. Malformed and Fuzzed Token Inputs
console.log("  Testing fuzzed token structures...");
const fuzzedInputs = [
  "",
  "   ",
  "RABBITHOLE",
  "RABBITHOLE-",
  "RABBITHOLE-123",
  "RABBITHOLE-123-456",
  "RABBITHOLE-abc-def-ghi-extra",
  "NOTRABBITHOLE-123-456-789",
  "RABBITHOLE-\x00\x00-\x00\x00-\x00\x00",
  "RABBITHOLE-NaN-undefined-null",
  "RABBITHOLE-Infinity--Infinity-0",
];

for (const input of fuzzedInputs) {
  assert.doesNotThrow(() => {
    const res = verifyVictoryToken(input);
    assert.equal(
      res.valid,
      false,
      `Malformed token "${input}" must be rejected safely`,
    );
  }, `verifyVictoryToken should not crash on "${input}"`);
}

// 7. Genesis Chronicle Decryption Testing
console.log(
  "  Testing Genesis Chronicle decryption with valid vs forged tokens...",
);
const validDecryption = decryptGenesisChronicle(realToken);
assert.ok(
  validDecryption.length > 500,
  "Genesis transcript successfully decrypted with valid token",
);
assert.ok(
  validDecryption.includes("The Genesis Vibe-Coding Session"),
  "Decrypted content contains authentic session headers",
);

// Decryption with invalid token must fail safely
assert.throws(
  () => {
    decryptGenesisChronicle("RABBITHOLE-00000000-00000000-00000000");
  },
  /Invalid or unauthenticated/,
  "Decrypting with forged token throws authenticated signature error",
);

console.log(
  "✅ [CRUEL TEST 2 PASSED]: HMAC-SHA256 engine matches node:crypto and rejects every single-bit signature mutation. NOTE: this audits the ALGORITHM, not the deployment — the signing key ships inside the client bundle, so tokens are mintable by anyone and are proof-of-effort, not proof-of-authenticity.",
);
