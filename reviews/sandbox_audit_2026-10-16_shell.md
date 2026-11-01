# Cross-cutting Sandbox Review

Scope: shared sandbox shell (`SandboxLearningDrawer.astro`, `SandboxActionBar.astro`, `SandboxPagination.astro`, `SandboxFilter.astro`, `src/utils/sandboxHud.ts`, `src/utils/sandboxFullscreen.ts`) + the shared lifecycle pattern across all 32 sandboxes in `src/components/sandboxes/`, plus cross-cutting vectors (lifecycle contract, `__sandboxBooted`, duplication, i18n, test coverage, HUD standardization drift).

Companion per-sandbox group reports (full per-file findings for the 32 sandboxes):
- `/tmp/sandbox-review/audio-sandboxes-review.md` (Bytebeat, Chiptune, Euclidean, Theremin, GranularShredder, AudioVisualizer3D — 17 entries)
- `/tmp/sandbox-review/automata-sandboxes-review.md` (Automata, Rule110, SmoothLife, LangtonsAnt, Physarum, Sandpile, ReactionDiffusion — 22 entries)
- `/tmp/sandbox-review/physics-sandboxes-review.md` (Particle, DoublePendulum, FluidDynamics, SoftbodyJelly, RelativisticNBody, QuantumWalk, Boids — 13 entries)
- `/tmp/sandbox-review/esoteric-sandboxes.md` (Befunge, ModemTelecom, VictoryProofer — 14 entries)
- `/tmp/sandbox-review/fractal-chaos-math-sandboxes.md` (StrangeAttractors, Poincare, Bifurcation, Barnsley, Chladni, LSystem, QuantumWalk — 23 entries)
- `/tmp/sandbox-review/rendering-capture-sandboxes.md` (SdfRaymarcher, DelaunayVoronoi, AsciiCam, Boids — 16 entries)

Aggregate: 105 report entries, of which 18 (12 critical + 6 high) are repeats of the single cross-cutting lifecycle defect (Pattern A below). Deduped: **88 distinct findings — 3 critical, 8 high, 24 medium, 53 low**.

---

## Per-file findings

### Shared lifecycle pattern (Pattern A — 25 of 32 sandboxes)
- [SEVERITY: critical] Teardown runs before the `__sandboxBooted` guard inside `init*()`, so the guaranteed second init call on every first visit kills the just-booted instance and then early-returns — animation loop cancelled, listeners detached, nothing restarts. Counterexample (runtime-verified in a Node harness replaying the real event order): hard-load `/sandboxes/sandpile`. Module script runs `initSandpile()` (AbelianSandpileCanvas.astro:131) — boots, `rafId` armed. Astro ClientRouter then dispatches `astro:page-load` on `window` `load` (`node_modules/astro/dist/transitions/router.js:411` + `events.js` `triggerEvent` on `document`); `initSandpile()` runs again: line 132 `cancelAnimationFrame(rafId)` kills the only pending frame, lines 133-136 remove `onResize`, then line 140 `if ((container as any).__sandboxBooted) return;` returns — the same container node still carries the flag. rAF log: `arm, cancel` — loop dead forever. The harness `/tmp/sandbox-review/harness/run.mjs` reproduces exactly this (`RESULT: CONFIRMED`). The same holds for the first client-side navigation to a page (its bundle module evaluates during `runScripts()` which is awaited before `onPageLoad()`), and it self-masks on *revisits* within a session (module already in registry → only one init) — which is why `tests/verify-sandbox-lifecycle-teardown.mjs` ("repeat-visit teardown", exit 0) never catches it. Fix: check `__sandboxBooted` before any teardown (the shape already used by the 7 compliant files).

