# Audio Scope C Audit — DSP Misc: GranularShredder + ModemTelecom + AudioVisualizer3D

**Date:** 2026-09-10 · **Auditor:** Scope C (DSP misc) · **Workspace:** `/home/devhax/projects/fusuyfusuy/yusufakcakaya.com`
**Targets:**
- `src/components/sandboxes/GranularShredderCanvas.astro` (447 lines)
- `src/components/sandboxes/ModemTelecomCanvas.astro` (415 lines)
- `src/components/sandboxes/AudioVisualizer3DCanvas.astro` (478 lines)

**Test gap (explicit):** `tests/` contains audio verifiers for siblings
(`verify-theremin-audio.mjs`, `verify-chiptune.mjs`, `verify-bytebeat.mjs`,
`verify-euclidean-audio.mjs`) but **zero coverage** for these three targets.
`grep` for `GranularShredder|ModemTelecom|AudioVisualizer3D|granular|modem|vis3d`
across `tests/`, `src/` matched no test file. All findings below are
static-analysis only, corroborated against sibling reference implementations
(AbelianSandpile, Boids, Particle, SmoothLife, FluidDynamics).

**Prior-fix verification matrix (claimed standard = sibling pattern):**

| Fix | Granular | Modem | Vis3D | Reference |
|---|---|---|---|---|
| `__sandboxBooted` guard | ❌ MISSING | ❌ MISSING | ❌ MISSING | AbelianSandpile:140-141, Boids:370-371 |
| DPR + wrapper resize | ❌ MISSING | ❌ MISSING | ❌ MISSING | AbelianSandpile:276-286, Boids:556-566 |
| Timing hygiene | ✅ capped catch-up | �partial setTimeout drift | ⚠ setInterval drift | — |
| Slider finite-guards | ❌ MISSING | N/A (no sliders) | ❌ MISSING | Boids:1476-1482, Particle:1227+ |
| Touch/pointer | ❌ mouse-only | ❌ none | ❌ mouse-only | AbelianSandpile:252-272 |
| `audioCtx.close()` teardown | ✅ present | ✅ present | ✅ present | — |

---

## 1. GranularShredderCanvas.astro — Score: 7.6 (Moderate)

| Dimension | Score | Band |
|---|---|---|
| Correctness | 8.5 | Minor |
| Robustness | 6.5 | Critical |
| Performance | 8.0 | Moderate |
| Security | 9.5 | Exemplary |

### Correctness — what is right
- Hanning/bell envelope is valid: `setValueAtTime(0.001)` → linear attack to
  0.35 at 40% → exponential decay to 0.001 (L241-245). Exponential ramp starts
  from non-zero, no exception. Click-free.
- `startOffset` clamp `max(0, min(duration - grainDuration, …))` (L235) prevents
  `InvalidStateError` on out-of-range offsets. `playbackRate` floored at 0.2 (L239).
- Polyphony math is sane: max 80 grains/s × 0.25 s = ~20 concurrent voices,
  scheduler caps catch-up at 6 grains/frame with clock reset (L327-335) — no
  spiral-of-death after tab jank.
- Buffer synth peaks normalized (0.55 additive bells, 0.7 sub, 0.33 drone, L172-186).

### Findings
- **[G1 — Moderate, Robustness] No `__sandboxBooted` guard; duplicate listeners
  on repeat visit.** `initGranularShredder()` (L128) cancels raf and drops the
  resize listener, but slider/bank/toggle/canvas-mousemove listeners (L191-213,
  L275-300) are re-added on every `astro:page-load` re-init (L445-446) and never
  removed. Second visit → double `triggerGrain` rate, double buffer regeneration.
  Siblings guard with `(container as any).__sandboxBooted` (AbelianSandpile:140).
- **[G2 — Moderate, Robustness] No DPR scaling; wrong resize host.**
  `resize()` (L303-311) sets `canvas.width = rect.width` (CSS px, no DPR, no
  `setTransform`) and measures `container` (includes HUD height) instead of the
  `.sandbox-canvas-wrapper`. Result: blurry on retina + canvas backing store
  taller than the visible wrapper. Reference: Boids:556-566.
- **[G3 — Moderate, Robustness] Slider inputs lack finite-guards.** L191-204 use
  bare `parseInt`/`parseFloat` with no `Number.isFinite` check or clamp.
  Reference: Particle:1227-1254. Practical risk is low (native range inputs), but
  it breaks the repo-wide invariant the prior fix established.
- **[G4 — Moderate, Robustness] Mouse-only scrub; no touch.** Only `mousemove`
  (L297-300); `touchAction`/`pointermove` absent, so mobile users cannot move the
  scanhead. Reference: AbelianSandpile:252-272 (`pointerdown/move`, pointer capture).
- **[G5 — Minor, Robustness] Grain voice nodes never explicitly stopped.**
  `src/gain/panner` (L227-257) rely on `src.start(now, offset, dur)` auto-ending;
  on STOP/teardown, in-flight grains ring out and nodes await GC. Acceptable
  (short durations), but `stop()` + `disconnect()` on teardown would be cleaner.
