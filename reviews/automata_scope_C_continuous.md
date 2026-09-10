# Scope C Audit — Continuous/Agent Automata (Physarum + SmoothLife)

**Date:** 2026-09-10
**Auditor:** Automata Scope C (continuous/agent)
**Targets:**
- `src/components/sandboxes/PhysarumCanvas.astro` (413 lines)
- `src/components/sandboxes/SmoothLifeCanvas.astro` (455 lines)
- `tests/stress-automata-regimes.mjs` (10 suites, ran this session: **EXIT 0, all pass**)

**Method:** direct read of both components in full; ran stress harness (`node tests/stress-automata-regimes.mjs`, tail verified, exit 0);
compared robustness patterns against the remediated physics components (`BoidsCanvas.astro` — `__sandboxBooted` guard at :370,
DPR cap at :556, fixed-step accumulator at :1175, finite-guards at :1476–1482, `touchstart` at :1408).
No subagents used.

**Scoring rubric:** Critical <7 · Moderate 7–8.4 · Minor 8.5–9.4 · Exemplary 9.5–10.

## Scores

| Dimension | Physarum | SmoothLife |
|---|---|---|
| 1. Correctness | 8.7 (Minor) | 8.9 (Minor) |
| 2. Robustness | 7.2 (Moderate) | 7.0 (Moderate) |
| 3. Performance | 7.8 (Moderate) | 5.5 (Critical) |
| 4. Security | 9.8 (Exemplary) | 9.8 (Exemplary) |
| **Mean** | **8.4** | **7.8** |

**Overall Health Score: 7.9/10 — Moderate.** Both simulations are faithful to their published models and
memory-safe (preallocated `Float32Array`s, no hot-loop allocation), but SmoothLife's per-frame brute-force
convolution is a Critical performance defect, and both components are missing every known physics-session fix
(boot guard, DPR, accumulator/dt clamp, finite-guards, touch) — verified individually below.

---

## Dimension 1 — Correctness

### Physarum (Jones 2010 sensor-motor model) — 8.7
- 3-sensor sampling present and correct: forward/left/right probes at ±`sensorAngle` (`PhysarumCanvas.astro:217-233`).
- Rotation/update logic follows Jones: keep heading if forward wins, random turn if forward is worst, else steer
  toward stronger side (`PhysarumCanvas.astro:235-243`). `turnSpeed = 0.4` hard-coded at :161 — reasonable value,
  but not exposed in UI and undocumented; speed `1.2 px/frame` at :245-246 likewise hard-coded.
- Trail deposit with clamp (`Math.min(...+1.0, 5.0)` at :257) and 3×3 box-blur diffuse × decay (`PhysarumCanvas.astro:262-274`) — correct.
- OOB sensor returns `-1` (:222-224), i.e. walls read as repellant; combined with reflective bounce (:249-252) this is a
  defensible boundary variant, not a bug.
- **Defect (minor): stale 1px border ring.** `diffuseAndEvaporate` only writes interior cells (`1..simH-2`, :263-264);
  edges of `diffusedMap` are never updated, yet `trailMap.set(diffusedMap)` (:273) copies those stale edges back every
  frame. Food painted near the border is erased on the next frame and the outer ring is pinned to stale values.
  Fix: run the blur over the full grid with clamped sampling, or copy `trailMap` edges into `diffusedMap` after the loop.
- **Doc mismatch (trivial):** HUD claims "35,000 sensory agents" (:126) but `NUM_AGENTS = 30000` (:193).

### SmoothLife (Rafler 2011) — 8.9
- Canonical parameters verified: `ra=12`, `ri=ra/3`, `b1=0.257`, `b2=0.336`, `d1=0.365`, `d2=0.549`,
  `alpha_n=0.028`, `alpha_m=0.147` (`SmoothLifeCanvas.astro:184-191`) — match the published Rafler rule.
- Sigmoid chain `sigma1/sigma2/S` (:193-203) matches the published transition function; explicit-Euler update
  `field += dt*delta` with `delta = 2S-1`, clamped to [0,1] (:324-333) — correct and unconditionally bounded.
- Toroidal sampling via modulo (:314, :285-286) matches the infinite-plane convention; `areaInner/areaOuter`
  normalization is hoisted outside the cell loop (:301-303). Correct.
- **Defect (minor): duplicate presets.** `pulsar` and `chaos` both call `seedSoup()` (:236) — two distinct buttons
  produce byte-identical behavior. Either differentiate (e.g. different densities/regions) or collapse to one button.
