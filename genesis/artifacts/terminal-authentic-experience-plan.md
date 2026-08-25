# Implementation Plan: Elevating Quake Terminal to an Authentic Unix Experience

## Goal Description
Transform the in-browser Quake-style terminal on `yusufakcakaya.com` from a command prompt into a **tactile, immersive, deeply authentic Unix computing environment**.

The upgrade introduces:
1. **Zero-Jank WebAudio DSP**: Mechanical keystroke audio (Cherry MX/Model M click synthesis), retro terminal bell (`\a`), and slider whoosh sound effects (toggleable).
2. **Unix Shell Pipeline & Redirection Engine**: Full support for pipes (`|`), overwrite redirection (`>`), and append redirection (`>>`) across all standard utilities (e.g. `cat whoami.txt | grep -i engineer | wc -l`, `fortune | cowsay > quote.txt`).
3. **Interactive Modal Utilities**:
   - `less` / `more`: Interactive pagers with Space/b scrolling and `q` to exit.
   - `vim`: Authentic modal text editor supporting Normal, Insert, and Command modes (`:w`, `:q`, `:wq`, `:q!`, `i`, `Esc`).
4. **Visual CRT Shaders & Color Themes**:
   - `crt on` / `crt off`: Scanline rasterization, tube curvature bloom, and phosphor decay.
   - `theme <matrix|amber|cyberpunk|dracula|nord|monochrome>`: 6 retro color palettes.
   - `fullscreen`: Full-window terminal mode.
5. **Shell State & Environment**:
   - `export KEY=VAL`, `env`, `printenv`, and dynamic `$VAR` shell parameter expansion.
   - `alias` & `unalias` custom shortcuts.
   - `git` simulation (`git status`, `git log`, `git diff`, `git branch`).
6. **Animated Terminal Gadgets**:
   - `ping <host>`: Animated ICMP ping sequence with round-trip latency.
   - `curl <url>`: In-terminal HTTP request inspector.
   - `pipes.sh`: Animated multi-colored ASCII pipe maze generator.
   - `figlet` / `banner <text>`: Big ASCII banner typography.
   - `history` with `Ctrl+R` reverse incremental search and `!N` history recall.
7. **Pro Readline Keybindings**:
   - `Ctrl+A` (Home), `Ctrl+E` (End), `Ctrl+U` (Clear to start), `Ctrl+K` (Clear to end), `Ctrl+W` (Delete word), `Ctrl+L` (Clear screen), `Ctrl+C` (Interrupt).

---

## User Review Required

> [!IMPORTANT]
> **Audio Defaults**:
> Keystroke clicks and bell audio will be synthesized natively via WebAudio API (zero audio files to download, 0 KB bundle weight). It can be toggled on/off via `sound on` / `sound off` and persisted in `localStorage`.

> [!TIP]
> **Piping Composability**:
> Adding the pipe engine (`|`) means every command that produces text output (`cat`, `ls`, `grep`, `head`, `tail`, `wc`, `rot13`, `base64`, `fortune`, `cowsay`, `tree`) can now be arbitrarily chained together.

---

## Proposed Architecture

```mermaid
flowchart TD
    subgraph UI["🖥️ Terminal Overlay & UI Layer"]
        Input["⌨️ Readline Input (Ctrl+A, Ctrl+E, Ctrl+R)"]
        AudioDSP["🔊 WebAudio Sound Engine (Clicks, Beeps, CRT hum)"]
        ShaderLayer["📺 CRT Scanline & Theme Engine (Matrix, Amber, Dracula)"]
    end

    subgraph Shell["⚡ Shell Pipeline & Dispatcher Engine"]
        Parser["Parser (Pipes '|', Redirections '>', '>>', Env '$VAR')"]
        EnvState["Environment & Alias Store (export, alias)"]
        InteractiveModes["Modal Managers (Vim, Less Pager, Snake, Rabbithole)"]
    end

    subgraph VFS["📁 Virtual File System (VFS)"]
        NodeTree["/home, /etc, /var, /proc, /bin"]
        LanguageSync["TR / EN Dynamic Localized Views"]
    end

    Input --> Parser
    Parser --> EnvState
    Parser --> InteractiveModes
    Parser --> VFS
    InteractiveModes --> UI
```

---

## Proposed Changes

### 1. Sound Synthesis Engine

#### [NEW] `src/utils/terminal/sound.ts`
- WebAudio zero-dependency procedural audio engine:
  - `playKeyClick()`: Short 8ms bandpass filtered noise burst + 1.2kHz transient mimicking mechanical switch click.
  - `playTerminalBell()`: 880Hz sine wave chime on errors or ambiguous completions.
  - `playBootSound()`: Retro CRT capacitor charge sweep.
  - `toggleSound(enable?: boolean)`: Persists state in `localStorage.getItem('yusuf_terminal_sound')`.

