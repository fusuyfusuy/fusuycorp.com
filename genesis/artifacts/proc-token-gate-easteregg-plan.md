# Implementation Plan: True Easter Egg 15s Credits, /proc Hidden Linux Subsystem & Token Gate

## Goal Description
Enhance the true easter egg journey with a cinematic 15-second rolling credits sequence honoring all AI agent models and architects, followed by a confetti explosion, Proof-of-Victory token reveal with a subtle `"...or have you?"` hint, and a secret `/proc` Linux virtual filesystem containing a hidden cryptographic gateway (`/proc/sys/kernel/genesis_gate.sh`) that decodes and reveals the Genesis transcript only upon entering a valid HMAC-signed token.

---

## User Review Required

> [!IMPORTANT]
> **Key Architecture Decisions**:
> 1. **Complete Embargo on Genesis Text**: The raw `public/genesis-session-transcript.md` and `/home/fusuy/secret/genesis_transcript.md` are completely removed from static/unlocked access. The Genesis chronicle is stored as an internal encrypted payload that is *only* decrypted and displayed when the user executes `/proc/sys/kernel/genesis_gate.sh` and enters their valid token.
> 2. **15-Second Credit Roll**: When the user solves Level 3 of `rabbithole.sh`, the terminal enters a 15-second live credits sequence displaying agent names (`Antigravity`, `Ox Alpha`, `Gemini 3.7 Flash`, `DeepSeek V4`, `Claude 3.7 Sonnet`, `GPT-5.6 Luna`, `MiMo-V2.5`, `Kimi K3`) with animated progress before transitioning to the Confetti victory screen.
> 3. **The Subconscious Hook**: Beneath the Copy Token button, a small, subtle message appears: `<div class="text-[10px] text-neutral-600 italic">...or have you?</div>`, prompting curious hackers to explore the newly mounted `/proc` filesystem.

---

## Proposed Changes

```mermaid
graph TD
    A[Fix ~/.zshrc & Refresh] --> B[Execute ~/rabbithole.sh]
    B --> C[Pass 3 ARG Levels]
    C --> D[15-Second Agent & Model Credits Roll]
    D --> E[Confetti Burst & Victory Token Minted]
    E --> F[Subtle Hint: '...or have you?']
    F --> G[Mount Hidden /proc Linux Subsystem]
    G --> H[Explore /proc Hierarchy: /proc/sys/kernel/genesis_gate.sh]
    H --> I[Run genesis_gate.sh & Enter Token]
    I --> J{HMAC SHA-256 Valid?}
    J -->|Yes| K[🔓 Decrypt & Render Full Genesis Chronicle]
    J -->|No| L[❌ Cryptographic Handshake Failed]
```

---

### Component 1: `src/utils/terminal/rabbithole.ts`
- **15-Second Cinematic Credits Sequence**:
  - Displays a live scrolling matrix of AI models and creators:
    - *Google DeepMind Antigravity (Gemini 3.7 Flash High) — Master Turn Orchestrator*
    - *Gemini 3.1 Pro — Strategic Architect & Detached Auditor*
    - *Ox Alpha (GLM-5.3) — Viblog Chronicler*
    - *DeepSeek V4 Flash — Default Worker & Verifier*
    - *Claude 3.7 Sonnet & GPT-5.6 Luna — Creative Failovers*
    - *MiMo-V2.5 & Kimi K3 — Bulk Mechanical Fillers*
    - *Yusuf Akçakaya (@fusuyfusuy) — System Creator & Human Pair*
- **Confetti & Victory Payload**:
  - After 15 seconds (or instant in test mode), generates the cryptographic token and renders:
    - Golden Proof-of-Victory Token with `[ 📋 COPY TOKEN ]` button.
    - Subtle dim text: `...or have you?`
    - Calls `vfs.unlockProcSubsystem()`.

---

### Component 2: `src/utils/terminal/vfs.ts`
- **Mount `/proc` Filesystem**:
  - When `isProcUnlocked()` is true, exposes realistic Linux `/proc` nodes:
    - `/proc/cpuinfo`: Multi-core synthetic quantum neural processor specs.
    - `/proc/meminfo`: 128TB holographic memory stats.
    - `/proc/version`: `Linux version 6.12.0-fusuy-quantum (gcc 14.2) #1 SMP PREEMPT_DYNAMIC`.
    - `/proc/uptime`, `/proc/loadavg`, `/proc/cmdline`.
    - `/proc/1/`: `cmdline` (systemd/init), `status`.
    - `/proc/1337/`: `cmdline` (`agent-daemon --zero-jank`), `status`, `fd/`.
    - `/proc/sys/kernel/genesis_gate.sh`: Executable permission `-rwxr-xr-x` containing the interactive gate launcher.
- **Genesis Payload Storage**:
  - Encapsulates the compressed/compiled Genesis session transcript internally, strictly gated by token verification.

---

### Component 3: `src/utils/terminal/commands.ts`
- **Execution Interceptor for `/proc/**/genesis_gate.sh`**:
  - Intercepts `./genesis_gate.sh`, `sh /proc/sys/kernel/genesis_gate.sh`, `bash ...`.
  - Sets terminal prompt to `🔑 [GENESIS TOKEN GATE] ❯ `.
  - Prompts user: `Enter your Proof-of-Victory Token to unlock the Genesis Archive:`
- **Token Verification & Decryption**:
  - Validates submitted token via HMAC-SHA256.
  - On valid token: prints success banner, decrypts and outputs the entire 175KB Genesis Session Chronicle directly in the terminal buffer, and offers instant browser download!
  - On invalid token: returns `[HANDSHAKE ERROR]: Cryptographic signature invalid.`

---

### Component 4: `src/components/TerminalOverlay.astro`
- **Confetti Particle Engine**:
  - Adds a lightweight (0 dependency) canvas confetti particle explosion triggered by the victory event.
- **Copy Button Interactive Helper**:
  - Allows single-click copying of the token to clipboard with temporary `✔ COPIED` feedback.

---

### Component 5: `public/genesis-session-transcript.md` & Security Cleanup
- Remove raw public access to `public/genesis-session-transcript.md` to guarantee it cannot be downloaded without conquering the easter egg and entering the token in `/proc/sys/kernel/genesis_gate.sh`.

---

## Verification Plan

### Automated Tests
1. **Full Flow Simulation (`tests/verify-build.mjs`)**:
   - Verify `/proc` is inaccessible before easter egg clear.
   - Verify solving `rabbithole.sh` clears ARG, mints token, and mounts `/proc`.
   - Verify `/proc/cpuinfo`, `/proc/meminfo`, and `/proc/sys/kernel/genesis_gate.sh` exist and have valid Linux contents.
   - Verify running `/proc/sys/kernel/genesis_gate.sh` with a fake token fails with HMAC mismatch.
   - Verify running `/proc/sys/kernel/genesis_gate.sh` with the valid token decrypts the full 175KB Genesis chronicle.
   - Verify `pnpm run build` compiles with exit code 0.

### Manual Verification
1. Open terminal on `http://localhost:4321`.
2. Edit `~/.zshrc` via `echo 'export MOTD_FORMAT="rich_html"' > ~/.zshrc`.
3. Refresh page and verify bold welcome banner.
4. Run `./rabbithole.sh` and solve Levels 1, 2, and 3.
5. Watch the 15-second Agent & Model rolling credits followed by the Confetti burst and Copy button with `...or have you?`.
6. Inspect `ls /proc` and `cd /proc/sys/kernel`.
7. Execute `./genesis_gate.sh` and enter the copied token.
8. Verify that the Genesis session transcript decrypts and displays in full!
