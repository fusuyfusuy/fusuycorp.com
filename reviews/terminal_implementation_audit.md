# Terminal Subsystem — Implementation Audit & Critique

**Scope**: `src/utils/terminal/` (30 modules, 12,789 lines) + `src/components/TerminalOverlay.astro` (1,178 lines)
**Method**: static metrics (CC-proxy, brace-matched catch analysis), live module invocation via `tsx`, bundle extraction from `dist/`
**Date**: 2026-09-11

---

## Verdict

The terminal is **the most capable thing in this repo and the least well-factored.** The engineering depth is real — a hand-written RFC-compliant SHA-256, a real shell AST with pipes/redirection/logical operators, Vim/Nano/less/tmux emulation, a 3-stage ARG with cryptographic adjudication, and four difficulty tiers that genuinely change behaviour. It is 36 sandboxes' worth of ambition in one subsystem.

The problem is not capability, it is **coupling and unenforced invariants**. One 973-line function owns the entire UI. The security model claims tamper-proofness it cannot have client-side. The master gate reports 30/30 green while silently skipping 5 suites — including the primary game-loop suite. Two competing localization mechanisms coexist, and the four largest modules use the wrong one.

Nothing here is broken per se. The concern is that the terminal is the part of the site most likely to keep growing, and its current shape makes each addition more expensive and less verifiable than the last.

---

## What is genuinely good

State it plainly, because these are not accidents:

- **`sha256Bytes` + `hmacSha256` are correct.** 80/80 HMAC-SHA256 vectors match `node:crypto` across key lengths {0,1,32,63,64,65,100,200} × message lengths {0,1,55,56,63,64,65,100,120,1000} — both 64-byte block boundaries and all padding edge cases. Hand-rolling SHA-256 without a test vector suite usually fails. This does not.
- **Teardown is disciplined.** `setupQuakeTerminal()` guards on `__initialized` so `astro:page-load` cannot double-bind; `StarfieldSimulation.stop()` cancels its RAF; the confetti loop is self-terminating; `astro:before-swap → persistSession` is wired. The repo's teardown invariant is respected.
- **The shell is real.** `ShellLexer`/`ShellParser`/`ShellEvaluator` implement genuine pipe, redirection, and `&&`/`||` semantics with subshell-safe evaluation. The fuzzer suite (10-deep pipes, nested quotes, `$?` propagation) passes.
- **Tier behaviour is meaningfully differentiated.** Godmode suppresses suggestions, redacts hints, and glitches on error — verified live, not just declared.
- **`session.ts` documents its own schema limitation** (`console.warn` on version mismatch, "no migration applied") instead of silently corrupting. That is exactly right.

---

## Findings

### F1 — CRITICAL: the victory token is forgeable, and the gate's "Anti-Tamper" assertion is vacuous

ADR-005 claims: _"math guarantees proof authenticity."_ It does not. The HMAC signing key ships to the client.

**Proof chain (all evidence produced this session):**

1. `getSecretSalt()` (`rabbithole.ts:10`) decodes an obfuscated byte array: `_0x_s_mask[i] ^ 0x5A`.
2. The mask **and** its single-byte XOR key are emitted into the shipped bundle:

```text
dist/_astro/rabbithole.BbZY1aE_.js          ← contains the mask literal 28,15,9,15,3,5,8,27
dist/_astro/TerminalOverlay.astro_...js     ← contains it again
```

1. Recovering the key from **the bundle alone** (no `src/` access):

```text
from SHIPPED BUNDLE ONLY -> "FUSUY_RABBITHOLE_GENESIS_2026_SALT_984392"
equals the HMAC signing key : true
```

1. Minting a token for an arbitrary future timestamp never having touched the ARG, then feeding it to **the production verifier**:

```text
FORGED  : RABBITHOLE-6C857C07-0BADF00D-B43E772F
VERIFIER: {"valid":true,"timestampSec":1820687367,"nonce":"0x0BADF00D",
           "solveDateIso":"2027-09-11T18:29:27.000Z", ...}
>>> ACCEPTED
```

The token that `victory-proofer` celebrates as proof of a solved ARG is **not** proof of anything. It is a self-asserted claim with a checksum.

**Why the gate misses it.** `tests/verify-build.mjs:632` asserts the _plaintext_ salt never appears in `dist/`:

```js
const saltGrep = execSync(
  "grep -rn 'FUSUY_RABBITHOLE_GENESIS_2026_SALT_984392' dist/ || true",
).trim();
assert.equal(
  saltGrep,
  "",
  "Plaintext secret salt must NOT appear in dist/ bundles",
);
```

