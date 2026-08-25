# Plan: Rabbithole Interactive Shell Replacement & Secret Files Access Control

## Goal Description
1. **Rename Secret Artifacts**: Rename files in `/home/fusuy/secret/` to `secret1.txt` (Cypherpunk's Manifesto), `secret2.txt` (How To Become A Hacker), and `secret3.txt` (The Epistemic Vibe Coding Truth).
2. **Access Control & Encryption Gate**: Secret files remain visible in `ls` and `tree`, but reading them via `cat`, `head`, `tail`, or `grep` is strictly locked (`[ACCESS DENIED: Quantum Encrypted]`) until the user successfully solves the Rabbithole ARG quest.
3. **Interactive Shell Replacement for Rabbithole**: When the `rabbithole` command is invoked, it replaces the standard shell environment:
   - Changes the shell prompt to `🐇 [RABBITHOLE: LVL X/3] ❯ `.
   - Renders a dedicated immersive puzzle UI.
   - Intercepts all inputs directly until exited (`exit`/`quit`/`back`) or conquered.
   - Upon completing Level 3, permanently unlocks root privileges (`👑`), awards the master key, and enables read access to `secret1.txt`, `secret2.txt`, and `secret3.txt`.

---

## Architecture & Flow

```mermaid
flowchart TD
    Shell[Normal Unix Shell: fusuy@workbench:~$] -->|Type 'rabbithole'| GameMode[🐇 Interactive Rabbithole Shell]
    GameMode -->|Level 1: ROT13 Cipher| L1[Passphrase Check: 'VIBE CODING']
    L1 -->|Level 2: AI Daemon Q&A| L2[Zero-Jank & Bountools Stack Quiz]
    L2 -->|Level 3: AST Matrix Patch| L3[Submit Token: 'patch ZERO_JANK']
    L3 -->|Conquered| Victory[🏆 Root Clearance Awarded + localStorage Flag Set]
    Victory -->|Return to Shell| RootShell[fusuy👑@workbench:~$]
    
    RootShell -->|cat secret/secret1.txt| ReadSuccess[🔓 Decrypted: Cypherpunk Manifesto]
    RootShell -->|cat secret/secret2.txt| ReadSuccess2[🔓 Decrypted: Hacker Guide]
    RootShell -->|cat secret/secret3.txt| ReadSuccess3[🔓 Decrypted: Vibe Truth]
    
    Shell -->|cat secret/secret1.txt without ARG clear| Locked[🔒 403 ACCESS DENIED: Quantum Encrypted]
```

---

## Proposed Changes

### Component 1: Virtual File System (`src/utils/terminal/vfs.ts`)
- Rename `/home/fusuy/secret/` children to:
  - `secret1.txt`: Eric Hughes' *A Cypherpunk's Manifesto* (1993)
  - `secret2.txt`: Eric S. Raymond's *How To Become A Hacker* (Excerpts)
  - `secret3.txt`: *The Epistemic Truth of This Workbench*
- Add `isSecretUnlocked(): boolean` method inspecting `localStorage.getItem('yusuf_rabbithole_cleared') === 'true'`.
- Update `readFile(pathStr)`: If target path resides in `/home/fusuy/secret/` and `!this.isSecretUnlocked()`, return:
  `{ success: false, error: "🔒 [ACCESS DENIED]: Quantum-encrypted secret artifact.\nRoot authorization required. Run 'rabbithole' to solve the quest and decrypt." }`

### Component 2: Rabbithole Interactive Game Engine (`src/utils/terminal/rabbithole.ts`)
- Add `getPromptText(): string` to dynamically reflect current game level:
  - Stage 1: `🐇 [RABBITHOLE: LVL 1/3] ❯ `
  - Stage 2 Q1: `⚡ [RABBITHOLE: LVL 2/3 (1/2)] ❯ `
  - Stage 2 Q2: `⚡ [RABBITHOLE: LVL 2/3 (2/2)] ❯ `
  - Stage 3: `🧬 [RABBITHOLE: LVL 3/3] ❯ `
- Enhance puzzle output cards with high-contrast cyber-retro styling and clear instructions.
- Update victory screen to announce the decryption of `secret/secret1.txt`, `secret/secret2.txt`, and `secret/secret3.txt`.

### Component 3: Command Dispatcher & Shell Manager (`src/utils/terminal/commands.ts`)
- Extend `CommandContext` with `setPromptText: (prompt: string) => void`.
- Update `execute()`:
  - When `rabbithole.state !== 'idle'`, intercept input and update prompt via `setPromptText(rabbithole.getPromptText())`.
  - When starting `rabbithole`, immediately set game prompt.
  - When exiting or completing `rabbithole`, reset prompt to `fusuy@workbench:~$ ` (or `fusuy👑@workbench:~$ ` if unlocked).
  - Ensure `head`, `tail`, and `grep` respect `vfs.readFile()` access control when targeting secret files.

### Component 4: Terminal UI Component (`src/components/TerminalOverlay.astro`)
- Pass `setPromptText` callback into `CommandDispatcher` to update the DOM prompt label in real-time.

---

## Verification Plan

### Automated Tests (`tests/verify-build.mjs`)
- Assert `secret1.txt`, `secret2.txt`, and `secret3.txt` exist in VFS.
- Assert reading secret files prior to ARG clearance returns `ACCESS DENIED`.
- Assert completing Rabbithole Level 1, Level 2, and Level 3 sets clearance flag and unlocks reading `secret1.txt`, `secret2.txt`, `secret3.txt`.
- Assert all 64 static Astro routes build successfully with exit code 0.

### Manual Verification
- Open terminal with <kbd>~</kbd> or header CLI button.
- Run `ls secret/` (files `secret1.txt`, `secret2.txt`, `secret3.txt` are listed).
- Run `cat secret/secret1.txt` (shows locked access denied message).
- Run `rabbithole` (prompt changes to `🐇 [RABBITHOLE: LVL 1/3] ❯ `).
- Solve quest:
  - L1: `vibe coding`
  - L2 Q1: `B`
  - L2 Q2: `B`
  - L3: `patch ZERO_JANK`
- Prompt updates to `fusuy👑@workbench:~$ `.
- Run `cat secret/secret1.txt` (now displays full manifesto!).
