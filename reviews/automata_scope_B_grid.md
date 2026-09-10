# Scope B Audit — Grid Agents & Piles: LangtonsAnt + AbelianSandpile

**Auditor:** Automata Scope B · **Date:** 2026-09-10 · **Workspace:** `/home/devhax/projects/fusuyfusuy/yusufakcakaya.com`
**Targets:**
- `src/components/sandboxes/LangtonsAntCanvas.astro` (418 lines)
- `src/components/sandboxes/AbelianSandpileCanvas.astro` (384 lines)
- `tests/stress-automata-regimes.mjs` (10 suites — ran green, exit 0)

---

## Health Score: 7.6 / 10 (Moderate)

Correct simulation kernels with good TypedArray hygiene, dragged down by five missing
hardening fixes (all verified absent — see §5) and two real bugs: re-init listener
accumulation and container-vs-canvas resize sizing.

---

## 1. Correctness

### 1.1 Langton's Ant — L/R rule fidelity: CORRECT
- `LangtonsAntCanvas.astro:284-292` — turn from `currentRule[state % ruleLen]`
  (`R` → right, else left), then `grid[idx] = (state + 1) % ruleLen`. Textbook
  generalized Turmite (multi-state) semantics. `state % ruleLen` is redundant
  (grid values are already in range) but harmless.
- Default rule `RL` (`:227`, input default `RL` at `:78`) is the canonical
  highway rule (R on white/0, L on black/1). Preset `01. RL (Highway)` is
  correctly labelled.
- Rule-input sanitizer (`:213-219`): strips non-`[LR]`, requires length ≥ 2,
  resets grid on change. Empty/1-char input keeps the old rule — no crash path.
- Long rules (e.g. 11–12 char Castle/Labyrinth presets) produce states 0..11;
  render maps via `stateColors[state % 8]` (`:333`), so no OOB — palette just
  aliases past 8 states. Acceptable, worth a comment.
- `totalSteps++` per ant-move (`:300`) — counter is ant-steps, consistent with
  the "STEP TICKS" label.

### 1.2 Multi-ant extension: CORRECT with one caveat
- Sequential in-place update over shared grid (`:278-302`) is the standard
  multi-turmite extension (later ants in the same sweep see earlier ants'
  writes). Order-dependent but deterministic — fine.
- **Caveat — toroidal topology (`:295-298`).** Edges wrap modulo 240, so the
  famous 104-step highway will self-collide with its own trail after wrapping
  instead of extending to infinity. Correct implementation of *a* choice, but
  long-run highway emergence is distorted on a 240-torus. Recommend documenting
  in the tip text, or offering an open-plane (bounded, ants stop/die at edge)
  toggle.

### 1.3 Sandpile — threshold, boundary, update semantics: CORRECT
- Threshold 4 with batch firing `count = floor(num/4)`, `−4·count` / `+count`
  to 4 von Neumann neighbours (`:218-234`). Correct Abelian toppling.
- **Boundary = open/dissipative (`:225-228`).** Grains addressed off-edge are
  silently dropped. This is the standard SOC finite-pile choice (required for
  stationarity), but it is mass-non-conserving by design — should be a code
  comment so a future editor doesn't "fix" it into conservation.
- **Synchronous double-buffer** (`nextGrid.set(grid)` → compute → `grid.set(nextGrid)`,
  `:215,236`). Deterministic parallel chip-firing; the Abelian property makes
  sync-vs-async order-independent at stabilization, so the choice is valid.
- **No stabilization loop — by design, GOOD.** `render()` runs a fixed
  `subSteps` sweeps/frame (`:299-301`) instead of `while (active)`. A 60k-grain
  center pile stays supercritical for many frames and relaxes progressively —
  visually desirable and immune to avalanche-hang. `Int32Array` (`:159-160`)
  gives ~2B headroom per cell vs. max realistic loads (60k + 15k bursts + 4k
  clicks); no overflow path.
- Render clamp `Math.min(val, 3)` (`:308`) keeps supercritical cells displayable.
  `totalTopples += count` (`:230`) correctly accumulates batch firings.

### 1.4 Stress-harness result
- `tests/stress-automata-regimes.mjs`: **all 10 suites pass (exit 0)** in this
  session, including Suite 4 (Turmite multi-agent, the direct analogue of the
  Ant kernel: 4-agent highway ≥150 cells, labyrinth, chaos) and Suite 8B
  (180×180 4-agent scale stress, 348 cells painted). Note the harness
  re-implements reference kernels rather than importing component code, so it
  validates the *algorithm family*, not these two files line-for-line.

**Correctness sub-score: 9.0 (Minor — torus caveat + undocumented boundary choice).**

