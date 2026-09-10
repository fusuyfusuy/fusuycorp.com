# Audio Scope A Audit: BytebeatSynth + ChiptuneSynth

Date: 2026-09-10. Workspace: `/home/devhax/projects/fusuyfusuy/yusufakcakaya.com`.
Targets: `src/components/sandboxes/BytebeatSynth.astro` (1191 lines),
`src/components/sandboxes/ChiptuneSynth.astro` (1326 lines).
Method: direct read of both files in full, targeted grep for boot-guard / scheduler /
slider-guard / DPR patterns, plus execution of `tests/verify-bytebeat.mjs` and
`tests/verify-chiptune.mjs` (both EXIT 0, observed this session).

Rubric: Critical <7, Moderate 7-8.4, Minor 8.5-9.4, Exemplary 9.5-10.

## Health Score: 7.4 / 10 (Moderate)

| Dimension | BytebeatSynth | ChiptuneSynth |
|---|---|---|
| 1. Correctness | 8.0 (Moderate) | 7.5 (Moderate) |
| 2. Robustness | 6.5 (Critical) | 7.5 (Moderate) |
| 3. Performance | 8.0 (Moderate) | 8.5 (Minor) |
| 4. Security | 5.5 (Critical) | 9.5 (Exemplary) |

Bytebeat's score is driven by its user-expression compiler (findings F1, F3);
Chiptune's by one dead user-facing control (F2) and a drift-prone scheduler (F4).
Both suites passing confirms the DSP math, note tables, and WAV/preset contracts
below are correct as specified — the deductions are for execution boundary,
lifecycle, and control-effectiveness gaps the suites do not cover.

## Verified correct (no action)

- Bytebeat resampling: `playbackRatio = (sampleRate / audioCtx.sampleRate) * speedMultiplier`
  with fractional `localT` stepping (`BytebeatSynth.astro:615-621`) is the right way to
  decouple formula tick rate from device rate. uint8 mapping `((raw & 255)/128)-1`
  and floatbeat clamp to [-1,1] (`:629-649`) are correct; per-sample try/catch with
  finite-guard at compile output (`:427`) is present.
- Bytebeat WAV exporter builds a valid 16-bit PCM RIFF header (44-byte, format 1,
  blockAlign/byteRate consistent, `:739-770`); suite re-verified sizes.
- Zero-crossing trigger (`:1091-1097`), Lissajous delay-coordinate orbit
  (`:1008-1030`, mono delayOffset 48), 128x128 raster reuse of a single ImageData
  (`:831-836`) are all sound; analyser buffer sizes match fftSize in both files
  (512->256/512 bytebeat; 128->64/128 chiptune).
- Chiptune DSP: 15-bit Galois LFSR (`x^15+x^14+1`, `:569-580`), FM ratios,
  arp semitone ratios (4/3/7 st, `:640-642`), piano equal-temperament freqs
  (261.63-523.25, `:430-449`), bitcrusher curve, C2/C3 bass alternation — all pass.
- Lifecycle positives: both create AudioContext on user gesture with
  suspended-resume (`Bytebeat:587-593`, `Chiptune:534-567`); both register
  `astro:before-swap` teardown with `audioCtx.close()` (`Bytebeat:293-306,1186`,
  `Chiptune:1292-1311`); chiptune DPR resize at `:864-874` is the correct
  getBoundingClientRect + resetTransform/scale pattern; bytebeat pointer events
  (`:794-812`) and chiptune Tab/Space shortcuts with input-focus guards are good.

## Findings (ranked)

### F1 [Critical — Security] Bytebeat compiles raw user input with `new Function`
`BytebeatSynth.astro:416-444`. `createSafeEvaluator` interpolates the formula
string directly into `(${expr})` inside a `new Function(body)` factory. The name
"safe" is inaccurate: the inner closure's scope chain reaches the global object,
so an expression can reference `window`, `document`, `fetch`, `localStorage`,
`eval`, `Function`, or `constructor` (e.g. `(fetch(document.cookie),0)`), and an
IIFE with `while(1){}` freezes the main thread — on every keystroke, since
recompile runs on the `input` event (`:475`) and the one-shot test invocation
(`:435`) executes the loop synchronously. The existing try/catch + `isFinite`
guards catch throwing/NaN formulas only, not exfiltration or hangs. This is
self-XSS class (requires pasting/typing a hostile formula), but the fix is cheap.
Remediation: validate identifiers against an allowlist (`t,x,y` + declared
`sin,cos,tan,exp,pow,abs,floor,min,max,PI,sqrt,random`) and reject everything else
with a token regex before compiling; additionally blacklist `window, document,
fetch, eval, Function, constructor, prototype, __proto__, import, globalThis`.
Long-term: move evaluation to a sandboxed iframe or AudioWorklet.

### F2 [Moderate — Correctness] Chiptune duty-cycle control is decorative
`ChiptuneSynth.astro:494,1062` vs `:594-665`. `pulseDuty` is declared and assigned
by the duty buttons, but `playPulseVoice` never reads it — lead always renders a
fixed-50% `square` osc. The DSP suite even asserts duty math on a local replica
that the shipped path does not call. Remediation: implement duty with a
`PeriodicWave` or a waveshaper/threshold on a sawtooth, or remove the buttons.
One-line check for regression: `grep -n pulseDuty` must show a read site in a
voice function.