This passes **by construction** — the secret is XOR-encoded, so the plaintext literal can never appear regardless of how weak the encoding is. The test checks a property that is true for both a secure implementation and a trivially reversible one. It is security theater.

**Honest framing of severity.** For a personal site this is not a breach — there is no privilege to escalate and no data behind the token. The defect is **the claim, not merely the mechanism**: ADR-005, the `victory-proofer` UI, and the gate all assert cryptographic authenticity that does not exist. Per the repo's own "See Something, Say Something" principle, this is exactly the case that must be said loudly rather than left as a comfortable fiction.

**The fix is a claim correction, not a crypto upgrade.** No client-side scheme can make this tamper-proof; anything the browser can verify, the user can forge. Two honest options:

```ts
// Option A (no infrastructure): reframe as proof-of-effort, not proof-of-authenticity.
// Keep the token as a self-referential souvenir; drop "tamper-proof" from ADR-005,
// the proofer copy, and the gate's "Anti-Tamper Security" section header.

// Option B (real verification): sign server-side. A token becomes
// RABBITHOLE-<ts>-<nonce>-<sig>, verified only by scripts/verify-token.mjs
// holding the key outside the bundle. Cost: the site gains a build/deploy dependency,
// which collides with ADR-006's zero-action deployment invariant.
```

### F2 — HIGH: the master gate silently skips 5 suites (false green)

`npm test` (= `tests/verify-build.mjs`) reports _"ALL 30 COMPREHENSIVE TEST BATTERIES PASSED"_. There are **37** suites on disk. Computed from the gate's own import/exec calls:

```text
suites executed by npm test : 32
suites on disk (excl. gate): 37

ORPHANED — never executed by the gate (5):
  - verify-automata-continuous.mjs
  - verify-automata-remediation.mjs
  - verify-chaos-esoteric-remediation.mjs
  - verify-physics-remediation.mjs
  - verify-terminal-game-loop.mjs
```

All five currently pass when run manually, so this is a **latent** hole, not an active failure — which makes it worse, not better: it will not announce itself until the day it matters. The orphan list is a precise map of which past remediation campaigns were never wired into the gate.

This one bit directly during this session: the godmode banner regression test I added to `verify-terminal-game-loop.mjs` is **not protected by `npm test`**. I only caught a real breakage because I ran that suite by hand.

**Fix**: derive the gate's suite list from the filesystem rather than hand-maintaining imports — a missing suite then becomes impossible by construction:

```js
const suites = fs
  .readdirSync("tests")
  .filter(
    (f) =>
      /^verify-|^audit-|^cruel-|^stress-/.test(f) && f !== "verify-build.mjs",
  )
  .sort();
for (const s of suites) execSync(`node tests/${s}`, { stdio: "inherit" });
```

### F3 — HIGH: one 973-line function is the entire UI

```text
setupQuakeTerminal()  →  973 lines   (TerminalOverlay.astro)
```

This single function contains the sound button, difficulty button, CRT toggle, fullscreen toggle, welcome banner, prompt renderer, session persistence, output cap, **and the complete 6-step interactive tutorial state machine** (ask/step/reminder/dismiss/complete/echo/match/gate/advance). It is the imperative shell with no core behind it — the exact inverse of the repo's stated "Functional Core, Imperative Shell" principle. Everything it does is reachable only through DOM side effects, so none of it is unit-testable; the surrounding suites compensate with `grep`-over-`dist/` assertions, which is why `verify-terminal-trigger.mjs` asserts `content.includes('lastToggleTime')` — a **string**, not a behaviour.

The tutorial alone is a self-contained `(Step, Input) → (Step, Output)` state machine and should not live inside a DOM closure.

### F4 — MEDIUM: 21 silently swallowed errors, 0 rethrows

Brace-matched analysis of every `catch` in the subsystem:

```text
SILENTLY SWALLOWED (empty body, incl. comment-only): 21
RECOVERS (non-empty, no rethrow)                   :  8
RETHROWS                                           :  0
```

Worst offenders: `sound.ts` (7 — lines 130, 134, 246, 378, 409, 469, 507), `identities.ts` (4), `session.ts` (3), `vfs.ts` (2), `difficulty.ts` (2).

**Nuance, honestly applied**: most of these are _defensible_. `localStorage`/`sessionStorage` legitimately throw in private-browsing and quota-exceeded modes, and the sites carry explanatory comments:

