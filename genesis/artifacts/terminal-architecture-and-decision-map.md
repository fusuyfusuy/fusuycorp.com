# Comprehensive Terminal Architecture & Game Decision Map

## 1. High-Level Architectural Topology

The terminal subsystem in `yusufakcakaya.com` is a pure client-side, zero-dependency, zero-jank POSIX emulation environment designed to operate at 60 FPS directly in the browser.

```mermaid
graph TD
    UI[TerminalOverlay.astro<br/>Quake-style Dropdown UI] --> Dispatcher[CommandDispatcher<br/>Lexer, Interceptors & POSIX Tools]
    Dispatcher --> VFS[VirtualFileSystem<br/>In-Memory Tree & localStorage]
    Dispatcher --> Rabbithole1[Rabbithole FSM<br/>Easter Egg 1: 3-Question Puzzle]
    Dispatcher --> Rabbithole2[Rabbithole2 Runner<br/>Easter Egg 2: 15s Credits & Token]
    Dispatcher --> GenesisGate[Genesis Token Gate<br/>HMAC-SHA256 Vault & Chronicle Decryptor]
    Dispatcher --> Snake[SnakeGame<br/>ANSI Matrix Mini-Game]
    Rabbithole2 -.Unlocks.-> VFSProc["/proc Virtual Filesystem"]
    Rabbithole1 -.Syncs Titles.-> VFSSecret["/home/fusuy/secret/* Human Titles"]
    GenesisGate -.Authenticates.-> GenesisPayload[src/data/genesisPayload.ts<br/>182 KB Session Chronicle]
```

---

## 2. Component Breakdown

### A. Virtual File System (`src/utils/terminal/vfs.ts`)
1. **Tree Data Structure**: Recursive `VFSNode` objects (`dir` or `file`) with permissions bitmasks (`drwxr-xr-x`, `-rw-r--r--`, `---------`), file size estimation, timestamp metadata, and child node dictionaries.
2. **Path Normalization**: Deterministic resolution supporting `~`, `~/...`, `/...`, relative paths (`./foo`), parent traversing (`../`), and trailing slash stripping.
3. **Stream Redirection Engine**: Intercepts `>` (truncate write) and `>>` (append write) with parent directory auto-creation (`mkdir -p` behavior) and persistence.
4. **Shell Configuration Separation**:
   - `~/.zshrc`: Active shell configuration (contains the initial `raw_escaped` MOTD bug).
   - `~/.bashrc`: Legacy dormant shell configuration. Modifying `~/.bashrc` does **not** patch the active Zsh shell.
5. **Gated Filesystem Overlays**:
   - `/home/fusuy/secret/*`: Initially `---------` (Permission denied). Unlocked either via `chmod +r` or by completing Easter Egg 1.
   - `/home/fusuy/rabbithole2.sh`: Dynamically injected into VFS upon detecting `MOTD_FORMAT="rich_html"` in `~/.zshrc` and shell reload (`exec zsh` / `source ~/.zshrc`).
   - `/proc/*`: Dynamic Linux virtual hierarchy (`cpuinfo`, `meminfo`, `version`, `1/`, `1337/`, `sys/kernel/genesis_gate.sh`). Completely unmounted until Easter Egg 2 is conquered.

---

### B. Command Dispatcher & Interceptors (`src/utils/terminal/commands.ts`)
The `CommandDispatcher` operates as a hierarchical priority interceptor:

```mermaid
flowchart TD
    Input[Raw User Input] --> CheckGenesis{isGenesisGateActive?}
    CheckGenesis -->|Yes| GateLogic[Validate Token / Exit Gate]
    CheckGenesis -->|No| CheckRabbithole{rabbithole.state !== 'idle'?}
    CheckRabbithole -->|Yes| RabbitholeFSM[Process ARG Puzzle Input]
    CheckRabbithole -->|No| CheckRedir{Output Redirection (> or >>)?}
    CheckRedir -->|Yes| StreamWrite[Write / Append to VFS Target]
    CheckRedir -->|No| CheckScript{Direct Script Exec (./ or .sh)?}
    CheckScript -->|Yes| ExecScript[Route rabbithole.sh / rabbithole2.sh / genesis_gate.sh]
    CheckScript -->|No| CheckBuiltin[Execute Standard POSIX Command]
```