Affected (teardown-before-guard) with anchors — teardown span / guard line:
| File | teardown | guard |
|---|---|---|
| AbelianSandpileCanvas.astro | 132-137 | 140 |
| AsciiCamRaycaster.astro | 172 | 178 |
| AudioVisualizer3DCanvas.astro | 137-154 | 158 |
| AutomataCanvas.astro | 355-356 | 360 |
| BefungeVmCanvas.astro | 155-158 | 163 |
| BoidsCanvas.astro | 348-365 | 370 |
| BytebeatSynth.astro | 309 (`cleanupBytebeat()`) | 314 |
| ChiptuneSynth.astro | 472-479 | 483 |
| ChladniPlatesCanvas.astro | 147-150 | 155 |
| DoublePendulumCanvas.astro | 362-365 | 375 |
| EuclideanRhythmWheel.astro | 179-182 | 187 |
| FluidDynamicsCanvas.astro | 132-145 | 149 |
| GranularShredderCanvas.astro | 129-132 | 137 |
| LangtonsAntCanvas.astro | 148-151 | 156 |
| ModemTelecomCanvas.astro | 130-133 | 138 |
| ParticleCanvas.astro | 280 | 284 |
| PhysarumCanvas.astro | 135-138 | 143 |
| PoincareHyperbolicCanvas.astro | 147-160 | 164 |
| QuantumWalkCanvas.astro | 145-148 | 153 |
| RelativisticNBodyCanvas.astro | 139-152 | 156 |
| Rule110AutomataCanvas.astro | 141-144 | 148 |
| SdfRaymarcherCanvas.astro | 137-149 | 153 |
| SmoothLifeCanvas.astro | 146-158 | 162 |
| SoftbodyJellyCanvas.astro | 135-148 | 152 |
| ThereminCanvas.astro | 144-147 | 152 |

Compliant (guard first; teardown reached only on fresh nodes): BarnsleyFernCanvas.astro:154-156, BifurcationChaosCanvas.astro:146-148, DelaunayVoronoiCanvas.astro:125-127, LSystemFloraCanvas.astro:146-148, ReactionDiffusionCanvas.astro:146-148, StrangeAttractorsCanvas.astro:151-153, VictoryProoferCanvas.astro:259-260.

### src/utils/sandboxFullscreen.ts
- [SEVERITY: high] `bindSandboxControls` teardown omits the `fsBtn`/`exitFsBtn`/`plusBtn` click listeners it registered — sandboxFullscreen.ts:290-297 vs registrations at 247-257, 274-287. Because `SandboxActionBar.astro` runs `setupActionBars()` twice on every first visit (module eval at line 160 + `astro:page-load` at 161; the cleanup at 94-95 cannot unbind the buttons), both bindings attach handlers to the same buttons. The plus button handler (274-287) reads `data-plus-active`, flips it, dispatches `sandbox:plus-toggle` — run twice per click it flips to `true` then immediately back to `false`, dispatching `active:true` then `active:false`. Counterexample: hard-load `/sandboxes/boids`, unlock Plus mode, click "PLUS MODA GEÇ →" — nothing happens; the drawer ends on NORMAL and Boids' predator regime never activates. The fullscreen button likewise invokes two competing `toggleSandboxFullscreen` calls per click (second may reject into the CSS-fallback catch at 30-34 while native fullscreen engages). Fix: keep listener refs and remove them in the returned teardown (or guard against re-binding).

### src/components/sandboxes/SandboxActionBar.astro
- [SEVERITY: high] First-visit double-binding of all action-bar buttons (consequence of the sandboxFullscreen teardown omission above) — SandboxActionBar.astro:127-149, 160-161. Counterexample: see sandboxFullscreen.ts finding; on every first visit per session the plus/fullscreen buttons receive two handlers, making plus-mode toggling a net-zero flip and fullscreen toggling a race.
- [SEVERITY: low] Locale detection for the plus-status indicator is path-derived at click time and ignores `lang` props — SandboxActionBar.astro:143 (`document.documentElement.lang === 'tr' || !window.location.pathname.startsWith('/en')`). If `BaseLayout` ever sets `lang` inconsistently with the URL prefix, the indicator flips language; the component already receives a `lang` prop (line 11) that is not used for this string.

### src/components/sandboxes/SandboxLearningDrawer.astro
- [SEVERITY: medium] `astro:before-swap` teardown is registered once with `{ once: true }` behind a never-reset `beforeSwapBound` flag — SandboxLearningDrawer.astro:208, 265-271. After the first view-transition navigation consumes the listener, no `astro:before-swap` cleanup ever runs again in the session; teardown is deferred to the next `setupLearningDrawers()` on `astro:page-load`, and `window`-level `sandbox:plus-toggle` listeners from dead drawers persist across swaps. Contract violation of the lifecycle pattern every sandbox follows (re-register teardown per boot).
- [SEVERITY: low] Experiment-mode badge strings are hardcoded English for both locales — SandboxLearningDrawer.astro:116 (`NORMAL`), 238 (`'⚡ PLUS MODE' : 'NORMAL'`), while the same file localizes sibling strings at 156-165 via `validLang` ternaries. Counterexample: open any tr sandbox page — the badge reads "NORMAL" instead of Turkish.
- [SEVERITY: low] Container lookup fallback binds to an arbitrary `.brutal-border-thick[id$="-container"]` — SandboxLearningDrawer.astro:220-222. On pages with multiple thick-bordered containers the drawer's `data-plus-active` initial state is read from the wrong node (the bubbled `window` listener masks it for events, but the initial state at 247 can be wrong).