- `dt` slider range 0.05–0.3 default 0.15 (:114, :180) is within the stable explicit-Euler regime for these sigmoids,
  and the [0,1] clamp prevents explosion even at the top end. Stability itself is fine; the *effective* dt varies with
  display refresh rate (see Finding 2).

### Stress-harness coverage gap (both)
`tests/stress-automata-regimes.mjs` passes (verified this session, exit 0) but covers Conway/Lenia/Brian's
Brain/Turmites/Wireworld/Cyclic — **it asserts nothing about the Jones sensor-motor step or the Rafler S-function.**
Scope C targets have zero committed-test coverage. Any remediation below should land with a small committed test
(e.g. sensor-winner steering table; `S(n,m)` spot values vs. closed-form computation).

---

## Dimension 2 — Robustness

Verified each known physics-session fix against both files — **none are applied**:

1. **No `__sandboxBooted` guard (both).** `initPhysarum()` (:411-412) and `initSmoothLife()` (:453-454) re-run on every
   `astro:page-load` with no idempotence guard (contrast `BoidsCanvas.astro:370`). Double-init consequences differ:
   - Physarum removes `resize` and cancels `rafId` on re-entry (:135-139) but re-adds `keydown` (:390-398),
     slider/action/canvas-`click` listeners every time. N accumulated `keydown` handlers means Tab toggles the HUD
     N times — with an even count the HUD appears to ignore Tab entirely.
   - SmoothLife removes window-level `mousemove/mouseup/resize` via stored refs (:146-158 — better than Physarum)
     but re-adds `mousedown` on canvas plus all preset/palette/slider/toggle/seed/clear listeners (:230-273, :293-297).
     Mostly idempotent by accident (paint, seed), but it leaks closures on every SPA revisit.
2. **No fixed-step accumulator / dt clamp (both) — frame-rate coupling.** Physarum computes `dtMs` (:318) but uses it
   only for the FPS counter; `updateAgents()` + `diffuseAndEvaporate()` run once per rAF (:328-329). SmoothLife calls
   `step()` once per rAF (:360-362). On 120/144 Hz displays both simulations evolve 2–2.4× faster than on 60 Hz.
   For SmoothLife this silently changes the *effective* integration step — exactly what the dt-stability dimension forbids.
3. **Raw slider parses, no finite-guards (both).** Physarum `parseInt`/`parseFloat` at :172-185; SmoothLife
   `dt = parseFloat(dtSlider.value)` at :267-270 (contrast `BoidsCanvas.astro:1476-1482`). Concrete failure: a NaN `dt`
   defeats the [0,1] clamp (`NaN < 0` and `NaN > 1` are both false), so `field` fills with NaN, which then spreads
   through every neighborhood sum — permanently and silently bricking the sim until re-seed. Range inputs make this
   unlikely via UI, but the guard is one line (see remediation).
4. **No DPR handling (both).** `resize()` sets `canvas.width = rect.width` CSS pixels (`PhysarumCanvas.astro:295-300`;
   `SmoothLifeCanvas.astro:341-346`) with no `devicePixelRatio` scaling (contrast `BoidsCanvas.astro:556`).
   Visual impact is softened because both sims render via a low-res offscreen buffer anyway, but it diverges from the
   site standard and leaves text/HUD-adjacent canvas edges blurry on retina.
5. **Mouse-only input (both).** Physarum paints food on `click` only (:277) — no drag, no touch/pointer.
   SmoothLife uses `mousedown/mousemove/mouseup` (:293-297) with no `touchstart`/`pointerdown` (contrast
   `BoidsCanvas.astro:1408`). The HUD literally invites "Click & drag to paint", which does nothing on touch devices
   (touch-drag scrolls the page instead of painting).
6. **Resize preserves sim state (both — good).** Grids are fixed (`320×220`, `160×120`) and resize only affects the
   display canvas, so no soliton/trail data is lost on resize. Only `window resize` is observed (no ResizeObserver on
   the wrapper) — acceptable, matches pre-remediation physics baseline.

### Teardown (both — adequate)
`astro:before-swap` cleanup cancels rAF and removes window-level listeners (`PhysarumCanvas.astro:400-408`;
`SmoothLifeCanvas.astro:434-449`). Element-scoped listeners die with the swapped DOM. The leak vector is re-init
without swap (Finding 1), not teardown.

---

## Dimension 3 — Performance