### F3 [Moderate — Robustness] No boot guard; re-init duplicates listeners and forks state
Both files: no `__sandboxBooted`-style guard (grep confirms zero hits), and
`initBytebeat` (`BytebeatSynth.astro:308-309`, called directly at `:1189` AND on
every `astro:page-load` at `:1190`) plus `initChiptuneSynthesizer`
(`ChiptuneSynth.astro:1315-1316`) re-run fully. Untracked listeners accumulate:
bytebeat canvas `pointerdown` (`:794`), formula/preset/rate/speed/volume handlers;
chiptune `resize` (`:876`) and piano/cell handlers. Worse, live state
(`isPlaying`, `virtualT`, `grid`, `bpm`) lives in the init closure while
`audioCtx`/`rafId` are module-level, so a double init yields two engines
fighting over one context (bytebeat: two `onaudioprocess` closures; chiptune:
grid reset to cyber + double keydown). Remediation: module-level `booted` flag
set on first init and cleared in teardown, or move all listener registration
behind `cleanupFns`/named-handler removal.

### F4 [Moderate — Robustness] Chiptune scheduler is bare `setInterval`, drifts, and tempo edits restart the pattern
`ChiptuneSynth.astro:827-832,1076-1083`. `sequencerTick` fires on
`setInterval(stepMs)` — no lookahead, no drift correction, throttled to ~1Hz in
background tabs (tempo collapses). Changing BPM calls stop+start, which resets
`currentStep = 0` (`:848`): the pattern restarts from step 1 instead of holding
position. Remediation: lookahead scheduler (25ms timer scheduling notes
0.1-0.2s ahead on `audioCtx.currentTime`); on BPM change recompute interval
without resetting `currentStep`.

### F5 [Moderate — Robustness] Slider/parse inputs lack finite-guards (except bytebeat speed)
Bytebeat: `speedMultiplier` has `|| 1.0` (`:565`); `sampleRate` (`:551,561`) and
volume (`:571,607`) do not — a NaN rate poisons `playbackRatio` into silence.
Chiptune (`:1076-1121`): `bpm`, `masterVol`, `bitDepth`, `filterCutoff`,
`filterQ` are raw `parseInt/parseFloat` results. NaN bpm yields
`setInterval(NaN)` (~0ms) voice-spam; NaN bit depth yields a NaN waveshaper
curve. Remediation: `Number.isFinite` clamp on every slider handler to its
declared min/max (the HTML min/max attributes are bypassable via devtools).

## Lesser notes (Minor)

- Bytebeat `startAudio` (`:586`) has no `if (isPlaying) return` re-entry guard;
  today all three call sites check `!isPlaying`, but any future caller leaks an
  extra connected ScriptProcessor (audible doubling + CPU). Add the guard.
- Bytebeat `resize()` (`:815-823`): DPR multiply without `ctx.setTransform`,
  listener on window resize only (no ResizeObserver), so mobile HUD collapse
  (in-flow layout) stretches the canvas; DPR scaling of line widths is
  inconsistent (crosshair `lineWidth = 2` at `:1163` unscaled). Mirror chiptune's
  `:864-874` pattern.
- Chiptune `metric-counter` "60 FPS" (`:131`) is static HTML, never updated —
  relabel as a status chip or wire an FPS counter.
- Chiptune piano uses `mousedown` only (`:1286`); add `pointerdown`/`touchstart`
  for mobile parity with bytebeat's pointer handling.
- Bytebeat `stopAudio` (`:679-693`) disconnects the ScriptProcessor but leaves a
  running AudioContext; consider `suspend()` on stop for battery.
- Perf (non-blocking): bytebeat raster runs ~16k try/catch-wrapped evaluations
  per frame (try/catch per pixel inhibits JIT) plus 128 `hsla()` template strings
  per frame in wave mode; hoist palette to a 256-entry LUT and the per-bar style.
  ScriptProcessor (`:596`) is deprecated but functional; AudioWorklet migration is
  optional future work, not a defect.
- `t`/`virtualT` grow unboundedly; float precision degrades past 2^53 ticks
  (days of playback) — document, do not fix.

## Prior-fix verification

| Claimed fix | Bytebeat | Chiptune |
|---|---|---|
| Boot guard | MISSING (F3) | MISSING (F3) |
| DPR + wrapper resize | PARTIAL (no transform, no RO) | PRESENT `:864-874` |
| Fixed-step / lookahead timing | n/a (sample-callback engine, correct) | MISSING — bare setInterval (F4) |
| Slider finite-guards | PARTIAL (speed only) | MISSING (F5) |
| Touch/pointer | PRESENT `:794-812` | PARTIAL (cells click OK; piano mouse-only) |
| audioCtx.close() teardown | PRESENT `:293-306` | PRESENT `:1304-1309` |
