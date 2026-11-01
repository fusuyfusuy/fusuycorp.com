# Sandbox Audit — Master Summary (2026-10-16)

Scope: all 32 interactive sandboxes (`src/components/sandboxes/*.astro`, ~23.5k LOC) + shared shell (HUD, ActionBar, LearningDrawer, Pagination, Filter, `sandboxHud.ts`, `sandboxFullscreen.ts`). Method: 7 parallel hostile-prosecutor reviews, one per domain slice + one cross-cutting. Findings-only; no source changed.

Per-group reports (full findings with `file:line` + counterexamples):

| Report | Coverage |
|---|---|
| `sandbox_audit_2026-10-16_physics.md` | Particle, DoublePendulum, SoftbodyJelly, FluidDynamics, RelativisticNBody |
| `sandbox_audit_2026-10-16_audio.md` | Chiptune, Bytebeat, EuclideanRhythmWheel, Theremin, GranularShredder, AudioVisualizer3D |
| `sandbox_audit_2026-10-16_automata.md` | Automata, SmoothLife, Rule110, LangtonsAnt, Physarum, ReactionDiffusion, Sandpile |
| `sandbox_audit_2026-10-16_fractals.md` | StrangeAttractors, Poincare, Bifurcation, Barnsley, Chladni, LSystem, QuantumWalk |
| `sandbox_audit_2026-10-16_render.md` | SdfRaymarcher, DelaunayVoronoi, AsciiCam, Boids |
| `sandbox_audit_2026-10-16_esoteric.md` | BefungeVM, ModemTelecom, VictoryProofer (+ rabbithole HMAC cross-check) |
| `sandbox_audit_2026-10-16_shell.md` | Shared lifecycle pattern (all 32), shell components, i18n parity, test coverage map |

## Severity matrix

Counts are per-report; the cross-cutting lifecycle defect (below) is counted in each affected slice as well, so totals double-count it.

| Slice | Critical | High | Medium | Low | Total |
|---|---|---|---|---|---|
| Physics | 0 | 2 | 3 | 8 | 13 |
| Audio | 1 | 7 | 1 | 8 | 17 |
| Automata | 6 | 4 | 5 | 7 | 22 |
| Fractals | 3 | 0 | 6 | 14 | 23 |
| Render | 3 | 0 | 8 | 5 | 16 |
| Esoteric | 1 | 1 | 1 | 11 | 14 |
| Shell | 3 | 7 | 5 | 7 | 22 |
| **Total** | **17** | **21** | **29** | **60** | **127** |

## Release-blocking defects (ranked)

1. **[P0, cross-cutting] Teardown-before-`__sandboxBooted` guard freezes 25/32 sandboxes on every direct page load.** `init*()` cancels the live rAF and removes window listeners *before* the boot guard. Module eval boots the instance; Astro's ClientRouter then dispatches `astro:page-load` on `window` `load` (`node_modules/astro/dist/transitions/router.js:411`) — strictly after deferred-module execution — so the guaranteed second init kills the just-armed loop and early-returns at the guard. Affected file/line table: `sandbox_audit_2026-10-16_shell.md` §Pattern A. Only 7 files guard first (e.g. `ReactionDiffusionCanvas.astro:142-148`, `DelaunayVoronoiCanvas.astro:122-126`) — that is the correct shape. Runtime-verified with a harness replaying Astro's real event ordering (rAF log: arm → cancel → dead). Client-side navigation masks it; `tests/verify-sandbox-lifecycle-teardown.mjs` passes green because it only audits repeat-visit teardown text. Main-agent spot-check confirmed the ordering in `AbelianSandpileCanvas.astro:132-140`.
2. **[critical] `AudioVisualizer3DCanvas.astro:362-438` — `render()` is never started.** The only rAF calls are self-rescheduling (`:365`, `:437`); no kickoff exists. The 3D waterfall/Lissajous canvas draws zero frames for every user; only synth audio works. Verified: zero non-self `requestAnimationFrame` call sites in the file.
3. **[critical] `AsciiCamRaycaster.astro:167-178` — webcam deterministically dead.** `activeSessionId` increments before the boot guard, so the re-dispatch advances the session while the click handler closes over the old one; the race guard (`:343-346`) discards every granted stream. No error shown.
4. **[high] `BytebeatSynth.astro:422-431` — formula gate bypass → arbitrary JS.** `FORMULA_BLOCKED`/identifier allowlist is plain text; octal-escaped payloads (`Math.random['\143\157...'](...)()`) pass `isFormulaAllowed`, compile via `new Function`, and execute on every keystroke via the `compiled(0,32,32)` probe (`:459`) — no PLAY needed. Currently self-XSS; the gate is documented as a security boundary (`:418-420`) and a future share-link makes it stored XSS. Empirically verified by the slice reviewer.
5. **[high] `GranularShredderCanvas.astro:281-288` — permanent-silence state.** Bank click before START CLOUD creates `audioCtx` (`:164`) but not `masterGain`; the toggle builds the gain chain only `if (!audioCtx)`, so `triggerGrain` early-returns forever (`:230`) while the UI shows STOP CLOUD.
6. **[high] `ParticleCanvas.astro:641-648` — tokamak energy runaway.** Explicit-Euler v×B rotation multiplies |v|² by (1+θ²) per step; electrons get θ=0.352 at default Bz → ≈×400 energy/s against 0.992 damping. Ions decay, electrons explode into the walls. Fix: exact rotation (Boris push).
7. **[high] `DoublePendulumCanvas.astro:712-744` — grab/drag broken on all DPR>2 devices (every iPhone).** Pointer handlers use raw `window.devicePixelRatio` while `resize()`/`render()` clamp to 2; hit-test off by ≈cssW/2 and angle mapping 3×-stretched.

