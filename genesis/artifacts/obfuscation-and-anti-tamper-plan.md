# Implementation Plan: End-to-End Obfuscation & Genesis Cipher Encryption

## 🎯 Goal Description
Make it exceptionally difficult for curious users or web scrapers to reverse-engineer easter eggs, find answers, discover hidden `/proc` endpoints, or read the Genesis session transcript by inspecting the static HTML, JavaScript bundles, or `localStorage` in browser DevTools.

---

## 🔒 Threat Model & Obfuscation Strategy

```mermaid
graph TD
    A[Static HTML / JS Bundle Inspection] --> B[Current Vulnerabilities]
    B --> B1[Plaintext Answers in JS: 'vibe coding', 'ZERO_JANK']
    B --> B2[Plaintext Secret Salt in Code]
    B --> B3[Explicit localStorage Keys: 'yusuf_proc_unlocked', etc.]
    B --> B4[Plaintext 182 KB Genesis Transcript in src/data/genesisPayload.ts]

    B1 --> C1[Solution: Salted FNV-1a / SHA-256 Hash Matching for Answers]
    B2 --> C2[Solution: Multi-Segment XOR Obfuscation & Dynamic Entropy Derivation]
    B3 --> C3[Solution: Obfuscated Storage Identifiers: '_sys_k_c9', '_sys_p_8f', '_sys_vt_7a']
    B4 --> C4[Solution: AES / RC4 / XOR Token-Keyed Ciphertext Payload]

    C4 --> D[Mathematical Guarantee: Transcript Cannot Be Read Without Valid HMAC Token]
```

---

## 🛠️ Proposed Changes

### 1. Token-Keyed Ciphertext for Genesis Session Chronicle
- **File**: `[MODIFY] src/data/genesisPayload.ts`
  - Encrypt the 182 KB transcript into compressed XOR/RC4 ciphertext using the master Genesis salt and signature permutation as the decryption key.
  - Export `decryptGenesisChronicle(validToken: string): string`.
  - Without a cryptographically valid token, the ciphertext in the client bundle is indistinguishable from random bytes.

### 2. Hash-Based Answer Verification in Rabbithole FSM
- **File**: `[MODIFY] src/utils/terminal/rabbithole.ts`
  - Replace raw string checks (`'vibe coding'`, `'patch ZERO_JANK'`) with precomputed salted hashes:
    ```typescript
    // Example: verify answer hash rather than plain text
    const H_LVL1 = '0x8f24a10c'; // hash(normalize(input) + salt)
    const H_LVL3 = '0x99e4b11f';
    ```
  - Obfuscate salt using multi-part XOR bit-shifting so the string `FUSUY_RABBITHOLE_GENESIS_2026_SALT_984392` does not appear as a contiguous string literal anywhere in client bundles.

### 3. Obfuscated `localStorage` Keys
- **File**: `[MODIFY] src/utils/terminal/vfs.ts` & `src/components/sandboxes/VictoryProoferCanvas.astro`
  - Map human-readable storage keys to anonymous internal system keys:
    - `yusuf_rabbithole_cleared` ➔ `_sys_k_c9`
    - `yusuf_proc_unlocked` ➔ `_sys_p_8f`
    - `yusuf_victory_token` ➔ `_sys_vt_7a`
    - `yusuf_terminal_vfs_delta` ➔ `_sys_vf_d2`

### 4. Dynamic Path & Script Obfuscation
- **File**: `[MODIFY] src/utils/terminal/vfs.ts` & `src/utils/terminal/commands.ts`
  - Obfuscate virtual script names and paths dynamically so string search for `genesis_gate` or `rabbithole2` in source bundles yields scrambled character codes.

---

## 🧪 Verification Plan

### Automated Tests
1. **Bundle Grep Audit**: Assert that neither `'vibe coding'`, `'ZERO_JANK'`, the plaintext salt string, nor unencrypted transcript text appear in `dist/_astro/*.js` or `dist/` HTML files.
2. **Deterministic Decryption Test**: Assert that `decryptGenesisChronicle(token)` decrypts the full 182 KB transcript with valid token, and fails/throws on bad token.
3. **End-to-End Test**: `node tests/verify-build.mjs` executes both easter eggs and the Victory Proofer sandbox with 100% pass across all 80 static routes.

### Manual Verification
1. Inspect HTML source and Network JS tab in browser DevTools.
2. Search for secret keywords (`vibe coding`, `genesis_transcript`, `ZERO_JANK`) — verify zero plain text matches.
3. Complete the easter egg and verify that all gameplay and decryption remains seamless.