---

### 2. Pipeline & Shell Parser Engine

#### [MODIFY] `src/utils/terminal/commands.ts`
- Upgrade command execution pipeline:
  - Split command strings by pipe `|` while respecting quotes (`"..."`, `'...'`).
  - Chain outputs: Command $N$ receives string output of Command $N-1$ via stdin.
  - Intercept `>` (overwrite) and `>>` (append) redirection targets.
  - Parameter expansion: Replace `$USER`, `$HOME`, `$SHELL`, `$PATH`, `$LANG`, `$PWD`, and custom exported variables.
- Add commands:
  - `less <file>` / `more <file>`: Interactive pager with key capture.
  - `vim <file>` / `vi <file>`: Modal text editor with status bar, line numbers, and `:w`/`:q` buffer management.
  - `export [KEY=VAL]`, `env`, `printenv`, `set`.
  - `alias [NAME='CMD']`, `unalias <NAME>`.
  - `ping [-c count] <host>`: Animated ICMP packet stream.
  - `curl <url>`: HTTP response simulator.
  - `pipes` / `pipes.sh`: Animated ASCII pipe screensaver.
  - `figlet` / `banner <text>`: Multi-line ASCII block text generator.
  - `git <status|log|diff|branch|remote>`: Simulated git repository inspector.
  - `theme <matrix|amber|cyberpunk|dracula|nord|monochrome>`.
  - `crt <on|off|toggle>`.
  - `sound <on|off|toggle>`.
  - `fullscreen <on|off|toggle>`.

---

### 3. Terminal Overlay Component & Visual Polish

#### [MODIFY] `src/components/TerminalOverlay.astro`
- Add CRT overlay scanline layers and theme CSS variables (`--term-bg`, `--term-text`, `--term-prompt`, `--term-accent`).
- Add audio trigger hooks to `keydown` listener (plays mechanical click on typing, bell on unknown command).
- Add readline key shortcuts:
  - `Ctrl+A` $\rightarrow$ jump to input start.
  - `Ctrl+E` $\rightarrow$ jump to input end.
  - `Ctrl+U` $\rightarrow$ delete before cursor.
  - `Ctrl+K` $\rightarrow$ delete after cursor.
  - `Ctrl+W` $\rightarrow$ delete previous word.
  - `Ctrl+R` $\rightarrow$ reverse history search mode.
- Add top toolbar controls:
  - Sound toggle icon (🔊 / 🔇).
  - CRT shader toggle (📺).
  - Fullscreen toggle (⛶).

---

### 4. VFS Synchronization & Manual Pages

#### [MODIFY] `src/utils/terminal/vfs.ts`
- Add new binaries in `/bin`:
  - `vim`, `vi`, `less`, `more`, `export`, `alias`, `ping`, `curl`, `pipes`, `figlet`, `banner`, `git`.
- Add manual pages for all new utilities in `MAN_PAGES` (`man less`, `man vim`, `man ping`, `man pipes`, `man sound`, `man theme`, `man crt`).

---

### 5. Automated Build Verification

#### [MODIFY] `tests/verify-build.mjs`
- Test pipeline execution: `cat whoami.txt | grep engineer`, `fortune | rot13`, `echo "data" > /tmp/test.txt`.
- Test parameter expansion `$USER`, `$HOME`.
- Test VFS `/bin` registration for `vim`, `less`, `ping`, `curl`.
- Test manual pages for new utilities.
- Run `node tests/verify-build.mjs` (must pass exit 0).

---

## Verification Plan

### Automated Tests
```bash
# Verify static build, obfuscation, VFS parity, and pipeline tests
node tests/verify-build.mjs
```

### Manual Verification
1. Press `~` to slide down the Quake Terminal:
   - Type characters: verify crisp mechanical click audio.
   - Run `cat whoami.txt | grep -i engineer`: verify pipeline output filtering.
   - Run `fortune | cowsay`: verify chained ASCII art.
   - Run `echo "vibe coding" > test.txt && cat test.txt`: verify redirection.
   - Run `less manifesto.md`: test interactive pager (Space/b/q).
   - Run `vim notes.txt`: test modal editor (type `i`, write text, `Esc`, `:wq`).
   - Run `ping yusufakcakaya.com`: test animated ICMP packets.
   - Run `pipes`: test animated ASCII maze.
   - Run `theme amber` and `crt on`: test retro phosphor glow and scanlines.
   - Test readline shortcuts: `Ctrl+A`, `Ctrl+E`, `Ctrl+U`, `Ctrl+R`.