- **[G6 — Minor, Correctness] `render()` early-returns without scheduling raf**
  when `w/h` are 0 (L319). One zero-size frame permanently kills the loop until
  re-init. Should schedule raf before returning.

### Remediation
1. Add `__sandboxBooted` guard + track and remove all listeners in `cleanup`.
2. Copy the Boids/Abelian resize block: wrapper rect × `min(devicePixelRatio, 2)`
   + `ctx.setTransform(dpr,0,0,dpr,0,0)`; render in CSS px.
3. Wrap slider parses with `Number.isFinite` + clamp to `[min,max]`.
4. Replace `mousemove` with `pointermove` + `touch-action: none`.
5. Schedule `rafId = requestAnimationFrame(render)` before the `!w||!h` return.

---

## 2. ModemTelecomCanvas.astro — Score: 7.0 (Moderate)

| Dimension | Score | Band |
|---|---|---|
| Correctness | 7.0 | Moderate |
| Robustness | 6.5 | Critical |
| Performance | 8.5 | Minor |
| Security | 7.0 | Moderate |

### Correctness — what is right
- Mark/space mapping matches Bell 202: mark(1)=1200 Hz, space(0)=2200 Hz (L276).
- Dial-tone 350+440 Hz and V.8 answer tone 2100 Hz (L228, L241) are the correct
  frequencies; DTMF pairs are well-formed; handshake phase order
  (dial → DTMF → CED → scrambler training → carrier lock) is plausible.

### Findings
- **[M1 — Moderate, Security] Self-XSS via `innerHTML` with user input.**
  `logFeed()` does `demodFeed.innerHTML += '<div>' + msg + '</div>'` (L159-164),
  and TX handlers interpolate raw `fskInput.value` (L268, L283). Typing
  `<img src=x onerror=alert(1)>` executes. Fix: `textContent` + `createElement`,
  or escape before interpolation.
- **[M2 — Moderate, Correctness] "Authentic Bell 202" claim is false by ~36×.**
  Bit cell is 0.025 s tone + 0.03 s step (L277-278) → ~33 bps. Bell 202 is
  1200 bps. No start/stop bits either (async framing requires 1 start + 1-2 stop
  bits around the 8 data bits, LSB-first — code sends bare 8 bits LSB-first,
  L274). Either relabel as slowed demo or shorten the cell toward 1/1200 s.
- **[M3 — Moderate, Correctness] FSK has no constellation, yet renders one.**
  `points` for `fsk` mode is 2 → a 2×2 = 4-dot grid (L330) presented as a QAM
  constellation. FSK should show two frequency rails or a tone timeline, not
  four IQ dots.
- **[M4 — Moderate, Robustness] No boot guard; dial/transmit re-entry races.**
  Same missing `__sandboxBooted` as G1 (init L135). Additionally, re-clicking
  DIAL mid-sequence schedules overlapping tone trains and competing `setTimeout`
  connect callbacks (L218-256) with no guard on `isConnected`; TX while dialing
  overlaps audio with no master-gain ducking.
- **[M5 — Moderate, Robustness] Fixed-pixel scope geometry clips on mobile.**
  Circles at r=180/120/60 and axes ±220 px (L314-321), grid spacing 35 px with an
  8×8 (280 px) 64-QAM cloud (L330-337) assume a wide canvas; on a 360 px phone
  the axes and outer ring are clipped. Scale geometry to `min(w,h)`.
- **[M6 — Minor, Correctness] Dead labels.** `baudRate/carrierFreq/transmit/
  handshake/stop/tip` label keys (L9-30) describe baud/carrier sliders that do
  not exist in the HUD — the HUD has preset buttons + free-text TX only. Remove
  or implement.
- **[M7 — Minor, Robustness] Connect `setTimeout` uses audio-clock delta**
  `(t - audioCtx.currentTime) * 1000` (L255, L284). Under throttling the wall
  delay drifts from the audio timeline; harmless here but fragile. Prefer
  scheduling state change off `audioCtx` time or a resolved promise chain.

### Remediation
1. Fix M1 first (security): `textContent`-based feed lines.
2. Decide fidelity: relabel FSK demo ("slowed 33 bps demo") or implement true
   1200 Hz/2200 Hz at 1200 baud with start/stop bits.
3. Render FSK mode as two tone rails; keep constellation for QAM only; scale all
   scope geometry to `min(w,h)`.
4. Add boot guard + dial/re-entry guard (`if (dialing) return`), clearable timeout
   handles in cleanup.

---

## 3. AudioVisualizer3DCanvas.astro — Score: 7.8 (Moderate)

| Dimension | Score | Band |
|---|---|---|
| Correctness | 8.0 | Moderate |
| Robustness | 7.0 | Moderate |
| Performance | 8.5 | Minor |
| Security | 9.5 | Exemplary |

### Correctness — what is right
- FFT plumbing is correct: `fftSize = 256` → `frequencyBinCount = 128`;
  `freqData`/`timeData` sized 128 (L292-293) ✓. `smoothingTimeConstant = 0.8`
  default matches slider default (L230 vs L111) ✓.