### src/components/sandboxes/SandboxFilter.astro
- [SEVERITY: low] Result total and per-category counts are hardcoded (`32` literal at SandboxFilter.astro:34-35 and `count: 32/6/6/7/6/7` at src/data/sandboxCategories.ts:40-53) while the page badge derives `sandboxProjects.length` at runtime (src/pages/sandboxes/index.astro:24). Today 32 = 32 = the 32 `SANDBOX_CATEGORIES` entries, but nothing derives one source from another: adding a sandbox silently desynchronizes "32 / 32 DENEY" and every category tab count. Counterexample: add a 33rd sandbox card — the filter badge still reads 32/32 and the "ALL" tab count is wrong.

### src/components/sandboxes/SandboxPagination.astro
- [SEVERITY: low] `SANDBOX_CATALOG` (SandboxPagination.astro:9-42) hard-duplicates the 32-slug catalog with per-locale titles already present in `src/i18n/projects.ts`; and an unknown `currentSlug` silently falls back to `validIndex = 0` (lines 44-45) so prev/next link to the wrong neighbors instead of failing. Counterexample: add a sandbox page but forget the catalog row — pagination skips it entirely; pass a typo'd slug — the page renders prev→last, next→catalog[1] with no error.

### src/utils/sandboxHud.ts
- [SEVERITY: low] The "Standardized Zero-Jank Sandbox HUD Engine" is dead code: `initSandboxHud` has zero importers anywhere in `src/` (grep-verified). All 32 sandboxes inline their own ~40-line HUD toggle copy instead (see Cross-cutting §3), and the copies have drifted from the engine: the engine's Tab guard includes `isContentEditable` (sandboxHud.ts:72-87) and manages `aria-expanded` (36-39); none of the 31 inline copies do either (grep: 0 files contain `isContentEditable|aria-expanded`). Either adopt the engine or delete it — as-is it misrepresents the standard.

---

## Cross-cutting patterns

### 1. Lifecycle contract consistency (vector 1)
All 32 sandboxes register `astro:before-swap` teardown (`{ once: true }`, once per boot), all `cancelAnimationFrame` in teardown, and every file that constructs an `AudioContext` calls `.close()` in teardown (Boids also stops/disconnects its drone nodes). No file omits a teardown registration. The contract is nonetheless broken in practice by Pattern A (25 files): teardown executes at the wrong time (re-entry) and the correct time (before-swap) is left with nothing to clean. Additional lifecycle outliers found by group audits:
- AudioVisualizer3DCanvas.astro: render loop is never started (see rollup) — rAF lifecycle exists but has no kickoff.
- SandboxActionBar/SandboxLearningDrawer deviate from each other's re-registration strategy (see Per-file findings).

### 2. `__sandboxBooted` guard (vector 2)
The guard is stored on the container/canvas DOM node in all 32 files (never module-level or `window`-level), so it is inherently reset by view-transition DOM swaps — no stale-boot bug across navigations exists. The failure mode is the inverse: on first visit the same node is visited twice by init (module eval + `astro:page-load`), and in the 25 Pattern-A files the second pass tears the instance down before the guard stops it. Fix direction: guard-first (7 compliant files prove the intended shape).

### 3. Duplication: HUD collapse / resize / DPR boilerplate (vector 3)
The same blocks are copy-pasted per sandbox:
- HUD block (isHudCollapsed + `toggleHud()` + 3 listeners + window `keydown` Tab handler + teardown removals): ~40 LOC (measured: BarnsleyFernCanvas.astro:374-413; ChladniPlatesCanvas.astro:364-403).
- DPR resize block (`function resize()` with `Math.min(window.devicePixelRatio || 1, 2)` + canvas sizing): ~16 LOC (measured: BarnsleyFernCanvas.astro:281-296).
- Present in 31/32 files (all except VictoryProofer) ⇒ **≈56 LOC × 31 ≈ 1,700 LOC duplicated**, against a 98-LOC shared engine that nobody imports. The LOCALITY rule ("extract only at ≥ 3 occurrences") is exceeded 31×; extraction is overdue.