```ts
} catch {
  // Storage quota or permission error fallback
}
```

The critique is not that they rethrow — it is that **21 swallow sites share zero diagnostics channel.** A user whose ARG progress or 100-item history fails to persist receives no signal whatsoever; the state simply evaporates. Zero rethrows across 12.8k lines also means no invariant in this subsystem is ever enforced by failure — with the single, correct exception of `session.ts`'s version-mismatch `console.warn`. One shared, tier-aware `warnOnce()` would turn 21 silent erasures into an observable condition without changing control flow.

### F5 — MEDIUM: two competing localization mechanisms, and the big modules use the wrong one

A real catalog exists (`i18n.ts`, `getTerminalI18n(lang)`, function-valued entries like `success.dirCreated(...)`) and is imported by 7 modules: `ast.ts`, `modules/{apps,core,fs,sys,text,ui}.ts`.

But the **four largest and most complex modules bypass it** and inline translations directly into template literals:

```text
inline `isTr ? ... : ...` ternaries : 38 across 5 modules
  rabbithole.ts 18 · vfs.ts 14 · difficulty.ts 11 · ast.ts 9 · modules/core.ts 20
catalog key groups                  :  7
```

So the abstraction covers a thin slice while ~76 hardcoded strings (38 × 2 languages) sit unvalidated in the modules where they are hardest to check. The consequence is visible in the test suite's shape: `audit-terminal-suite.mjs` cannot assert translation parity structurally, so it must render output and grep for `'komut bulunamadı'` / `'command not found'`.

The catalog's entry type already supports the fix — `success.dirCreated(a, b)` takes arguments, so banner and hint strings of any complexity can move behind the same interface.

### F6 — MEDIUM: difficulty-tier `if/else` ladders (partially addressed)

The class-wide defect, root-caused and fixed for the welcome banner this session (see `.mimori/memory.md`, ADR-011): `TerminalDifficulty` is a 4-valued union consumed by `if/else` chains with a catch-all `else`, so `godmode` silently fell through into the beginner card — printing `BAŞLANGIÇ MODU` and 8 clickable chips, including the `rabbithole` ARG entry point, while declaring _"zero typo suggestions, redacted hints."_

`WELCOME_BANNERS: Record<TerminalDifficulty, ...>` now makes a missing tier a compile error. **Three ladders of the same shape remain** and are behaviourally correct today only because their `else` happens to be the right branch:

| Site                                                         | Current             | Risk                           |
| ------------------------------------------------------------ | ------------------- | ------------------------------ |
| `TerminalOverlay.astro:~300` `updatePrompt()`                | 4 tiers, 2 branches | godmode shares expert's prompt |
| `TerminalOverlay.astro:~230` `updateDifficultyButtonState()` | 4 tiers, 3 branches | godmode shares expert's colour |
| `ast.ts:553` unknown-command ladder                          | 4 tiers, 3 branches | landed correctly, no guard     |

Measured ladder density across the subsystem: **102 `else if`** (`modules/text.ts` 20, `ast.ts` 19, `vfs.ts` 14).

### F7 — LOW: duplicated constants and dead config

- **`'quantum-relay'` as a host fallback appears 5×** — `commands.ts:104`, `modules/sys.ts:204,268`, `modules/ui.ts:274,510`. No single source of truth.
- **Two independent `STORAGE_KEYS` exports** — `difficulty.ts:7` and `rabbithole.ts:20` — with colliding generic names.
- `difficulty.ts` had `promptUser`/`promptHost` with **zero readers** (`godmode-relay` occurred exactly once repo-wide: its own declaration). Removed this session.

### F8 — LOW: type holes at boundaries

23 `: any` / `as any` across the subsystem (`visualizer.ts` 4, `icebreak.ts` 3, `starfield.ts` 3, `btop.ts` 3), plus 2 `(window as any)`. The boundary cases are the concern, not the game code — `commands.ts:104` and `modules/sys.ts` fall back to `any` exactly where env typing matters.

### F9 — LOW: `Math.random()` fallback for the token nonce

`rabbithole.ts:161` falls back to `Math.random()` when `crypto.getRandomValues` is unavailable. **Credit where due**: `getRandomValues` is correctly preferred, and the nonce is a _signed, transmitted_ field, so its unpredictability is not load-bearing for authenticity. This is a documentation nit, not a vulnerability — flagged only because it sits in the crypto module and reads worse than it is.

### F10 — NOTE: self-critique — my own regression test was brittle, and autofix broke it twice

