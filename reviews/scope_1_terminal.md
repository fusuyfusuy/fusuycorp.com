# Scope 1 Audit Report: Virtual Terminal & Shell Subsystem

## Executive Summary
**Health Score: 8.5 (Minor)**
The Virtual Terminal subsystem demonstrates excellent structural integrity, zero-jank performance, and strict event lifecycle management. However, there are minor correctness issues in the AST parser regarding nested subshells and escaped quotes, as well as a latent DOM-based XSS vector in the output appending mechanism that should be hardened.

### Invariant Breaches
- **AST Parsing**: Nested subshells are not supported due to naive regex matching.
- **Robustness (Storage)**: Unbounded `outputHtml` accumulation in `localStorage`/`sessionStorage` can trigger a `QuotaExceededError` over long sessions.
- **Security (XSS Vector)**: `TerminalOverlay.astro` evaluates `<script>` tags dynamically inside `appendOutput`. While current commands use `escapeHtml`, this is a high-risk vector if any future tool or pipeline misses escaping.

---

## 1. Correctness (Score: 8.0)
- **Subshell Regex Limitation**: In `ast.ts` (`expandSubshells`), the regex `/\$\(([^)]+)\)|`([^`]+)`/g` uses `[^)]+`. This fails to parse nested parentheses, e.g., `$(echo $(whoami))`.
  - *Location*: `src/utils/terminal/ast.ts#L223`
- **Quote Escaping Flaw**: `ShellLexer.splitTokens` checks `prev !== '\\'` to determine if a quote is escaped. However, if the user inputs `\\"`, the backslash is escaping the backslash, not the quote. The lexer will erroneously consider the quote escaped.
  - *Location*: `src/utils/terminal/ast.ts#L42`

## 2. Robustness (Score: 8.5)
- **Error Isolation**: Excellent isolation. The AST pipeline cleanly passes context and catches subshell errors.
- **State Hydration Limit**: In `TerminalOverlay.astro`, `persistSession()` stores the entire `output.innerHTML` into `TerminalSessionStore`. A user running `tree` or `cat` on large files multiple times will bloat `outputHtml` and eventually hit the 5MB Web Storage quota.
  - *Location*: `src/components/TerminalOverlay.astro#L401`
  - *Remediation*: Truncate `output.innerHTML` (e.g., keep only the last 100 children) before persisting.

## 3. Performance & Memory (Score: 9.5)
- **TUI Game Cleanup**: `btop.ts`, `starfield.ts`, `vim.ts`, and `snake.ts` correctly clear timeouts, intervals, and `requestAnimationFrame` IDs in their respective `stop()` methods. Key listeners are properly bound and unbound using `_cleanupKeys` to prevent memory leaks.
- **WebAudio Context**: `sound.ts` correctly manages its node lifecycle. `this.ambientNodes` accurately tracks oscillators and filters, properly disconnecting them in `stopAmbient()`.

## 4. Security (Score: 8.0)
- **DOM XSS Vector**: `appendOutput` in `TerminalOverlay.astro` deliberately finds and executes `<script>` tags dynamically (`newScript.textContent = oldScript.textContent`). Although current commands (like `cat`, `echo`, `grep`) sanitize output with `escapeHtml()`, any missed sanitization or malicious VFS payload could achieve XSS.
  - *Location*: `src/components/TerminalOverlay.astro#L426`
  - *Remediation*: Since user-provided content shouldn't execute scripts within the terminal output history, either remove the dynamic script execution block or restrict it only to trusted system command outputs (e.g., via a safe wrapper).

## Actionable Remediations
1. **Fix AST Parsing**: Replace the subshell regex with a bracket-matching tokenizer.
2. **Cap Storage**: Implement a rolling window for `outputHtml` before calling `TerminalSessionStore.save()`.
3. **Remove Script Exec**: Remove the `querySelectorAll('script')` dynamic execution from `appendOutput` unless explicitly necessary for specific trusted interactive components.