### Physarum — 7.8 (Moderate)
- Good bones: preallocated `Float32Array` trail/position/angle buffers, reused `ImageData`, zero hot-loop allocation.
- Cost per frame: 30k agents × (3 senses + steering + move) ≈ 150k+ trig calls (`Math.cos/sin` at :219-220, :245-246),
  plus 320×220×9 ≈ 634k diffuse ops, plus 70k-pixel render branch. Comfortable on desktop; likely sub-30fps on
  low-end mobile. Trig memoization or a shared heading-vector table would buy headroom but is not urgent.
- Frame-rate coupling doubles cost on 120 Hz+ displays for zero visual benefit (same Finding 2) — an accumulator
  with a max-steps-per-frame cap fixes correctness *and* bounds worst-case CPU.

### SmoothLife — 5.5 (Critical)
- `step()` (`SmoothLifeCanvas.astro:300-338`) runs a 25×25 neighborhood loop **per cell per frame**: 160×120 = 19,200
  cells × 625 offsets ≈ **12M iterations/frame**, each performing a `Math.sqrt`, two comparisons, two modulo
  operations, and float accumulation. At 60fps that is ~720M inner iterations/sec — unachievable in JS; expect
  single-digit fps on typical hardware, i.e. the flagship interaction of this sandbox is a slideshow.
- Remediation (stacked, in order of payoff):
  1. Precompute inner/outer **offset index tables once** (radii are constants) — eliminates `sqrt`, both comparisons,
     and all four modulos from the hot loop (toroidal wrap becomes table lookup or precomputed per-row base).
  2. Cap steps with the same fixed-step accumulator as Finding 2 (e.g. max 2 steps/frame) so slow frames degrade to
     slow-motion instead of a death spiral.
  3. If still slow: exploit kernel symmetry / separable approximation, or step the field at half rate and interpolate
     the render (the offscreen blit already decouples the two).

---

## Dimension 4 — Security — 9.8 (both)

No `innerHTML`, no URL/query parsing, no network, no `eval`/`Function`, no `localStorage`. All HUD updates go through
`textContent`; all numeric input flows through `parseInt`/`parseFloat` into arithmetic. Canvas-only rendering, no
user data retention. Clean. (The NaN-poisoning path in Finding 3 is a robustness bug, not an attack surface —
a hostile value can at worst freeze one sandbox's own field.)

---

## Top 5 findings (with remediation)

1. **SmoothLife 12M-iteration brute-force convolution per frame** (`SmoothLifeCanvas.astro:300-338`) — Critical.
   Precompute inner/outer offset tables once (radii constant); add step cap; consider half-rate stepping.
2. **Frame-rate coupling, both sims** (`PhysarumCanvas.astro:317-329`; `SmoothLifeCanvas.astro:359-362`) — Moderate.
   Port the `BoidsCanvas.astro:1175` fixed-step accumulator (with `Number.isFinite` frame guard at :1185) so 60/120/144 Hz
   behave identically and slow frames degrade gracefully.
3. **Missing `__sandboxBooted` guard + re-init listener leaks** (`PhysarumCanvas.astro:411-412`; `SmoothLifeCanvas.astro:453-454`) — Moderate.
   Port `BoidsCanvas.astro:370-371`; make Physarum's `keydown` registration re-entry-safe like SmoothLife's window handlers.
4. **Unguarded slider parses; NaN permanently poisons SmoothLife field** (`SmoothLifeCanvas.astro:267-270`; `PhysarumCanvas.astro:172-185`) — Moderate.
   Port the `clampFinite` helper pattern (`BoidsCanvas.astro:1476-1482`); clamp `dt` to [0.05, 0.3] in code, not just in markup.
5. **Mouse-only input; advertised drag-paint broken on touch** (`PhysarumCanvas.astro:277`; `SmoothLifeCanvas.astro:293-297`) — Moderate.
   Switch to Pointer Events (`pointerdown/move/up` + `setPointerCapture`), following `BoidsCanvas.astro:1408`; add DPR-aware
   resize (`BoidsCanvas.astro:556`) in the same pass since both touch the canvas-geometry path.

## Minor items
- Physarum stale 1px border ring in diffuse (:262-273); HUD "35,000" vs `NUM_AGENTS = 30000` (:126 vs :193).
- SmoothLife `pulsar`/`chaos` presets both call `seedSoup()` (:236) — differentiate or merge.
- Unexposed Physarum constants (`turnSpeed`, 1.2 px speed at :161, :245) — document or expose.
- Committed-test gap: stress harness covers six other regimes, not Jones/Rafler. Add sensor-steering and `S(n,m)` unit tests.