---

## 3. Game Decision Maps & State Machines

### 🗺️ Game 1: The Plain Rabbithole (Easter Egg 1)
- **Initiator**: `rabbithole` command or `sh rabbithole.sh`.
- **Badge**: Sets prompt to `🐇 [LVL 1/3] ❯ `, `🐇 [LVL 2/3 - 1/2] ❯ `, `🐇 [LVL 3/3] ❯ `.

```mermaid
stateDiagram-v2
    [*] --> Idle: Initial State
    Idle --> Stage1: User runs 'rabbithole'
    
    state Stage1 {
        [*] --> Rot13Check: Cipher 'IVOR PBQVAT'
        Rot13Check --> Stage2: User enters 'vibe coding' / 'vibecoding'
        Rot13Check --> Stage1: Wrong Answer
        Rot13Check --> Idle: User enters 'exit' / 'back'
    }

    state Stage2 {
        [*] --> Q1: Zero-Jank Philosophy
        Q1 --> Q2: User enters 'B' (Zero Jank is an invariant)
        Q1 --> Q1: Wrong Choice
        Q2 --> Stage3: User enters 'b' (FastAPI + Meilisearch)
        Q2 --> Q2: Wrong Choice
        Q1 --> Idle: 'exit'
        Q2 --> Idle: 'exit'
    }

    state Stage3 {
        [*] --> AstPatch: AST Fault Repair
        AstPatch --> Conquered: User enters 'patch ZERO_JANK' / 'ZERO_JANK'
        AstPatch --> AstPatch: Wrong Syntax
        AstPatch --> Idle: 'exit'
    }

    Conquered --> Idle: Returns to normal shell
    note right of Conquered
        1. Sets localStorage 'yusuf_rabbithole_cleared' = true
        2. Promotes badge to 'fusuy👑@workbench:~$'
        3. Appends human titles in /home/fusuy/secret/:
           - secret1-cypherpunk-manifesto.txt
           - secret2-how-to-become-a-hacker.txt
           - secret3-epistemic-truth-vibe-coding.txt
    end note
```

---

### 🗺️ Game 2: The True Easter Egg (`rabbithole2.sh`)
- **Discovery**: Zero clues anywhere in the UI.
- **Trigger Sequence**:
  1. Inspect `~/.zshrc` (`MOTD_FORMAT="raw_escaped"`).
  2. Fix via `echo 'export MOTD_FORMAT="rich_html"' > ~/.zshrc`.
  3. Reload shell via `exec zsh`, `source ~/.zshrc`, `reset`, or page reload.
  4. VFS generates `/home/fusuy/rabbithole2.sh` (`-rwxr-xr-x`).
  5. Run `sh rabbithole2.sh` / `./rabbithole2.sh`.

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Shell as Terminal Shell
    participant VFS as VirtualFileSystem
    participant R2 as Rabbithole2 Runner
    participant Canvas as Confetti Engine

    User->>Shell: ./rabbithole2.sh
    Shell->>VFS: unlockProcSubsystem()
    Shell->>R2: runRabbithole2()
    R2-->>Shell: Render 15s Animated Credits HTML + Progress Bar
    Note over Shell: Antigravity, Gemini 3.1 Pro, Ox Alpha, DeepSeek V4, Claude 3.7, GPT-5.6, MiMo, Kimi, Yusuf
    R2->>Canvas: window.dispatchEvent('terminal-confetti') at t=15s
    Canvas-->>User: 160-Particle Physics Streamer Explosion
    R2-->>Shell: Render 'CONGRATULATIONS! YOU HAVE SOLVED THE REAL EASTER EGG!'
    R2-->>Shell: Mint HMAC Token + [ 📋 COPY TOKEN ] + '...or have you?'
    Note over VFS: /proc hierarchy mounted & accessible