Honest accounting of the fix I shipped in the previous turn. I added a static assertion in `tests/verify-terminal-game-loop.mjs`:

```js
// BEFORE — formatting-coupled. Broke on autofix.
/WELCOME_BANNERS\s*:\s*Record<TerminalDifficulty/.test(diffSrc)

// AFTER — whitespace-normalised, format-agnostic.
const diffSrc = fs.readFileSync(...).replace(/\s+/g, " ");
/WELCOME_BANNERS: Record< TerminalDifficulty/.test(diffSrc)
```

pi-lens's formatter rewrapped `Record<TerminalDifficulty, (lang) => string>` across lines and the assertion failed — **twice**, including invalidating an edit's `oldText` mid-flight. The behavioural assertions (4 pairwise-distinct banners, per-tier badge ownership, chip count) were never at risk; only the static one. The lesson generalises: in a repo with an active autofix pipeline, static assertions must match on normalised or parsed content, never on exact formatting. Worth a lint rule or a shared helper rather than discipline.

---

## Structural metrics

```text
file                lines  catch(swallowed)   any  win.any  rand  i18n?  elseIf  depth
vfs.ts               1338     4(2)             0       0     0     14      14     11
rabbithole.ts        1185     0(0)             0       0     1     18       0      7
identities.ts        1183     4(4)             0       0     2      0       0      6
ast.ts                747     0(0)             0       0     0      9      19      6
modules/ui.ts         736     0(0)             1       0     1      2       2      6
modules/sys.ts        703     1(1)             1       1     0      0       2      6
modules/text.ts       701     4(0)             2       0     0      0      20      7
vim.ts                693     1(0)             1       0     0      0       2      5
modules/core.ts       670     0(0)             1       0     0     20       5      6
sound.ts              512    7(7)              0       0     9      0       5      5
...
TOTAL              12,789    29(21)           23       2    39     81     102     11
```

Three numbers tell the story: **21/29 catches swallow**, **0 rethrow**, and **102 `else if`** against a 4-value union that deserves table dispatch.

---

## Prioritised recommendations

| #   | Action                                                                                                                                                                                                                   | Effort | Payoff                                        |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ | --------------------------------------------- |
| 1   | **Fix the ADR-005 claim** — drop "tamper-proof"/"math guarantees authenticity" from the ADR, proofer copy, and the gate's "Anti-Tamper Security" header. Optionally rename the gate assertion to what it actually tests. | XS     | Honesty; removes a documented false guarantee |
| 2   | **Derive the gate's suite list from the filesystem** (`F2`) — closes the false-green hole for all 5 orphans at once.                                                                                                     | S      | Gate becomes trustworthy                      |
| 3   | **Replace the 3 remaining tier ladders with `Record<>` dispatch** (`F6`) — reuse the `WELCOME_BANNERS` pattern already proven this session.                                                                              | S      | Compile-time exhaustiveness                   |
| 4   | **Extract the tutorial from `setupQuakeTerminal`** (`F3`) into a pure `(Step, Input) → (Step, Output)` machine. Highest structural payoff in the subsystem; do it before the next feature lands on that function.        | M      | 973-line function becomes testable            |
| 5   | **Add a `warnOnce()` diagnostics channel** for the 21 swallow sites (`F4`) — no control-flow change.                                                                                                                     | S      | Silent state loss becomes observable          |
| 6   | **Migrate `rabbithole.ts` + `vfs.ts` strings into the existing `i18n.ts` catalog** (`F5`) — the interface already supports argument-taking entries.                                                                      | M      | Parity assertable structurally, not by grep   |
| 7   | Single-source `'quantum-relay'` and merge the two `STORAGE_KEYS` (`F7`).                                                                                                                                                 | XS     | Removes drift surface                         |
| 8   | Note `F10` in `.mimori` — static assertions must normalise whitespace under autofix.                                                                                                                                     | XS     | Prevents repeat churn                         |

**Sequencing**: 1 and 2 are independent and immediate. 3 is mechanical and low-risk. 4 is the one that changes the trajectory — everything else is cleanup by comparison.

---

## Limitations of this audit

- Metrics are regex/brace-matcher derived, not AST-based; `else if` counts include non-tier ladders, so treat 102 as a density signal, not a tier-specific figure.
- F1's forgery proof demonstrates key recovery + verifier acceptance. It does not attempt a real-world attack chain (there is no privilege to escalate), so severity is assessed as _claim integrity_, not breach exposure.
- `sound.ts`, `vim.ts`, `nano.ts`, `less.ts`, `btop.ts`, `tmux.ts` were measured structurally but not read line-by-line; no behavioural claims are made about them.
- `astro check` reports 17 pre-existing errors repo-wide, **0** in the four files touched this session; they are unrelated to this audit.