### 4. i18n tr/en parity (vector 4)
- Page pairs: `src/pages/sandboxes/` and `src/pages/en/sandboxes/` are byte-for-byte slug-identical (33 files each incl. `index.astro`); every one of the 32 sandbox components is referenced exactly once per locale. **No page orphans.**
- Labels blocks: the per-component `labels` objects have matching tr/en key sets in all 32 files (scripted key-set diff: zero mismatches).
- Drift is in the *consumption*: 20+ files ship translated `labels` but render/overwrite HUD text with hardcoded English (tr pages affected):
  - AutomataCanvas.astro:838-839, 128, 145, 153, 183-191, 1576; Rule110AutomataCanvas.astro:231-237, 331, 347, 48, 75-88, 96, 120-121, 130-132 (clicking AUDIO even replaces the one localized string with English); SmoothLifeCanvas.astro:120-129; PhysarumCanvas.astro:111-122; ReactionDiffusionCanvas.astro:81-88; LangtonsAntCanvas.astro:232-236; AbelianSandpileCanvas.astro:66-68; GranularShredderCanvas.astro:9-30; ChiptuneSynth.astro:906-930; BytebeatSynth.astro:701-721; AudioVisualizer3DCanvas.astro:254; Theremin/Euclidean partial; ParticleCanvas.astro:854-858, 1348-1375; SoftbodyJellyCanvas.astro:61-76, 108-120, 335; FluidDynamicsCanvas.astro:326, 333; DoublePendulumCanvas.astro:981, 1184, 1193; BoidsCanvas.astro:1619; StrangeAttractors/Poincare/Bifurcation/LSystem/Barnsley/Chladni/QuantumWalk (see fractal-chaos report i18n entries).
  - Only DoublePendulumCanvas.astro:931 and AutomataCanvas.astro:1489 localize dynamic JS strings correctly (`isTr` ternaries) — the pattern exists and is not applied.

### 5. Test coverage map (vector 5)
All `tests/verify-*.mjs` sandbox checks are **static-text audits** (`fs.readFileSync` + `assert(content.includes(...))`) — none execute sandbox code, which is precisely why Pattern A, the never-started AudioVisualizer loop, and the plus-toggle double-flip all pass the suite (both gate tests exit 0).

| Sandbox | Dedicated test | Sweep-only coverage |
|---|---|---|
| AbelianSandpileCanvas | — | automata-remediation |
| AsciiCamRaycaster | verify-ascii-cam | chaos-esoteric-remediation |
| AudioVisualizer3DCanvas | — | audio-remediation |
| AutomataCanvas | verify-cellular-automata | automata-remediation, chiptune (ref) |
| BarnsleyFernCanvas | — | chaos-esoteric-remediation |
| BefungeVmCanvas | — | chaos-esoteric-remediation |
| BifurcationChaosCanvas | — | chaos-esoteric-remediation |
| BoidsCanvas | verify-boids | physics-remediation, chiptune (ref) |
| BytebeatSynth | verify-bytebeat | audio-remediation |
| ChiptuneSynth | verify-chiptune | audio-remediation |
| ChladniPlatesCanvas | — | chaos-esoteric-remediation |
| DelaunayVoronoiCanvas | — | chaos-esoteric-remediation |
| DoublePendulumCanvas | verify-double-pendulum | physics-remediation |
| EuclideanRhythmWheel | verify-euclidean-audio | audio-remediation |
| FluidDynamicsCanvas | — | physics-remediation |
| GranularShredderCanvas | — | audio-remediation |
| LangtonsAntCanvas | — | automata-remediation |
| LSystemFloraCanvas | — | chaos-esoteric-remediation |
| ModemTelecomCanvas | — | audio-remediation |
| ParticleCanvas | verify-particle-physics | physics-remediation, chiptune (ref) |
| PhysarumCanvas | verify-automata-continuous | automata-remediation |
| PoincareHyperbolicCanvas | — | chaos-esoteric-remediation |
| QuantumWalkCanvas | — | chaos-esoteric-remediation |
| ReactionDiffusionCanvas | — | chaos-esoteric-remediation |
| RelativisticNBodyCanvas | — | physics-remediation |
| Rule110AutomataCanvas | — | automata-remediation |
| SdfRaymarcherCanvas | — | chaos-esoteric-remediation |
| SmoothLifeCanvas | verify-automata-continuous | automata-remediation |
| SoftbodyJellyCanvas | — | physics-remediation |
| StrangeAttractorsCanvas | — | chaos-esoteric-remediation |
| ThereminCanvas | verify-theremin-audio | audio-remediation |
| VictoryProoferCanvas | verify-victory-proofer | chaos-esoteric-remediation |

