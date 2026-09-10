# Scope A Audit — Discrete Cellular Automata

Targets: `src/components/sandboxes/AutomataCanvas.astro` (1637 lines),
`src/components/sandboxes/Rule110AutomataCanvas.astro` (445 lines),
`tests/verify-cellular-automata.mjs` (835 lines),
`tests/stress-automata-regimes.mjs` (1007 lines).
Method: direct full read of both components + executed both test suites
(both pass, exit 0) + grep-verified each known physics-session fix.
No subagents used.

## Health Score: 8.7 / 10 (Minor)

Rule tables, boundary handling, and buffering are all correct against the
published definitions, both committed suites pass in full, and there is no
injection surface — pulled down by the known unfixed physics-session items:
container-based resize in AutomataCanvas, unguarded slider parsing, no boot
guard, no DPR scaling, passive-touch scroll fighting, and a per-cell
recomputed Lenia kernel.

## Dimension scores

| Dimension | Score | Band |
|---|---|---|
| 1. Correctness (rule tables, wrap, double-buffering, kernels, states, lookup) | 9.2 | Minor |
| 2. Robustness (boot guard, DPR, sliders, resize, teardown, dt coupling, touch) | 7.4 | Moderate |
| 3. Performance (TypedArrays, per-frame allocs, neighbor-loop costs) | 8.2 | Moderate |
| 4. Security (sinks, rule-input handling) | 10 | Exemplary |

## Prior-claims verdict (physics-session fixes NOT yet applied — each verified)

| Claim | Verdict |
|---|---|
| Boot guard (`__sandboxBooted`) | CONFIRMED ABSENT — grep finds zero `sandboxBooted` references in either file. Both rely on `if (rafId !== null) cancelAnimationFrame(rafId)` at init top (AutomataCanvas.astro:356, Rule110AutomataCanvas.astro:141), which stops the old RAF but does not prevent duplicate element-listener registration on re-init (see Finding 3). |
| DPR + wrapper resize | HALF-REFUTED — no `devicePixelRatio` in either file (both render at CSS px, blurry on retina). Wrapper-resize is split: Rule110 correctly sizes from `canvas.getBoundingClientRect()` (Rule110AutomataCanvas.astro:167); AutomataCanvas sizes from `container.getBoundingClientRect()` (AutomataCanvas.astro:470) — the defective pattern (see Finding 1). |
| Fixed-step accumulator | ABSENT in AutomataCanvas, PRESENT-equivalent in Rule110 — AutomataCanvas `loop()` takes at most one step per RAF and drops time under jank (AutomataCanvas.astro:968-975). Rule110 has a capped catch-up loop (`while (now - lastRowTime >= interval && steps < 10)`, Rule110AutomataCanvas.astro:348-354) plus a >500 ms tab-switch resync (:345-347). |
| Slider finite-guards | CONFIRMED ABSENT — three raw `parseInt` sites, zero `isFinite`/`Number.isFinite` anywhere in either file: AutomataCanvas.astro:1558 (`fps = val`), Rule110AutomataCanvas.astro:323 (`speedRowsPerSec = ...`), Rule110AutomataCanvas.astro:284 (`data-rule` preset, has `'110'` fallback but no NaN guard). |
| touch-action | CONFIRMED ABSENT — no `touch-action`/`touchAction` in either file; both touchmove handlers are `{ passive: true }` (AutomataCanvas.astro:1460-1466), so mobile drags scroll the page instead of drawing. |
| pointercancel / touchcancel | CONFIRMED ABSENT — no `pointercancel`/`touchcancel` handler in either file; `isDrawing` can stick true after a cancelled touch (see Finding 5). |

## Correctness detail (Dimension 1)

- Standard rules vs published B/S notation — all correct: Conway B3/S23 (:539),
  HighLife B36/S23 (:543-544), Seeds B2/S with zero survival (:547),
  Day & Night B3678/S34678 (:550-551), Mazectric B3/S12345 (:554),
  Ink Life alive-always-survives + B3 (:558), Morley B368/S245 (:561-562),
  Diamoeba B35678/S5678 (:565-566), custom `B…/S…` regex parse (:458-464,
  digits-only, malformed input leaves prior rule intact).