---

## OUTCOMES — remediation pass (2026-09-11)

### Fixed

| Finding                                   | Status                                                 | Evidence                                                                                                                                                                                                                                                                                       |
| ----------------------------------------- | ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **F1** forgeable token / false claim      | **Claim corrected** (mechanism deliberately unchanged) | 12 claim sites across 8 files; ADR-005 revised and the false sentence deleted; false phrases now grep to **0** in `src/`; honest copy confirmed in `dist/`; `verify-victory-proofer.mjs` gained 4 regression guards (`KERNEL ROOT`, `OFFICIAL`, `mathematically verified`, disclaimer present) |
| **F2** gate silently skips 5 of 37 suites | **Fixed**                                              | gate now derives its list from `fs.readdirSync('tests')`; output changed from `ALL 30 … PASSED` to `ALL 37 COMPREHENSIVE TEST BATTERIES PASSED` + `✓ 37 test batteries executed, 0 skipped`; proven safe by running all 37 standalone first (0 failures, 24s)                                  |
| **F6** tier `if/else` ladders             | **Fixed for all 4 sites**                              | `WELCOME_BANNERS` (banner) + new `TIER_PROMPTS` / `getTierPromptConfig` (prompt) + `DIFFICULTY_BUTTON_CLASS` (button); `grep "diff === 'beginner'"` on the overlay now returns **0**; verified at runtime that all 4 tiers resolve distinct rows                                               |
| **F4** 21 silently swallowed errors       | **Fixed**                                              | new `diagnostics.ts` (`warnOnce`, deduped by scope); **21 → 0** silent catches of 29, confirmed by an independent brace-matcher run by the parent (not the implementing agent's own script)                                                                                                    |

### Still open

- **F3** `setupQuakeTerminal()` 973-line god function — tutorial extraction delegated; prompt renderer + session persistence remain inline.
- **F5** `rabbithole.ts`/`vfs.ts` inline `isTr ?` ternaries bypassing the real `i18n.ts` catalog — deferred (held: string-heavy, churn-sensitive).
- **F8/F9** 23 `any`; `Math.random()` nonce fallback — unchanged, low priority.

### NEW FINDING — F11 (HIGH, tooling): the autofix pipeline rewrites whole files it touches

Discovered while auditing the delegated diffs. **This is not an agent defect; it is the repo's tooling.**

There is **no `.prettierrc`, no `.editorconfig`, no `biome.json`**, and `prettier` is **not a declared dependency** — yet `node_modules/.bin/prettier` exists and pi-lens autofix invokes it with **defaults** (`singleQuote: false`). Consequence: the moment any file is edited, its quote style is normalised and the file is rewritten.

Measured quote-style flip on files whose _intended_ change was tiny:

| file                               | intended change | HEAD `'`/`"` | now `'`/`"` | raw churn |
| ---------------------------------- | --------------- | ------------ | ----------- | --------- |
| `src/utils/terminal/ast.ts`        | **1 line**      | 311 / 149    | 33 / 427    | **394**   |
| `tests/verify-build.mjs`           | ~60 lines       | 1473 / 40    | 31 / 1426   | **1758**  |
| `src/utils/terminal/identities.ts` | 4 catches       | 2330 / 16    | 36 / 2320   | **2288**  |
| `src/utils/terminal/vfs.ts`        | ~5 lines        | 153 / 2342   | 363 / 2150  | **1728**  |

Why nobody noticed: **`git diff -w` cannot detect it** (quote characters are not whitespace), so the churn is invisible to the usual "ignore whitespace" review instinct. Only comparing the quote-character census against `HEAD` reveals it.

**Impact**: unreviewable diffs on every edit, by every agent, silently violating this repo's own _"Surgical Diffs & Anti-Drift: NEVER reformat … adjacent unrequested code"_ rule. The repo is mixed at HEAD (24,184 double vs 9,556 single overall, but individual `.ts`/test files are single-quote dominant), so the tooling normalises _toward_ the majority while rewriting single-quoted files wholesale.

**Recommendation**: commit a formatter config pinning the intended style (or disable the autofix pass), **then** re-verify. Until then, every future delegated edit will keep inflating diffs, and any static assertion must match on whitespace-normalised content (learned the hard way — see F10).
