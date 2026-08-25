# Plan: Shell Config Bug Easter Egg & `rabbithole.sh` Hacker Quest

## 1. Goal Description
Create an immersive hacker Easter egg based on the terminal's initial welcome message:
1. **The Bug**: On initial visit, the terminal welcome banner displays literal escaped HTML tags (`Type <strong class="text-[#ffe600]">help</strong>...`) due to a deliberate configuration bug in `/home/fusuy/.zshrc` (`MOTD_FORMAT="raw_escaped"`).
2. **The Fix**: The hacker user investigates the file system, locates `~/.zshrc`, and fixes the config using standard Unix commands (e.g. `echo 'MOTD_FORMAT="rich_html"' > ~/.zshrc`, `sed`, `nano`, or shell redirection `>`).
3. **Persistence & Refresh**:
   - VFS mutations (file creations, edits, deletions) persist across page reloads via `localStorage` (`yusuf_vfs_mutations`).
   - Upon page refresh (or reloading the terminal), the welcome banner renders clean, bold, colored text without raw HTML code.
   - A new executable file `/home/fusuy/rabbithole.sh` is automatically generated in the home directory.
4. **`rabbithole.sh` Script Execution**:
   - Inspecting with `cat ~/rabbithole.sh` shows a cyberpunk bash script with ASCII art.
   - Executing via `./rabbithole.sh` or `sh rabbithole.sh` or `bash rabbithole.sh` runs the script and launches the interactive Rabbithole puzzle shell!

---

## 2. Architecture & Data Flow

```mermaid
flowchart TD
    InitialLoad[User opens terminal] -->|Reads ~/.zshrc: MOTD_FORMAT='raw_escaped'| BuggyBanner[Terminal prints literal HTML: 'Type &lt;strong class=...']
    
    UserHacks[User inspects ~/.zshrc] -->|Fixes config: echo 'MOTD_FORMAT=rich_html' > ~/.zshrc| PatchedZshrc[~/.zshrc updated in VFS & saved to localStorage]
    
    PatchedZshrc -->|Trigger: Config Patched| SpawnScript[Auto-generate /home/fusuy/rabbithole.sh]
    
    UserReloads[User refreshes page or restarts shell] -->|VFS reloads from localStorage| FixedBanner[✨ Clean Styled Welcome Banner]
    FixedBanner -->|ls ~| SeeScript[User sees 'rabbithole.sh' in home directory]
    
    SeeScript -->|cat rabbithole.sh| Inspect[View Cyberpunk ASCII Launcher]
    SeeScript -->|./rabbithole.sh or sh rabbithole.sh| Exec[🚀 Direct Launch into Rabbithole Protocol]
```

---

## 3. Proposed Changes

### Component 1: Virtual File System (`src/utils/terminal/vfs.ts`)
- Add initial files in `/home/fusuy/`:
  - `.zshrc`:
    ```bash
    # ~/.zshrc - YusufOS Shell Configuration (v2026.08)
    # [KNOWN BUG]: Terminal MOTD renders raw escaped tags because format is set to raw_escaped.
    # Fix this by changing MOTD_FORMAT to "rich_html" or running: echo 'MOTD_FORMAT="rich_html"' > ~/.zshrc
    export MOTD_FORMAT="raw_escaped"
    export THEME="default"
    export EDITOR="nano"
    ```
  - `.bashrc`: Mirror of `.zshrc`.
- Add VFS delta persistence methods:
  - `saveState()`: Serializes modified/created/deleted nodes to `localStorage.getItem('yusuf_vfs_delta')`.
  - `loadState()`: Deserializes delta from `localStorage` on boot.
  - `isShellConfigPatched(): boolean`: Returns true if `~/.zshrc` has `MOTD_FORMAT="rich_html"` or doesn't have `raw_escaped`.
  - `ensureRabbitholeScript()`: If shell config is patched, creates `/home/fusuy/rabbithole.sh` with executable permissions (`-rwxr-xr-x`).
  - `writeFile(pathStr, content)`: Writes or overwrites a file and automatically calls `saveState()`.

### Component 2: Terminal UI (`src/components/TerminalOverlay.astro`)
- Welcome Banner Rendering:
  - When `vfs.isShellConfigPatched()` is `false`: Renders the literal escaped HTML string (`Type <strong class="text-[#ffe600]">help</strong>...`).
  - When `vfs.isShellConfigPatched()` is `true`: Renders the true styled HTML elements with neon bold spans.

### Component 3: Command Dispatcher & Script Runner (`src/utils/terminal/commands.ts`)
- Shell Redirection (`>` and `>>`):
  - Support `echo "content" > file` and `echo "content" >> file`.
- Script Execution (`./<script>` and `sh <script>` / `bash <script>`):
  - Add support for executing `.sh` and `.run` files via `./script.sh` or `sh script.sh`.
  - If `./rabbithole.sh` or `sh rabbithole.sh` is executed:
    - Prints cyberpunk banner.
    - Switches prompt and launches the `rabbithole` interactive game immediately.
- Mini Editor `nano <file>`:
  - Simple micro-command to view or fix files inline.

---

## 4. Verification Plan

### Automated Tests (`tests/verify-build.mjs`)
1. Assert `.zshrc` exists initially with `raw_escaped`.
2. Assert initial banner renders escaped raw tags.
3. Assert overwriting `.zshrc` with `MOTD_FORMAT="rich_html"` sets `isShellConfigPatched() === true`.
4. Assert `rabbithole.sh` is generated with executable permissions.
5. Assert running `sh rabbithole.sh` or `./rabbithole.sh` starts the interactive Rabbithole game.
6. Assert all 64 static routes build with exit code 0.

### Manual Verification
1. Open terminal on live page: see literal escaped `<strong class="text...`.
2. Run `cat ~/.zshrc`.
3. Run `echo 'MOTD_FORMAT="rich_html"' > ~/.zshrc`.
4. Refresh page:
   - Terminal opens with rich, formatted bold text!
   - `ls ~` reveals `rabbithole.sh`!
5. Run `./rabbithole.sh` -> Launches Rabbithole ARG!