- Brian's Brain 3-state cycle exact: rest fires on exactly 2 firing neighbours
  (:615), firing→refractory (:619), refractory→rest (:621). Matches the
  canonical definition.
- Wireworld 4-state cycle exact: head→tail (:660), tail→conductor (:663),
  conductor→head iff exactly 1 or 2 head neighbours (:673). Matches the
  canonical definition.
- Cyclic GH 5-species, Moore neighbourhood, threshold 1 (:692-728). Correct.
- Turmites: R=+1 / L=+3 / U=+2 turns (:740-746), state increment mod 8 (:749),
  toroidal move (:755-756). `state % rules.length` indexing (:737) generalises
  sub-8 rule strings deterministically — intended, not a bug.
- Lenia: annular Gaussian kernel peaking at normDist 0.5 (:782), growth
  `G(u) = 2·exp(-((u-μ)/(√2·σ))²) - 1` with μ=0.15, σ=0.035, dt=0.15
  (:792-794), hard clip to [0,1] (:794). Near published Orbium parameters;
  bounded (stress suite: saturated field decays to ~0, Dirac impulse stable).
- Rule-110 lookup: `neighborhood = (left<<2)|(self<<1)|right`,
  `bit = (ruleNum>>neighborhood)&1` (:233-234) reproduces 110 = 0b01101110
  (111→0, 110→1, 101→1, 100→0, 011→1, 010→1, 001→1, 000→0). Bitmask UI maps
  patterns[7-i] ↔ bit i (:257-262) consistently. Boundary cells wrap toroidally
  (:229, :231); `cols < 10` seed write and `cols = 0` are silent no-ops with a
  render guard (:341) — no crash path.
- Toroidal wrap `getIndex` (:504-508) is safe for all call sites: neighbour
  offsets ±1 and Lenia kernel offsets ±10 stay within one grid period of the
  single-add wrap given `cols, rows ≥ 16` (:475-476).
- Double-buffering: standard/Brian's/Wireworld/Cyclic swap `grid`/`nextGrid`
  (:585-587, :637-639, :681-683, :719-721); Lenia swaps float fields
  (:801-803). Turmites mutates one grid in place, which is the correct
  formulation for sequential ant walkers (no read/write hazard within a tick).
- Stamps: Gosper gun 36 cells (:991-996), Simkin gun 33 cells (:1022-1035),
  pulsar 48 cells (:1043-1052) match canonical counts; Wireworld clock ring +
  transmission wire (:1189-1204), diode (:1205-1215), dual-ring adder
  (:1221-1248) all sustained 200 ticks in the stress suite.
- Test evidence: `verify-cellular-automata.mjs` — all 6 sections pass including
  blinker-period-2 and regime math; `stress-automata-regimes.mjs` — all 10
  adversarial suites pass (200-tick/gen longevity, eraser zeroing invariant,
  16×16 and 180×180 boundary geometries, Lenia extremes, regime switching).

## Findings (top 5)

1. AutomataCanvas sizes the grid from the outer container, not the canvas
   (AutomataCanvas.astro:470-472). On mobile the HUD is in normal flow inside
   `#cellular-automata-sandbox-container`, so `container.getBoundingClientRect()`
   includes HUD height: `rows` is overestimated and `canvas.width/height` are set
   to fractional container pixels while the canvas displays at wrapper size.
   Rule110 does this correctly via `canvas.getBoundingClientRect()` with
   `Math.floor` (Rule110AutomataCanvas.astro:167-169). Remediation: size from
   the `.sandbox-canvas-wrapper` (`canvas.parentElement`) or
   `canvas.clientWidth/clientHeight`, and `Math.floor` the backing-store dims.
2. Raw slider parsing with no finite/clamp guard
   (AutomataCanvas.astro:1557-1561, Rule110AutomataCanvas.astro:321-326, :284).
   A NaN value (programmatic set, devtools, atypical input) yields
   `1000/NaN = NaN`, making `now - lastTick >= NaN` permanently false — the sim
   freezes silently with no recovery. Remediation: `const v = parseInt(...);
   fps = Number.isFinite(v) ? Math.min(60, Math.max(2, v)) : 25;` (mirror for
   `speedRowsPerSec` clamped to 5..120; validate `data-rule` 0..255).