- Waterfall ring buffer is genuinely zero-GC: `pop()`/`unshift()` reuse of pooled
  `Float32Array(64)` rows (L342-346). Lissajous quadrature offset (+32 samples,
  L396) is a legitimate phase-delay embedding.
- Note envelope (attack 0.03 → exp decay, L195-197) is click-free; sequencer
  clears prior interval on restart/track-switch (L208, L257) ✓.

### Findings
- **[V1 — Moderate, Robustness] No boot guard.** Same pattern as G1/M4 (init L136;
  mouse/resize/slider/track listeners L252-329 re-added per page-load, only
  mousemove/mouseup/resize/keydown tracked for removal).
- **[V2 — Moderate, Robustness] No DPR; wrong resize host.** `resize()` (L321-329)
  uses container rect, no DPR/`setTransform` — identical defect to G2.
- **[V3 — Moderate, Robustness] Slider finite-guards missing + pre-play value
  loss.** `parseFloat` without `isFinite`/clamp (L273-282); worse, smoothing set
  before PLAY hits `analyser === null` and is silently dropped (L275), then ctx
  creation resets to hardcoded 0.8 (L230) — a pre-set user value is lost. Fix:
  keep a `pendingSmoothing` variable applied at ctx creation.
- **[V4 — Moderate, Robustness] Mouse-only orbit.** `mousedown` + window
  `mousemove`/`mouseup` (L300-318), no `pointerdown/move/up`, no `touch-action`.
  Mobile drag scrolls the page instead of orbiting. `mousedown` on canvas is also
  never removed in cleanup (only the window-level move/up are tracked).
- **[V5 — Minor, Correctness] "3D projection" is 2.5D painter's.** `rotY` is a
  flat pixel offset (`rotY * 100`, L373), `rotX` scales row height (L361) — no
  rotation matrix or perspective divide. Fine for canvas-2D aesthetics, but the
  HUD claim "rotate 3D perspective" overpromises; either implement a real yaw
  rotation of (x, zDepth) or relabel "pseudo-3D".
- **[V6 — Minor, Correctness/Perf] FFT bin window is undocumented + Lissajous
  can clip.** Only the lowest 64 of 128 bins feed the waterfall (L343-345;
  0–~12 kHz at 48 kHz, bass-tilted view) — aesthetic choice, but note it in code.
  Lissajous `radius * ampMultiplier` up to 3× (L398-399) draws off-canvas; clamp
  or normalize. Per-frame `hsla()` template strings ×36 rows (L366-367) are the
  only per-frame allocation of note — precompute per-row styles.
- **[V7 — Minor, Robustness] Non-null assertions on mode buttons** (`lissajousBtn!`,
  `waterfallBtn!`, L264/270) throw if IDs drift; use optional chaining.

### Remediation
1. Boot guard + remove canvas `mousedown` listener in cleanup.
2. Wrapper-rect DPR resize (shared helper with G2).
3. `pendingSmoothing`/`pendingGain` locals with finite+range guards, applied at
   ctx creation and on input.
4. Pointer Events (`pointerdown/move/up` + `setPointerCapture` +
   `touch-action: none`).
5. Clamp Lissajous radius; precompute row styles; document the 64-bin window.

---

## 4. Cross-cutting recommendations (priority order)

1. **Shared sandbox boot/resize helper.** All three files duplicate the same
   init/resize/HUD/cleanup scaffold with the same three defects (no boot guard,
   no DPR, mouse-only). Extract `initSandboxHost(containerId, canvasId,
   { onFrame, onCleanup })` handling `__sandboxBooted`, wrapper-rect DPR resize,
   and listener tracking. Fixes G1/G2/G4, M4/M5-partial, V1/V2/V4 in one edit.
2. **Fix Modem self-XSS (M1)** — only security finding above trivial severity.
3. **Settle Modem fidelity claims (M2/M3/M6)** — relabel or implement; current
   copy promises standards the DSP does not meet.
4. **Slider-guard lint rule.** Add a static check (extend
   `tests/cruel-sandbox-ast-auditor.mjs` or the teardown verifier) asserting
   `Number.isFinite` near `parseFloat/parseInt` in sandboxes, plus DPR +
   `__sandboxBooted` presence — the three prior-fix regressions would then be
   caught mechanically.
5. **Add the missing tests.** At minimum, extend `verify-sandbox-lifecycle-
   teardown.mjs` assertions (already generic) with per-target DSP invariants:
   grain offset clamp, FSK cell timing, FFT buffer sizing — none exist today.

## Health Score: 7.5 / 10 (Moderate)

Mean of 7.6 / 7.0 / 7.8. DSP cores are fundamentally sound (envelopes, polyphony
cap, FFT plumbing, handshake phase order all correct) and `audioCtx.close()`
teardown is present everywhere; the deductions are almost entirely the same
three un-applied hardening fixes (boot guard, DPR resize, pointer/touch) plus
the Modem's XSS + fidelity-copy issues. No Exemplary, no Critical-file, but
Robustness averages 6.7 — one notch above Critical — so the shared-helper
follow-up should be scheduled, not backlogged.
