# Easter Egg Proof-of-Victory Token & Genesis Session Archival

## Overview
This document specifies the cryptographic token system, `/proc` Linux subsystem, and Genesis session transcript archival mechanism implemented for the `yusufakcakaya.com` terminal easter egg.

## Architecture & Flow
```
User inspects terminal banner (HTML bug visible)
          ↓
User fixes ~/.zshrc (`export MOTD_FORMAT="rich_html"`)
          ↓
VFS persists delta & automatically creates ~/rabbithole.sh
          ↓
User runs `sh rabbithole.sh` / `./rabbithole.sh` -> 3-level interactive ARG puzzle
  - Level 1: ROT13 cipher decryption ("IVOR PBQVAT" -> "VIBE CODING")
  - Level 2: Knowledge questions (Zero-Jank philosophy & Bountools stack)
  - Level 3: AST patch submission ("patch ZERO_JANK")
          ↓
Level 3 Conquered:
  1. 15-Second Cinematic Agent & Model Rolling Credits Sequence
  2. Confetti Particle Explosion (`terminal-confetti`)
  3. Congratulations Victory Banner & Cryptographic Token with Copy Button
  4. Subtle Hook: "...or have you?"
  5. Secret `/proc` Linux Virtual Filesystem Mounted:
     - `/proc/cpuinfo`, `/proc/meminfo`, `/proc/version`, `/proc/cmdline`
     - `/proc/1/` (systemd), `/proc/1337/` (agent-daemon)
     - `/proc/sys/kernel/genesis_gate.sh` (Cryptographic Portal)
          ↓
User explores `/proc` and executes `/proc/sys/kernel/genesis_gate.sh`:
  1. Switches prompt to `🔑 [GENESIS TOKEN GATE] ❯ `
  2. User pastes Proof-of-Victory Token
  3. HMAC-SHA256 verification executed against salt
  4. On Authentic Token:
     - Full 182 KB Genesis Session Chronicle Decrypted & Displayed
     - Dynamic browser download blob triggered (`genesis-session-transcript.md`)
```

## Token Specification
- **Token Format**: `RABBITHOLE-<TIMESTAMP_HEX>-<NONCE_HEX>-<HMAC_SIGNATURE_8HEX>`
- **Secret Salt**: `FUSUY_RABBITHOLE_GENESIS_2026_SALT_984392`
- **Algorithm**: `HMAC-SHA256(TIMESTAMP_HEX + ":" + NONCE_HEX, SECRET_SALT)`

## Verification Command
```bash
node scripts/verify-token.mjs RABBITHOLE-6A8B9EB8-475F1F80-A024F3E2
```
