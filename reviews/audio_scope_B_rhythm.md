# Scope B Audit — Rhythm & Voice (EuclideanRhythmWheel + ThereminCanvas)

Date: 2026-09-10 · Auditor: Audio Scope B · Workspace: `yusufakcakaya.com`
Targets: `src/components/sandboxes/EuclideanRhythmWheel.astro` (705 lines),
`src/components/sandboxes/ThereminCanvas.astro` (622 lines).
Verification suites `tests/verify-euclidean-audio.mjs` and `tests/verify-theremin-audio.mjs` both PASS (re-run this session, exit 0).

## Health Score: 8.1 / 10 — Moderate

| Dimension | Score | Band |
|---|---|---|
| 1 · Correctness | 8.0 | Moderate |
| 2 · Robustness | 7.0 | Moderate |
| 3 · Performance | 7.5 | Moderate |
| 4 · Security | 10.0 | Exemplary |

Score math: (8.0 + 7.0 + 7.5 + 10.0) / 4 = 8.125 → 8.1. No Critical (<7) dimension, but Robustness sits exactly on the Critical boundary.

## Dimension 1 — Correctness (8.0)

Bjorklund `E(k,n)` (`EuclideanRhythmWheel.astro:198-228`) verified numerically in Node against the extracted function:
- Edge cases correct: `E(0,8)` = all-false, `E(8,8)` = all-true, `k>n` → all-true (reachable: hits slider max 16, steps min 2, and the hits handler at `:269` does not clamp), `k<=0` → all-false.
- Hit counts and lengths exact for all probed pairs (`E(5,12)` → 5 hits / len 12, `E(5,11)`, `E(9,13)`, `E(2,7)` all exact).
- Gaps differ by ≤1 everywhere probed (e.g. `E(7,16)` gaps 3,2,2,2,3,2,2) — maximally even. Rotation differs from the canonical Toussaint string (`E(3,8)` yields `10010100`, a left-rotation-by-3 of canonical `10010010`), but every output starts with a hit on the downbeat, so this is musically equivalent for a rhythm wheel — not a defect.
- 808 synthesis params are authentic: kick sine 160→36 Hz exp / 0.28 s decay (`:389-400`); snare triangle 185→75 Hz + bandpass noise 1600 Hz Q1.5 (`:401-431`); hat highpass 7500 Hz / 0.05 s (`:432-459`); bass saw through lowpass 2200→320 Hz Q5 (`:460-480`). Exponential ramps correctly avoid a 0 target (0.001).
- Theremin pitch map (`ThereminCanvas.astro:462`): `65 * (1200/65)^normX`, exponential 65 Hz (C2) → 1200 Hz (~D6), ≈4.2 octaves. Correct perceptual (log) mapping. Portamento is dual-stage and sound: pointer smoothing `tau = glideMs/1000` (`:453`) plus audio-param `setTargetAtTime` with `tau = glide*0.5 ≥ 8 ms` (`:475`). Scale quantizer (`:196-209`) and note-name display (`:344-350`) correct.
- Gaps: no vibrato LFO anywhere (dimension expectation unmet — expressive feature gap, not a bug); `labels.swing` is defined (`EuclideanRhythmWheel.astro:13,24`) but never rendered or implemented — dead label.

## Dimension 2 — Robustness (7.0)

1. No lookahead scheduler — sequencing is quantized to rAF (`EuclideanRhythmWheel.astro:585-590`). Step triggering lives in the 60 Hz draw loop off `performance.now()`, while audio is stamped at `audioCtx.currentTime`; there is no 25 ms / 0.1 s lookahead timer or `nextNoteTime`. Consequences: ±1-frame (±16 ms) jitter, A/V clock drift, and dropped steps when background-tab throttling skips frames (only `currentStep` fires; intermediate steps are lost, not caught up). The `+0.008` future-clamp (`:387`) prevents clipping but is not a scheduler. (Moderate)
2. No boot guard + guaranteed double-init. Both files call `init*()` directly AND on `astro:page-load` (`EuclideanRhythmWheel.astro:703-704`, `ThereminCanvas.astro:620-621`), and the site uses `ClientRouter` (`src/layouts/BaseLayout.astro:139`), under which `astro:page-load` fires on initial load too. Re-init cancels rAF and the resize listener but never the `window keydown`, canvas `click`, slider, or preset listeners — so first load already double-registers them. Visible effect: Tab HUD-toggle fires twice (net no-op) and canvas-tap preview double-triggers. (Moderate)
3. rAF loop dies permanently on zero-size canvas. `if (!w || !h) return;` precedes the next-frame scheduling in both loops (`EuclideanRhythmWheel.astro:555`, `ThereminCanvas.astro:440`). Any `display:none` interval (filtering, hidden tab) kills the sandbox until navigation. One-line fix: schedule the next frame before the early return. (Minor-Moderate)
4. Slider finite-guards absent (prior fix NOT present). `parseInt/parseFloat` flow unvalidated into `bpm`, `hits`, `steps`, `glideMs`, `feedbackAmount` (`EuclideanRhythmWheel.astro:269,275,341,346`; `ThereminCanvas.astro:229,234`). Proven worst case: `bpm = NaN` → `cycleDuration = NaN` → `currentStep = NaN`, and `NaN !== lastStep` is always true → `playSound` machine-guns every frame. Unreachable via stock range UI (values always numeric), so defense-in-depth only. (Minor)
5. Resize measures the wrong element and Theremin ignores DPR. Both `resize()` functions measure `#*-container` (canvas wrapper + HUD) while the canvas CSS box is the wrapper only, so the backing store aspect never matches the displayed box — Euclidean circles render vertically compressed (DPR scaling itself is present, `:539-547`). Theremin additionally never multiplies by DPR (`ThereminCanvas.astro:420-426`) → blurry on retina. Neither observes HUD-collapse layout changes (stale store until window resize). (Moderate visual / Minor blur)
6. Lifecycle positives confirmed: `ensureAudioContext` recreates after close (`:353-374`), `suspended` resume on gesture in both files, `audioCtx.close()` in both cleanups (`:689-690`, `ThereminCanvas.astro:608-610`), Theremin handles the full pointer set including `pointercancel` (`:413-417`) with pointer capture. Euclidean is `click`-only (no pointer/touch handlers) but carries `touch-none`; multi-touch and tap-drag do nothing there. (Partial on the touch/pointer prior fix)
7. Invalid markup: `#euclidean-play-btn` is never closed before `#btn-toggle-hud` opens inside it, and lacks `type="button"` (`EuclideanRhythmWheel.astro:51-68`). The HTML parser recovers (implicit close), so this is validity, not breakage. Duplicate comment line `:42` is cosmetic. (Minor)