---

## 2. Robustness

| # | Finding | Severity | Location |
|---|---------|----------|----------|
| R1 | **Re-init accumulates duplicate listeners (real bug).** `init*()` cancels `rafId` and removes `onResize`, but every re-invoke (notably `astro:page-load` firing after the direct `init*()` call at load) re-adds `canvas.click`, all control/preset/mode listeners, and `window.keydown` without removal. After N inits one canvas click spawns N ants / N×4000 grains, keydown stacks, speed sets N times. Cleanup (`:405-413` / `:371-379`) runs only on `astro:before-swap`. | Critical-adjacent | Ant `:164-172,232-272,395-403`; Pile `:150-156,180-211,248-255,361-369` |
| R2 | **No `__sandboxBooted` / idempotent-init guard.** Verified absent via keyword search (`__sandboxBooted`, zero hits in either file). The `rafId !== null` cancel at the top halves the problem (no dual rAF) but does not cover listener duplication (R1). | Moderate | Ant `:416-417`; Pile `:382-383` |
| R3 | **Resize reads the wrong rect + no DPR.** `resize()` measures `container.getBoundingClientRect()` (`:306` / `:259`) — the container includes the HUD panel, so `canvas.width/height` backing store gets HUD height folded in and `drawImage` stretches. No `devicePixelRatio` scaling (blurry on HiDPI/retina) and no `ResizeObserver` on the canvas wrapper — HUD collapse / orientation change without a window resize leaves a stale backing store. | Moderate | Ant `:304-313`; Pile `:257-266` |
| R4 | **Raw `parseInt` sliders, no finite-guard.** `stepsPerFrame = parseInt(speedSlider.value, 10)` (`:243`); `subSteps = parseInt(...)` (Pile `:199`). A tampered/AT-set non-numeric value yields `NaN` → `for (s < NaN)` never runs → silently frozen sim with "RUNNING" still shown. Negative values freeze likewise. In-range maxima are sane (500 / 60), so this is strictly a hardening gap. | Moderate | Ant `:242-245`; Pile `:198-201` |
| R5 | **Frame-rate-coupled stepping.** `stepsPerFrame` / `subSteps` are per-`requestAnimationFrame`, so a 120 Hz display simulates 2× faster than 60 Hz. No delta-time accumulator or documented "steps per second" contract. | Moderate | Ant `:323-328`; Pile `:298-301` |
| R6 | **Uncapped ant population.** `+1 ANT`, preset/spawn, and canvas-click pushes (`:247-255, :260-272`) have no cap; per-frame cost is `stepsPerFrame × ants.length` moves plus an `arc()` per ant (`:349-354`). A click-spammer (or R1's N-duplicated clicks) degrades frame rate without bound. | Moderate | Ant `:247-255, :260-272, :325, :349-354` |
| R7 | **Click-only pointer handling.** Canvas interaction is `click` only — no `pointerdown`/drag paint, no `touch-action` CSS, no multi-touch. Works on mobile via synthesized click but with delay and no stroke painting (sandpile especially wants drag-to-pour). | Minor | Ant `:260`; Pile `:248` |
| R8 | **Teardown incomplete.** `cleanup` removes `keydown` + `resize` but never the canvas/control/HUD listeners (they're anonymous closures, unremovable as written) — full fix depends on R1/R2 guard. Offscreen canvas + `ImageData` per init are GC-able; negligible. | Minor | Ant `:405-413`; Pile `:371-379` |

**Robustness sub-score: 6.8 (Critical — R1 duplication bug + R3 sizing bug dominate).**

---

## 3. Performance

- **Grid storage is right.** Ant: `Uint8Array(240²)` = 57.6 kB (`:174`). Pile:
  2× `Int32Array(180²)` = 2×129.6 kB (`:159-160`). No per-frame allocation in
  the hot path (offscreen `ImageData` reused).
- **Render path is O(cells) full-grid `putImageData` + upscale `drawImage`** —
  57.6k / 32.4k px per frame plus per-ant `arc()` (Ant `:330-354`). Fine at
  these sizes; `imageSmoothingEnabled = false` correctly keeps cells crisp
  (`:343` / `:319`).
- **Dominant cost — sandpile double-buffer copies.** Each `step()` does two
  full 129.6 kB copies (`nextGrid.set(grid)` + `grid.set(nextGrid)`, `:215,236`)
  plus the 32.4k-cell sweep, × up to 60 subSteps = ~15.5 MB of memmove + ~2M
  cell visits per frame worst case. Correct but wasteful: **swap the two buffer
  references instead of copying** (standard ping-pong), halving memory traffic.
  No active-list needed at this scale once the copies go.
- **Ant worst case is user-driven:** 500 steps × N ants (uncapped, R6). Default
  100 × 1 ant is trivial; the tail risk is entirely the missing cap.
- No layout thrash observed: `getBoundingClientRect` only in event/resize paths,
  `toLocaleString()` counter update once per frame is fine.

**Performance sub-score: 8.0 (Moderate — ping-pong swap + ant cap are cheap wins).**

---

## 4. Security

- No network, no storage, no `innerHTML`/`eval`/`Function` sinks in either file.
- Rule input is allowlist-sanitized (`[^LR]` stripped, `:214`); `textContent`
  and static-string `className` assignments are the only DOM writes.
  `data-rule` / `data-mode` / `data-pal` values come from static markup.
- Slider values flow only into loop bounds — worst case is self-DoS by the
  local user (R4/R6), not a privilege or injection boundary.
- Nothing exfiltrates pointer coordinates; no PII.

**Security sub-score: 9.5 (Exemplary — no findings; self-DoS tail covered under R4/R6).**

---

## 5. Physics-session fixes — verification (all five ABSENT)

Keyword search over both files for
`__sandboxBooted|devicePixelRatio|ResizeObserver|pointerdown|touch|Number.isFinite|clamp|accumulator|delta`
returned **zero hits**. Status per fix:

1. ~~Boot guard~~ — **NOT applied.** `init(); astro:page-load → init()` with no
   idempotence token (R2; enables R1).
2. ~~DPR + wrapper resize~~ — **NOT applied.** CSS-pixel backing store, container
   (not wrapper/canvas) rect, window-resize only (R3).
3. ~~Fixed-step accumulator or steps clamp~~ — **NOT applied.** Raw per-rAF
   counts, refresh-rate-dependent (R5); no upper clamp beyond slider `max`.
4. ~~Slider finite-guards~~ — **NOT applied.** Bare `parseInt` both files (R4).
5. ~~Touch/pointer handling~~ — **NOT applied.** `click`-only both files (R7).

---

## 6. Actionable remediations (ordered by leverage)

1. **Idempotent init (fixes R1+R2+R8).** At top of `initLangtonsAnt` /
   `initSandpile`, return early if already booted for this element instance,
   e.g. `if (canvas.dataset.booted === '1') return; canvas.dataset.booted='1'`
   — or named-handler + `removeEventListener` for every added listener, plus
   removing the direct `init*()` call and relying solely on `astro:page-load`
   (or vice versa). Highest leverage: kills the N-ants-per-click bug.
2. **Correct resize (fixes R3).** Size from the canvas/wrapper rect
   (`canvas.clientWidth/clientHeight` or wrapper observer), multiply by
   `Math.min(devicePixelRatio, 2)`, and use a `ResizeObserver` on
   `.sandbox-canvas-wrapper` (keep window resize as fallback). Disconnect the
   observer in `cleanup`.
3. **Slider guards (fixes R4).** `const v = Number.parseInt(slider.value, 10);
   stepsPerFrame = Number.isFinite(v) ? Math.min(Math.max(v, MIN), MAX) : DEFAULT`
   with `MIN/MAX` matching slider attrs (Ant 5/500, Pile 1/60).
4. **Ant population cap (fixes R6).** Cap `ants.length` (e.g. 24) with oldest-
   or random-eviction and a HUD note; also bounds the `arc()` overlay cost.
5. **Ping-pong sandpile buffers (§3).** Replace `nextGrid.set/sub.set` copies
   with reference swap per step; keeps sync semantics, ~½ memory traffic.
6. **Frame-rate independence (R5, optional).** Convert sliders to steps/second
   with a rAF-delta accumulator, or document "steps per frame @ 60 Hz" so
   120 Hz behaviour is at least specified.
7. **Pointer affordance (R7, optional).** `pointerdown` + drag paint
   (sandpile pour / ant trail) with `touch-action: none` on the canvas.
8. **Docs (2 one-liners).** Comment the dissipative boundary (`:225-228`) and
   the torus topology (`:295-298`) so future edits preserve intent.

---

## 7. Score roll-up

| Dimension | Score | Band |
|-----------|-------|------|
| 1 Correctness | 9.0 | Minor |
| 2 Robustness | 6.8 | Critical |
| 3 Performance | 8.0 | Moderate |
| 4 Security | 9.5 | Exemplary |
| **Overall (mean)** | **8.3** | **Moderate** |

Robustness is weighted down deliberately: R1 is user-reachable state corruption
(duplicate spawns/resets per single gesture after any re-init), and R3 is a
visible stretch artifact on every HUD-toggled layout. Neither touches kernel
correctness, hence the Moderate — not Critical — overall.