```

---

### 🗺️ Game 3: The Kernel Genesis Cryptographic Vault
- **Location**: `/proc/sys/kernel/genesis_gate.sh` (Accessible only after Game 2).
- **Trigger**: `sh /proc/sys/kernel/genesis_gate.sh` or `./genesis_gate.sh`.

```mermaid
flowchart TD
    Start[Execute genesis_gate.sh] --> Prompt[Prompt: 🔑 GENESIS TOKEN GATE ❯ ]
    Prompt --> Input[User Pastes Token]
    Input --> CheckExit{Input == 'exit' / 'quit'?}
    CheckExit -->|Yes| CloseGate[Gate Closed -> Return to Shell]
    CheckExit -->|No| ParseToken[Extract Parts: TS_HEX, NONCE_HEX, SIG_HEX]
    ParseToken --> ValidateFormat{Valid RABBITHOLE format & TS > 1.7B?}
    ValidateFormat -->|No| Reject[❌ Handshake Error: Invalid Format]
    ValidateFormat -->|Yes| ComputeHMAC[Compute HMAC-SHA256 with Secret Salt]
    ComputeHMAC --> MatchSignature{Signature Matches SIG_HEX?}
    MatchSignature -->|No| Reject
    MatchSignature -->|Yes| DecryptPayload[🔓 Decrypt Unredacted 182 KB Genesis Transcript]
    DecryptPayload --> DisplayBuffer[Render Scrollable Output Buffer in Terminal]
    DecryptPayload --> EnableDownload[Provide Instant '📥 Download Markdown Transcript' Button]
```

---

### 🗺️ Game 4: Terminal Snake (`snake`)
- **Initiator**: `snake` command.
- **Engine**: 20x10 ASCII matrix frame buffer running with `setInterval` ticks.
- **Keybindings**: `W/A/S/D` or Arrow Keys for steering, `Q` or `Ctrl+C` to quit.
- **Features**: Real-time score counter, food spawning algorithm preventing self-collision, wall-wrapping/collision detection, and high score tracking in `localStorage`.

---

## 4. State Flag & Persistence Matrix

| State Flag in `localStorage` | Triggered By | Unlocks / Controls |
| :--- | :--- | :--- |
| `yusuf_terminal_history` | Any executed command | Shell ring buffer navigation (`ArrowUp` / `ArrowDown`) |
| `yusuf_terminal_vfs_delta` | `echo >`, `nano`, `touch`, `mkdir`, `chmod`, `rm` | Persistent user file additions and mutations across reloads |
| `yusuf_rabbithole_cleared` | Level 3 AST patch (`ZERO_JANK`) | Human titles in `/home/fusuy/secret/*`, root badge `👑` |
| `yusuf_proc_unlocked` | Running `rabbithole2.sh` | Mounts Linux `/proc` subsystem and `/proc/sys/kernel/genesis_gate.sh` |
| `yusuf_victory_token` | Running `rabbithole2.sh` | Auto-fills stored token in Victory Proofer sandbox (`/sandboxes/victory-proofer`) |
| `yusuf_terminal_lang` | `lang tr` / `lang en` | Dynamically switches welcome banners and CLI system messages |

---

## 5. Security & Isolation Invariants

1. **Genesis Embargo**: `GENESIS_SESSION_PAYLOAD` is bundled strictly inside TypeScript memory (`src/data/genesisPayload.ts`) and is mathematically unreachable via HTTP URL or directory traversal until authenticated by HMAC signature.
2. **Deterministic Token Signatures**: Token format `RABBITHOLE-<TS>-<NONCE>-<SIG>` is signed using the 32-bit FNV-1a / HMAC-SHA256 permutation with a fixed secret salt (`FUSUY_RABBITHOLE_GENESIS_2026_SALT_984392`). Forging or tampering with a single character immediately fails signature verification across both web and terminal validators.
3. **No Slop & Zero Jank**: The entire terminal uses zero external UI frameworks, zero CDNs, and zero heavy terminal libraries (e.g. xterm.js)—pure lightweight HTML5 DOM nodes, standard Tailwind utility classes, and vanilla canvas rendering.