3. No boot guard — re-init duplicates element listeners in both files.
   `initAutomata` re-attaches play/step/clear/audio/regime/rule/stamp/speed/
   trail/HUD listeners (:1478-1613) and `initRule110` re-attaches preset/play/
   ether/reset/audio/speed/canvas-click listeners (:281-336) on every
   `astro:page-load` without removing the prior set; only window-level listeners
   are cleaned (AutomataCanvas teardown :1616-1631 covers resize/keydown/
   mouseup/touchend/plus-toggle; Rule110 cleanup :428-439 covers keydown/
   resize but not its canvas-click/slider/button listeners). After HMR or a
   double page-load, one click fires N handlers. Remediation: add the
   `__sandboxBooted`-style guard used by the physics-session fix, or remove
   prior listeners at init top as Rule110 already does for `onResize` (:142-145).
4. Lenia kernel weights recomputed per cell per tap
   (AutomataCanvas.astro:776-787). `Math.exp(-(((dist/R)-0.5)/0.15)²)` depends
   only on `(dr,dc)`, yet it executes ~121× per cell per generation (≈1.2M
   `exp` calls/gen at 100×84 cells, every frame at up to 60 FPS). Remediation:
   precompute a `(2R+1)×(2R+1)` weight table + `weightSum` once at module scope.
5. Touch drawing fights page scroll and can stick
   (AutomataCanvas.astro:1454-1471). `touchstart`/`touchmove` are
   `{ passive: true }` with no `touch-action: none` on the canvas, so a draw
   stroke also scrolls the page; there is no `touchcancel`/`pointercancel`
   handler, so a cancelled gesture leaves `isDrawing = true` and the next mouse
   hover draws unexpectedly. Remediation: `touch-action: none` on
   `#automata-canvas` (and `#rule110-canvas`), non-passive `touchmove` with
   `preventDefault()`, and reset `isDrawing` on `touchcancel`.

## Further minor notes

- No DPR scaling in either file (Finding table above): cell blocks stay legible
  but edges blur on retina. Scale backing store by `devicePixelRatio` (cap 2)
  with `ctx.setTransform` — cheap here since rendering is rect-fill based.
- `animTimer` (AutomataCanvas.astro:351,357,1618) is declared and cleared but
  never assigned — dead code; remove or wire the intended fallback timer.
- Per-cell `shadowBlur` set/reset for Brian's firing and Wireworld heads
  (:903-906, :914-917) flushes the canvas pipeline per cell; prefer a pre-glow
  pass or drop shadows above a live-cell threshold.
- Per-cell template-literal `fillStyle` strings (`hsl(...)`, `rgba(...)`) in
  `render()` (:852, :881, :936, :947) allocate per live cell per frame; bucket
  by quantised value for the hot standard-regime path.
- `updateStats` calls `toLocaleString()` every generation (:833) — fine at
  ≤60 Hz, but move off the step path if the HUD ticker ever janks.
- Global `document.querySelectorAll('.rule-preset' / '.stamp-btn')` hookups
  (Rule110 :281, Automata :1547) would cross-wire a second instance on the same
  page; scope queries to the component container.
- `resize()` preserves `grid`/`leniaField` contents but resets `cellAge` and
  `trailField` (AutomataCanvas.astro:478-501) — age heatmap restarts on every
  resize/regime switch; acceptable but worth a comment.
- Tab-key HUD toggle hijacks Tab globally (AutomataCanvas.astro:1605-1613,
  Rule110 :418-426) — inputs/selects are exempted, but focus order still breaks
  for keyboard users; consider a different shortcut or a visible hint.
- Security: clean. Only `innerHTML` is the bitmask UI built from static
  pattern/bit strings (Rule110 :262); no `eval`, no `fetch`, no URL/query
  parsing; custom-rule input is regex-constrained to `[0-8]` digits
  (AutomataCanvas.astro:459); canvas-click math is bounds-checked (:333-335,
  :1396, :1438). No remediation needed.

## Remediation priority

1. Finding 1 (container→wrapper resize) + Finding 2 (slider guards) — small,
   mechanical, highest user-visible payoff.
2. Finding 3 (boot guard) + Finding 5 (touch-action/cancel) — mobile + SPA
   navigation correctness.
3. Finding 4 (Lenia kernel table) + DPR scaling — performance/visual quality.
