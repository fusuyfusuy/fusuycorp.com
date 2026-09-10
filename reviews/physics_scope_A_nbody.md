# Scope A Audit — Many-Body Particle + N-Body Physics

Targets: `src/components/sandboxes/ParticleCanvas.astro` (1534 lines),
`src/components/sandboxes/RelativisticNBodyCanvas.astro` (589 lines),
`tests/verify-particle-physics.mjs`.
Method: direct read of both files in full + `tests/verify-particle-physics.mjs`
executed (passes, exit 0) + repo-wide sibling comparison for DPR/touch patterns.
No subagents used.

## Health Score: 7.6 / 10 (Moderate)

Correct physics core with real guards where it matters, clean teardown wiring,
and zero injection surface — pulled down by a mobile canvas-sizing defect shared
by both files, missing DPR scaling, frame-rate-dependent integration, and an
unbounded body list in the N-body sim.

## Dimension scores

| Dimension | Score | Band |
|---|---|---|
| 1. Correctness (integrators, softening, div-by-zero, NaN, dt, boundaries) | 7.5 | Moderate |
| 2. Robustness (resize, DPR, pointer/touch, teardown, RAF, mobile) | 7.0 | Moderate |
| 3. Performance (SoA, GC churn, allocs/frame) | 7.8 | Moderate |
| 4. Security (XSS/injection in labels) | 10 | Exemplary |

## Prior-claims verdict

| Claim | Verdict |
|---|---|
| Kerr-jet 0/0 division guard | CONFIRMED — `Math.max(dist, 0.001)` at ParticleCanvas.astro:763,770; plus `\|\| 1` fallbacks at :614 (tokamak) and :832 (emitter burst), `\|\| 0.1` at :584 (pilot-wave speed norm). The `dist < eventHorizonR` teleport branch at :753 takes the exact-zero path before any division. |
| Euler substepping | HALF-CONFIRMED — NBody does fixed `dt = 0.5` / 4 substeps (RelativisticNBodyCanvas.astro:377-383). ParticleCanvas uses single explicit-Euler step per RAF, no substepping. |
| DPR scaling | REFUTED for scope — neither file references `devicePixelRatio`. Sibling sandboxes (DoublePendulum, EucldieanRhythmWheel, SdfRaymarcher, Bytebeat) all scale by DPR; these two render at CSS pixels (blurry on retina). |
| Touch support | CONFIRMED with gap — ParticleCanvas has touchstart/move/end handlers (:1117-1140) and NBody has pointerdown + `touchAction = 'none'` (:158,:330). Gap: ParticleCanvas sets no `touch-action: none` and its touchmove is `passive: true`, so mobile drags can scroll the page instead of steering particles. |

## Findings (top 5)

1. Shared mobile canvas-sizing defect — backing store sized from the outer
   container, not the canvas wrapper (ParticleCanvas.astro:360-365,
   RelativisticNBodyCanvas.astro:365-371). On mobile the HUD sits in normal flow
   below the canvas, so `container.getBoundingClientRect().height` exceeds the
   displayed canvas height: the drawing is vertically compressed AND pointer
   coordinates (CSS px from `getBoundingClientRect`) no longer match physics
   coordinates (backing-store px). Remediation: size from
   `canvas.parentElement` (the `.sandbox-canvas-wrapper`) or `canvas.clientWidth/
   clientHeight`, and scale pointer input by `canvas.width / rect.width`.
2. ParticleCanvas re-init leaks window/canvas listeners
   (ParticleCanvas.astro:278-279 vs :1089-1157, :1532-1533). Re-entry cancels
   the old RAF but never removes the previous closure listeners, then adds a
   full duplicate set (resize, mouseup, keydown, canvas mouse/touch/wheel).
   NBody does this correctly with stored handler refs removed at init top
   (:138-153). Remediation: mirror the NBody pattern — hoist handlers to module
   scope and remove before re-adding.
3. NBody has no body cap and no escape handling
   (RelativisticNBodyCanvas.astro:302-319, :380-425). "+5 asteroids" is
   unbounded on an O(n²) pairwise loop with 4 substeps, and there is no boundary,
   velocity cap, merger, or escaped-body cleanup (max accel near the 35000-mass
   hole is ~G·m/100 per frame², enough to slingshot bodies to permanent
   off-screen exile while still costing pair evaluations and trail writes).
   Remediation: cap bodies (~150) with oldest-asteroid eviction, clamp speed,
   and recycle/remove bodies beyond ~3× viewport diagonal.
4. Frame-rate-dependent integration in both sims (ParticleCanvas.astro:1064-1082,
   RelativisticNBodyCanvas.astro:432-443). Physics advances per-RAF-call with
   fixed increments, so a 120 Hz display runs the sim ~2× faster than 60 Hz and
   NBody's `dt = 0.5` is unrelated to elapsed time. Remediation: accumulate real
   elapsed time, clamp the frame delta (e.g. ≤50 ms), and step the fixed-dt
   integrator in a bounded loop.
5. Per-frame string/GC churn in hot renderers (ParticleCanvas.astro:978,1028;
   RelativisticNBodyCanvas.astro:454-459,484,496). Kerr/supernova modes build an
   `hsl(...)` template string per particle per frame (up to 10k), and NBody
   strokes ~30 grid lines plus per-body `shadowBlur` each frame. Remediation:
   quantize speed→color into a small precomputed palette array, draw the grid to
   an offscreen canvas on resize, and restrict `shadowBlur` to the black hole.

## Further notes (minor)

- No `isFinite`/NaN sentinels anywhere in scope; risk is low (softenings +100 /
  +300 / +400 / +900 and reflective walls contain values) but one NaN would
  persist forever — a cheap per-frame `Number.isFinite` spot-check on mouse
  input and NBody velocities is worthwhile.
- `tests/verify-particle-physics.mjs` re-implements the force law in the test
  instead of importing it, so it verifies its own copy, not the shipped code;
  it also covers none of the five plus-regimes, the NBody integrator, or
  teardown. Treat its green run (confirmed exit 0 this session) as a smoke test,
  not a contract.
- NBody `resize()` keeps bodies but never re-clamps them into view (:365-374);
  shrinking the window strands bodies off-screen with no recovery except reset.
- Pilot-wave injection (`waveU0[idx] += 1.8` per particle per frame, :576) has
  no saturation clamp; damping (0.982, :524) holds it in practice, but a clamp
  would make stability structural rather than empirical.
- Security: no `innerHTML`/`outerHTML`/`insertAdjacentHTML` in scope; all HUD
  writes are `textContent` with static strings, canvas `fillText` uses static
  core names — no user-controlled string reaches a sink. No audio in either
  component, so `audioCtx.close()` is N/A.
