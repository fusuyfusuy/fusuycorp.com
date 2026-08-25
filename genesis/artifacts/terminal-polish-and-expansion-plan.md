# Terminal Architecture, Deferred Work & Bilingual VFS Plan

## 1. 🔍 Identified Gaps & Deferred Items

### A. 🌐 Bilingual VFS Dynamic Localization (New Requirement)
- **Problem**: VFS text files (`README.md`, `whoami.txt`, `manifesto.md`, `projects/*.txt`, `sandboxes/*.run`, `viblog/*.txt`, `secret/*.txt`) are currently hardcoded in Turkish, outputting Turkish text even when viewed on English pages (`/en/*`) or after running `lang en`.
- **Solution**:
  - Update `VirtualFileSystem` constructor to accept `lang?: 'tr' | 'en'` (defaulting to the page's HTML `lang` attribute).
  - Provide a `setLanguage(lang: 'tr' | 'en')` method that dynamically switches and rebuilds or localizes the VFS text payloads (`README.md`, `whoami.txt`, `manifesto.md`, `projects/`, `sandboxes/`, `viblog/`, `secret/`, `motd`).
  - Wire `lang en` / `lang tr` terminal command to immediately switch the VFS locale in-place.
  - Pull metadata directly from canonical sources (`src/data/projects.ts` vs `src/i18n/projects.ts`, `src/data/viblog.ts` vs `src/i18n/viblog.ts`, `src/data/sandboxResources.ts` vs `src/i18n/sandboxResources.ts`).

### B. Missing Files & Stale Counts in VFS
1. **Sandbox 32 Missing in VFS**: `/home/fusuy/sandboxes/` contains 31 sandboxes (stopping at `bifurcation-chaos.run`). `victory-proofer.run` is missing and must be added.
2. **Stale Sandbox Counts**:
   - `whoami` terminal command outputs: `"...and 24 zero-jank computing sandboxes."` (update to `32`).
   - `/home/fusuy/viblog/the-month-of-madness.txt` mentions `24 sıfır-jank fizik kum havuzu` (update to `32`).

### C. Missing Unix Core Commands
1. **`man` & `rtfm` Manual Pages Engine**:
   - Implement `man <command>` with full man pages formatted in classic Unix troff/roff styling:
     - `man ls`, `man cat`, `man cd`, `man tree`, `man grep`, `man find`, `man chmod`, `man cp`, `man mv`, `man diff`, `man nano`, `man rabbithole`, `man snake`, `man matrix`, `man neofetch`, `man whoami`, `man rtfm`, `man man`.
   - `rtfm` shortcut command: Prints the humorous yet educational guide on reading code, AST, and documentation.
2. **`cp` & `mv` Operations in VFS**:
   - `vfs.copyNode(srcPath, destPath)`: Copy files/directories.
   - `vfs.moveNode(srcPath, destPath)`: Rename or move files/directories.
   - Bind `cp` and `mv` in `CommandDispatcher`.
3. **`diff` Command**:
   - Compare two VFS files line-by-line with standard unified diff coloring (`+` green, `-` red).
4. **`nano` / `edit` In-Terminal Editor**:
   - Interactive mini text editor allowing viewing/editing/saving file contents directly inside the terminal overlay, eliminating the "command not found: nano" error.
5. **`sh` / `bash` Subshell Emulation**:
   - Handles subshell invocation and script execution cleanly.
6. **`history -c` Support**:
   - Clear history command buffer.

---

## 2. 📋 Target Files & Implementation Steps

| Step | File | Action |
|------|------|--------|
| 1 | [`src/utils/terminal/vfs.ts`](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/utils/terminal/vfs.ts) | Make VFS dynamically bilingual (`tr` / `en`), add `victory-proofer.run`, update `the-month-of-madness.txt` count, implement `copyNode(src, dest)` and `moveNode(src, dest)`, implement `setLanguage(lang)`. |
| 2 | [`src/utils/terminal/commands.ts`](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/utils/terminal/commands.ts) | Add `man`, `rtfm`, `cp`, `mv`, `diff`, `nano`, `sh`, `bash`, update `whoami` sandbox count to 32, add `history -c`, link `lang tr/en` to `vfs.setLanguage()`. |
| 3 | [`src/components/TerminalOverlay.astro`](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/TerminalOverlay.astro) | Initialize VFS with current page `lang` prop (`tr` / `en`), add nano interactive mode handling, update autocomplete dictionary. |
| 4 | [`tests/verify-build.mjs`](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/tests/verify-build.mjs) | Add Step 9 verifying bilingual VFS `cat` output on TR vs EN pages, all new terminal commands (`man`, `rtfm`, `cp`, `mv`, `diff`, `nano`), `victory-proofer.run` VFS registration, and 32-count integrity. |

---

## 3. 🧪 Verification Contract
1. Run `node tests/verify-build.mjs` (must exit 0 with 100% assertions passing).
2. Test terminal commands in browser preview (`http://127.0.0.1:4321`):
   - On `/`: `cat whoami.txt` (returns Turkish bio).
   - On `/en`: `cat whoami.txt` (returns English bio).
   - On `/en`: `cat sandboxes/particle-physics.run` (returns English description).
   - `man ls`, `man rtfm`, `rtfm`, `cp secret/secret1.txt backup.txt`, `mv backup.txt ren.txt`, `diff secret/secret1.txt ren.txt`, `nano notes.txt`.
3. Commit cleanly to git.