20/32 have sweep-text coverage only; 0/32 have runtime/behavioral coverage. Shells (ActionBar/Drawer/Filter/Pagination) are covered only by the two static gate tests.

### 6. HUD standardization drift vs tests/verify-sandbox-hud-standardization.mjs (vector 6)
The test passes (exit 0) while the standard it claims to enforce does not exist:
- It asserts textual presence of `.sandbox-hud`, `btn-toggle-hud`, `-hud-body`, and `e.key === 'Tab'` per component — all satisfied by the 31 inline copies — but nothing checks the shared engine's behaviors: `aria-expanded` management and the `isContentEditable` guard (sandboxHud.ts:36-39, 72-87) are absent from every inline copy and from the assertions.
- The test's `slugMap` is built from tr pages only and its loop asserts nothing about the map having 32 entries — an unwired component would be silently skipped while the log prints "[N/32]".
- By requiring the inline pattern, the test cements the ≈1,700-LOC duplication (§3) and freezes out `initSandboxHud`.

---

## Group-audit rollup (top per-sandbox findings; full lists in companion reports)

- [SEVERITY: critical] Bytebeat formula evaluator is fully bypassable — arbitrary JS executes on every keystroke — BytebeatSynth.astro:422-431. `FORMULA_BLOCKED` + identifier allowlist are plain-text gates that don't parse string literals/escapes; an octal-escaped payload `Math.random['\143\157...']('...')()` (i.e. `Math.random.constructor('return 42')()`) passes `isFormulaAllowed`, compiles via `new Function`, and runs at `compiled(0,32,32)` (line 459) on each `input` event. Today the formula source is the local input (self-XSS), but the block is presented as a security boundary (comment 418-420) and is defeated; any future share-link is stored XSS.
- [SEVERITY: critical] AudioVisualizer3DCanvas render loop is never started — AudioVisualizer3DCanvas.astro:362-438. `render()` only re-arms itself (365, 437); no kickoff call exists anywhere, so the 3D waterfall never renders — even the Pattern A teardown is a no-op because `rafId` is never armed. Counterexample: load `/sandboxes/audio-visualizer-3d`, press PLAY SYNTH — audio plays, canvas stays on the SSR frame forever.
- [SEVERITY: high] GranularShredder: clicking a sound bank before START CLOUD permanently silences the engine — GranularShredderCanvas.astro:281-288. `generateBuffer()` creates the AudioContext first, after which the toggle's `if (!audioCtx)` branch never creates `masterGain`; `triggerGrain` early-returns at 230 forever.
- [SEVERITY: high] Chiptune sequencer catch-up burst: unbounded `while (nextStepTime < currentTime + HORIZON)` with no backlog clamp — ChiptuneSynth.astro:888-895. A 60s backgrounded tab resumes by synchronously scheduling ~500 past steps (thousands of AudioNodes + 500 setTimeouts doing querySelectorAll). EuclideanRhythmWheel.astro:521-526 shows the correct clamp.
- [SEVERITY: high] ParticleCanvas tokamak Lorentz integrator is unconditionally energy-growing — ParticleCanvas.astro:641-648. Explicit-Euler `v×B` update has per-frame |v| multiplier ≈1.05-1.06 while wall reflection (654-657) never dissipates: particles strobe at walls within seconds, overflow to Infinity→NaN within minutes and silently vanish.
- [SEVERITY: high] DoublePendulum drag hit-testing uses raw devicePixelRatio while resize/render clamp `min(dpr,2)` — DoublePendulumCanvas.astro:712-726, 741-763. On any DPR>2 device the bobs are ungrabbable.
- [SEVERITY: high] Touch input double-fires (compat mouse events not suppressed): AutomataCanvas.astro:1444-1472 (tap paints then erases — net zero; cyclic regime advances 2 states), Rule110AutomataCanvas.astro:359-364 (seed-bit flip is net zero), LangtonsAntCanvas.astro:278-283 (tap spawns 2 ants), SmoothLifeCanvas.astro:335-343 (drag-paint dead on touch; `isMouseDown` latches true). Also BoidsCanvas missing `touchcancel` (stale cursor force) and RelativisticNBody spawning on `pointercancel`.
- [SEVERITY: medium] SdfRaymarcher has no `webglcontextlost`/`webglcontextrestored` handling and no `isContextLost()` guard — SdfRaymarcherCanvas.astro:441-450 (also shader-compile failure path throws after `__sandboxBooted=true`, 156+). GPU reset ⇒ permanently frozen canvas with the rAF loop still burning CPU.
- [SEVERITY: medium] Chladni "NODAL LINES" button is a no-op (`showNodalField` toggled but never read) — ChladniPlatesCanvas.astro:276-278; 10k shadow-blurred fillRects/frame at 345-353.
- [SEVERITY: medium] Hot-loop allocation regressions vs the repo's TypedArray invariant: AutomataCanvas.astro:568-584 & 936-943 (per-cell array literals + color strings), Rule110AutomataCanvas.astro:400-409 (~108k fillRect/fillStyle calls/frame on dense rules), BifurcationChaosCanvas diagram repaint (~500k fillRects per slider tick), BarnsleyFernCanvas full ImageData realloc per slider `input`, ParticleCanvas.astro:1225-1232 (full particle-array rebuild per input event, no debounce — Boids debounces at BoidsCanvas.astro:1487-1488).
- [SEVERITY: medium] FluidDynamics velocity cap is ~N× too high to deliver its claimed CFL bound — FluidDynamicsCanvas.astro:336-342; RelativisticNBodyCanvas.astro:2, 405-456 advertises GR physics it does not simulate.
- [SEVERITY: low] Misc: signed-modulo brush mis-maps far-negative pointers (SmoothLife 324-330, ReactionDiffusion 261-262); `field.set()` bulk copies where the repo standard is ping-pong swap (SmoothLife 384-385, Physarum 294-295); Chiptune `querySelector` interpolation throws on the `"` key (10xx); Bytebeat RESET ineffective while playing and hex/exponent literals falsely rejected (609+, 426-429); Euclidean dead per-frame Float32Array writes; Poincare/LSystem slider clamp & stale-sentence fallbacks; LSystem renders Hilbert `A/B` as draw-forward (grammar wrong); NBody trail-slider decreases ignored; DoublePendulum ENERGY DRIFT readout reports user input as drift.