## High-frequency systemic issues

- **Touch double-fire (compat mouse events):** Rule110 tap-flip is a net no-op, LangtonsAnt spawns 2 ants/tap, Automata tap paints-then-erases (`AutomataCanvas.astro:1444-1453`); SmoothLife has no pointermove/pointerup so drag painting is dead with a latched `isMouseDown`. Unify on pointer events or `preventDefault` on touchstart.
- **Plus-mode toggle double-bind** (first visit binds twice → `sandbox:plus-toggle` flips twice = net zero); shell report covers `bindSandboxControls` teardown omitting button listeners.
- **tr/en parity broken pervasively:** labels objects defined but unused, markup/JS hardcode English (Befunge flips language mid-session on the tr page; SoftbodyJelly, SdfRaymarcher, DelaunayVoronoi, Modem ship dead i18n dicts).
- **Zero-jank violations:** per-cell array literals + per-frame color arrays in Automata hot loops (`:568-574`, `:937-942`); per-particle `rgb()` strings in StrangeAttractors (`:567`); `shadowBlur` over ~10k `fillRect`/frame (Chladni); per-event `ImageData` reallocation; synchronous 500k-`fillRect` repaints; full L-system re-stroke per frame. Violates the repo's TypedArray zero-allocation invariant.
- **Physics model honesty:** `RelativisticNBodyCanvas.astro:405-456` is pure Newtonian + Plummer softening despite "genel görelilik düzeltmeleri" page copy; Fluid `V_CAP=10` admits 72-cell advection jumps vs its claimed 1-cell CFL (`FluidDynamicsCanvas.astro:336-342`) — fast drags collapse the dye field.
- **Resource/edge:** SDF raymarcher has no `webglcontextlost` handling and can latch drag on `pointercancel`; Delaunay `rSq:Infinity` sentinel poisons Bowyer-Watson on degenerate triples + O(N²) retriangulation at the 511-site cap; Chiptune scheduler has no backlog clamp (throttled tab → oscillator storm); Befunge VM has no step budget (infinite program = main-thread hang); Bytebeat `gainNode` leak per play/stop cycle.

## Verified clean (after counterexample search)

Boids spatial hash (O(N·k), cell ≥ perception radius) and fixed-step audio graph; AsciiCam getUserMedia denial/track-release paths (once the session-guard bug is fixed); SDF raymarch termination (128-step cap); Bytebeat evaluator vs loop/NaN/allocation vectors (escape vectors aside); QuantumWalk simulation core; Barnsley IFS math; RK4/Verlet/Stam/figure-8 core integrators in the physics slice; rabbithole HMAC-SHA256 is RFC-correct (non-constant-time compare + 32-bit MAC truncation noted, below bar for a privilege-less local keepsake).

## Recommended fix order

1. **Guard-first lifecycle ordering** in the 25 Pattern-A files (single mechanical change, mirror the 7 compliant files) + fix `tests/verify-sandbox-lifecycle-teardown.mjs` to assert boot-order, not teardown text — the suite is currently green over a frozen site.
2. **Dead-features trio:** AudioVisualizer3D rAF kickoff, AsciiCam session-guard ordering, GranularShredder gain-chain creation.
3. **Bytebeat evaluator hardening** (real tokenizer or sandboxed interpreter; drop `new Function`).
4. **Physics P1s:** tokamak rotation integrator, pendulum DPR unify, fluid velocity cap.
5. **Touch unification** (pointer events) + Plus-mode bind fix.
6. **tr/en parity sweep** + zero-jank hot-loop allocations.