## Dimension 3 — Performance (7.5)

1. Per-hit nodes are never disconnected (`EuclideanRhythmWheel.astro:389-480`): kick 2, snare 5, hat 4, bass 3 nodes per hit stay connected to the destination-rooted `masterGain` after `stop()`. At fast settings (≈20+ hits/s) this accumulates on the order of ~100 nodes/s for long sessions. Fix: `osc.onended` → disconnect the voice subgraph (or a short-timeout sweep). (Moderate)
2. Theremin toggle-chain leak (`ThereminCanvas.astro:241-292`): `startSynth()` stops/disconnects only the old `osc`; the prior `gain`, `filter`, `delayNode`, `delayFeedback`, and `compressor` remain connected to `audioCtx.destination` (rooted → never GC'd). Every audio toggle leaks ~5 nodes permanently. Fix: track and disconnect the whole chain (or build it once and reuse). (Moderate)
3. Per-frame allocation is otherwise disciplined: cached `canvasRect` with scroll listener (the verify suite asserts no `getBoundingClientRect` in `draw`), dt clamped to [1, 50] ms, ripple spawns distance-gated (`:486`). Remaining nits: per-frame `forEach` closures in the Euclidean draw loop and an `hsl()` string per ripple — negligible. No vibrato/60 fps-interpolation defect: smoothing math is frame-rate-independent via `1 - exp(-dt/tau)`. (Exemplary-adjacent)

## Dimension 4 — Security (10.0)

No sinks in either file: no `innerHTML`, `eval`, `Function(`, URL parsing, `postMessage`, or storage access (confirmed by search). All DOM writes are `textContent`/`className`; all audio params are numeric. Nothing to remediate.

## Prior-fix verification ledger

| Claimed fix | Verdict |
|---|---|
| Boot guard | MISSING — double-init proven (§2.2) |
| DPR + wrapper resize | PARTIAL — Euclidean has DPR but wrong measured element; Theremin has no DPR at all (§2.5) |
| Scheduler timing | PARTIAL — `+0.008` clamp present, true lookahead scheduler absent (§2.1) |
| Slider finite-guards | MISSING — NaN path proven (§2.4) |
| Touch / pointer | PARTIAL — Theremin complete incl. `pointercancel`; Euclidean click-only (§2.6) |
| `audioCtx.close()` teardown | PRESENT in both cleanups (§2.6) |

## Remediations (ordered by value)

1. Bass plays one static note — pass the step, not the track index (`EuclideanRhythmWheel.astro:466,588`): `playSound(track.name, t, currentStep)` and rename the parameter to `stepIdx`. One-line musical-correctness fix; currently `trackIndex` is always 3 for BASS so `bassNotes[3]` (98 Hz) fires every hit.
2. Add a real lookahead scheduler (25 ms interval, 0.12 s horizon, `nextNoteTime` per track) and drive the playhead from `audioCtx.currentTime`; keep rAF for visuals only. Eliminates jitter, drift, and throttle-dropped steps.
3. Add a module boot guard (`if (window.__euclideanBooted) return;` + symmetric flag cleared in the `before-swap` cleanup, same for theremin) and remove the duplicated direct `init*()` call or the `page-load` re-registration so listeners register exactly once.
4. Disconnect finished voices: `osc.onended = () => { osc.disconnect(); gain.disconnect(); … }` per voice; in `startSynth`, tear down the full prior chain (gain/filter/delay/feedback/compressor), not just `osc`.
5. Measure the canvas wrapper (not the container) in `resize()`, multiply by DPR in Theremin, and re-run `resize()` after HUD toggle (or use `ResizeObserver`).
6. Harden the small items: `rafId = requestAnimationFrame(draw)` before the zero-size early return; `Number.isFinite` guards on all five slider parses (with sane fallbacks); close the unclosed `#euclidean-play-btn` tag and add `type="button"`; remove the dead `labels.swing` or implement swing.