## Files assessed clean (after counterexample search)
No sandbox file is fully clean (every one of the 32 has ≥1 finding in the group reports), but the following came up clean per targeted counterexample probes:
- **Security sinks of AsciiCam/Befunge/VictoryProofer/Sdf/Delaunay/Boids** — zero `innerHTML` sinks with dynamic data; Befunge cells dispatch via switch with a 20-cycles/frame budget (no eval; tight loops cannot freeze the tab); AsciiCam stops camera tracks on teardown (452-464) and aborts in-flight `getUserMedia` via `activeSessionId`.
- **Math cores**: DoublePendulum equations of motion (verified against the coupled EL equations), NBody softening + NaN guards + MAX_SPEED clamp, SoftbodyJelly spring correction (<0.5 convergence bound, NaN self-heal), FluidDynamics backtrace clamping, QuantumWalk unitary coins + zero-alloc ping-pong, Boids spatial hash + fixed-step accumulator + MAX_BOIDS cap, Barnsley IFS probability sets (sum to 1.0), Poincaré Möbius/scalar geometry at shipped bounds, VictoryProofer confetti (fixed Float32Array, no per-frame alloc).
- **Boundaries**: 0×0 handled everywhere audited (`Math.max(1,…)`/clientWidth guards); DPR consistently capped (1.5 in Sdf, 2 elsewhere) except the DoublePendulum hit-test mismatch above.
- **Shell i18n page pairs** — tr/en parity exact (33/33), zero orphans.
- **VictoryProofer token scheme** — client-side HMAC keepsake is *disclosed* as such (UI copy + ADR-005); not a defect beyond nothing may gate on `_sys_vt_7a`.

---
*Verification evidence for Pattern A: `/tmp/sandbox-review/harness/run.mjs` (Node + type-stripping, stub DOM, real `astro:page-load` ordering) — output: `arm, cancel`, `RESULT: CONFIRMED`. Gate tests `verify-sandbox-lifecycle-teardown.mjs` and `verify-sandbox-hud-standardization.mjs` both exit 0 against the defective tree (static-text assertions only).*
