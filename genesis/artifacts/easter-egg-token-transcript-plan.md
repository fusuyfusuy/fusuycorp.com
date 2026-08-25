# Easter Egg Proof-of-Victory Token & Genesis Transcript Delivery Plan

## 1. Objective & Overview
When a user discovers the `.zshrc` shell configuration bug, generates and executes `rabbithole.sh`, and successfully completes all 3 levels of the Rabbithole ARG:
1. **Genesis Session Transcript Archival**: Compile the complete chronological transcript of this entire 2,500-step pair programming session into a clean, human-readable markdown archive (`public/genesis-session-transcript.md` and `/home/fusuy/secret/genesis_transcript.md`).
2. **Cryptographic Proof-of-Victory Token Generation**: The terminal automatically generates a tamper-proof, mathematically verifiable token:
   `RABBITHOLE-<TIMESTAMP_HEX>-<NONCE_HEX>-<HMAC_SIGNATURE>`
3. **Verification Tooling for Yusuf**: A standalone verification CLI script (`scripts/verify-token.mjs`) allowing Yusuf to instantly authenticate any token received via email/DM, outputting the exact solve timestamp and validity.
4. **Permanent Idea & Architecture Record**: Document the full design in `.mimori/decisions.md` and `docs/easter-egg-proof-of-victory.md`.

---

## 2. Cryptographic Token Design Contract

### Token Specification
- **Format**: `RABBITHOLE-<HEX_TIMESTAMP>-<HEX_NONCE>-<HMAC_SIGNATURE_8HEX>`
  - `HEX_TIMESTAMP`: 32-bit hex encoding of `Math.floor(Date.now() / 1000)` (e.g. `68AB12CD`).
  - `HEX_NONCE`: 32-bit cryptographically secure random salt (e.g. `9F4E3A1C`).
  - `SECRET_SALT`: Hardcoded genesis secret key known to the system (`FUSUY_RABBITHOLE_GENESIS_2026_SALT_984392`).
  - `HMAC_SIGNATURE_8HEX`: First 8 hex characters of `HMAC_SHA256(HEX_TIMESTAMP + ":" + HEX_NONCE, SECRET_SALT)`.

### Verification Logic (`scripts/verify-token.mjs`)
```javascript
// Verification takes token string from command line arguments:
// node scripts/verify-token.mjs RABBITHOLE-68AB12CD-9F4E3A1C-E73F28B1
// 1. Splits token parts and verifies prefix and structure.
// 2. Recomputes HMAC_SHA256(timestampHex + ':' + nonceHex, SALT).
// 3. Compares signature using timing-safe comparison.
// 4. Decodes timestamp into human-readable ISO / local date.
// 5. Outputs: [VALID] Solved at: 2026-08-24 04:30:00 UTC | Proof of Easter Egg Conquest verified!
```

---

## 3. Transcript Archival & Delivery Pipeline

### Extraction & Compilation (`scripts/export-session-transcript.py`)
- Reads the raw conversation transcript from `.system_generated/logs/transcript_full.jsonl`.
- Sanitizes raw internal tags and formats it as an essay/chronicle of the entire creation journey:
  - Phase 1: Project Conception & Zero-Jank Philosophy
  - Phase 2: Brutalist UI, CV & Whoami Evolution
  - Phase 3: Terminal VFS, Unix Tools & Secret Layers
  - Phase 4: Rabbithole Easter Egg & Shell Config Bug
  - Phase 5: The 31 Esoteric Sandboxes & DSP Sound Engines
- Outputs to:
  - `public/genesis-session-transcript.md` (accessible directly via browser download `/genesis-session-transcript.md`).
  - `/home/fusuy/secret/genesis_transcript.md` (in VFS, viewable via `cat /home/fusuy/secret/genesis_transcript.md`).

### Terminal Victory Banner (`src/utils/terminal/rabbithole.ts`)
When Level 3 is completed:
1. Generates the token using the client's current timestamp and Web Crypto API.
2. Unlocks `/home/fusuy/secret/` files in VFS.
3. Renders a cyberpunk victory terminal box displaying:
   - 🏆 **PROOF-OF-VICTORY TOKEN**: Highlighted in neon gold with click-to-copy instruction.
   - 📩 **INSTRUCTIONS**: *"Send this token to @fusuyfusuy (Twitter/X) or heysen@yusufakcakaya.com to verify your discovery."*
   - 📜 **GENESIS TRANSCRIPT**: *"The unredacted pair programming chronicle of this entire website has been unlocked at /home/fusuy/secret/genesis_transcript.md or download at /genesis-session-transcript.md"*.

---

## 4. Verification & Testing Strategy
- Add unit and integration tests in `tests/verify-build.mjs`:
  - Assert that `rabbithole.sh` victory generates a well-formed token.
  - Assert that `scripts/verify-token.mjs` successfully verifies valid generated tokens.
  - Assert that tampered tokens fail verification with non-zero / error status.
  - Assert that `public/genesis-session-transcript.md` exists and contains the full session trajectory.
  - Assert static build passes with exit code 0.
