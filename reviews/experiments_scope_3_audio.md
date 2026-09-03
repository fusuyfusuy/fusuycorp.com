# Deep Architectural, DSP & Performance Audit: WebAudio Sandboxes Subsystem

**Scope**:
- `src/components/sandboxes/ChiptuneSynth.astro`
- `src/components/sandboxes/BytebeatSynth.astro`
- `src/components/sandboxes/ThereminCanvas.astro`
- `src/components/sandboxes/GranularShredderCanvas.astro`
- `src/components/sandboxes/AudioVisualizer3DCanvas.astro`
- `src/components/sandboxes/EuclideanRhythmWheel.astro`

**Auditor**: Scope 3 Auditor (WebAudio DSP, Digital Signal Processing & Audio-Visual Systems)  
**Date**: September 2026  
**Health Score**: **8.1 / 10.0 (Moderate)**  

---

## Executive Summary

The WebAudio sandboxes subsystem on `yusufakcakaya.com` represents an impressive synthesis of computational musicology, algorithmic rhythm generation, retro hardware emulation, and real-time audio visualization. Across the 6 audited components, the architecture demonstrates genuine mastery of acoustic principles: authentic 2-operator FM phase modulation (Sega YM2612), hardware-accurate 15-bit Galois Linear Feedback Shift Register (LFSR) noise generation, Bjorklund algorithmic Euclidean polyrhythms, rising-edge zero-crossing oscilloscope trigger synchronization, and client-side 16-bit PCM RIFF WAV exportation.

Crucially, in stark contrast to the general canvas sandboxes audited in Scope 2, **all 6 audio sandboxes correctly register their `astro:before-swap` teardown listeners inside their respective `init()` functions**, ensuring that `AudioContext.close()` and `cancelAnimationFrame` re-bind successfully across client-side page transitions.

However, this deep technical audit has identified several critical architectural and DSP defects that degrade audio fidelity and runtime stability:
1. **Clock Coupling Flaw (The "Tale of Two Clocks" Anti-Pattern)**: Both `EuclideanRhythmWheel.astro` and `GranularShredderCanvas.astro` drive their audio generation and step triggering directly inside `requestAnimationFrame()` loops. This quantizes rhythmic triggers to the display frame interval (jittering up to $\pm 8.3\text{ms}$ at 60Hz), causes dropped beats during dropped visual frames, and completely halts audio playback whenever the browser tab is backgrounded.
2. **Main-Thread DSP Contention**: `BytebeatSynth.astro` relies on the deprecated `createScriptProcessor(2048, 0, 2)` executing raw formula evaluation on the main UI thread, risking audio dropouts and buffer underflows during concurrent 2D fractal raster rendering.
3. **Parameter Zipper Noise & Audible Audio Pops**: Seven distinct volume, feedback, and filter controls across the components manipulate `AudioParam` instances via instantaneous `setValueAtTime()` without smoothing, creating audible clicks and zipper distortion during continuous slider dragging.
4. **Hot-Loop Heap Allocation**: `AudioVisualizer3DCanvas.astro` allocates a new `Float32Array(64)` every frame at 60 FPS inside its animation loop, causing continuous garbage collection thrashing.
5. **Initial Visit Double-Invocation**: Every audited sandbox calls its `init()` function at module top-level while also registering an `astro:page-load` listener, causing duplicate DOM event listeners to bind on initial page entry.

---

## Calibrated Scoring Breakdown

| Dimension | Weight | Score | Status | Key Justification |
| :--- | :---: | :---: | :---: | :--- |
| **1. WebAudio DSP Graphs & Signal Chains** | 25% | **8.3 / 10** | Moderate | Excellent multi-chip emulation (NES, Game Boy, SID, FM, Amiga), Galois LFSR noise, WaveShaper bitcrusher, and DynamicsCompressor ear protection. Deductions for deprecated `ScriptProcessorNode` in Bytebeat and missing `ConvolverNode` reverb. |
| **2. Audio-Visual Sync & Clock Architecture** | 25% | **7.6 / 10** | Moderate | Superb oscilloscope trigger stabilization in Bytebeat and 3D waterfall cascade in Visualizer3D. Severe architectural deduction for driving Euclidean polyrhythms and granular cloud synthesis inside `requestAnimationFrame`. |
| **3. Memory & Teardown Lifecycle** | 25% | **8.6 / 10** | Minor | All 6 components correctly place `astro:before-swap` inside `init()` and invoke `audioCtx.close().catch(() => {})`. Deductions for initial load double-init and missing touch event handlers on Theremin and 3D Visualizer. |
| **4. Performance, Audio Glitching & Anti-Aliasing** | 25% | **7.9 / 10** | Moderate | Clean exponential decay envelopes across synth voices. Deductions for zipper noise from `setValueAtTime` on sliders, 60fps heap allocations in 3D Visualizer, and 3 sandboxes lacking High-DPI canvas scaling. |
| **Composite Calibrated Score** | **100%** | **8.1 / 10** | **Moderate** | Musically and mathematically rich, but requires clock decoupling, parameter de-zippering, and AudioWorklet modernizations. |

---

## Detailed Findings by Review Dimension

### 1. WebAudio DSP Graphs & Signal Chains

#### 1.1 Authentic Sound Chip Architecture & Galois LFSR Emulation
- **Severity**: **Exemplary (Compliant)**
- **Target File**: `src/components/sandboxes/ChiptuneSynth.astro` (Lines 534–665, 739–767)
- **Mechanism**:
  - `ChiptuneSynth` provides 5 distinct vintage sound chip profiles:
    - **NES 2A03 APU**: Square waves with simulated duty cycle harmonics, 32-step stepped triangle bass, and a 15-bit Galois LFSR pseudo-random noise buffer.
    - **Game Boy DMG**: Square voice with hardware pitch sweep emulation (`exponentialRampToValueAtTime(freq * 0.98, ...)`), highpass filtered noise.
    - **C64 SID 6581**: Sawtooth / pulse hybrid and resonant multi-mode filtering.
    - **Sega YM2612 FM**: True 2-operator FM phase modulation where modulator oscillator connects directly to carrier frequency:
      ```ts
      // ChiptuneSynth.astro:626
      mod.connect(osc.frequency);
      ```
    - **Amiga Paula 8364**: Periodic stepped sawtooth synthesis.
  - The noise generator synthesizes an authentic 15-bit Galois LFSR shift register in `createLFSRBuffer` (Lines 569–580):
    ```ts
    let reg = 0x0001;
    for (let i = 0; i < length; i++) {
      const bit = ((reg >> 0) ^ (reg >> 1)) & 1;
      reg = (reg >> 1) | (bit << 14);
      data[i] = (reg & 1) ? 0.35 : -0.35;
    }
    ```
    This replicates vintage hardware noise without runtime computation.

#### 1.2 Deprecated ScriptProcessorNode in Main Thread
- **Severity**: **Moderate (Technical Debt / Thread Safety)**
- **Target File**: `src/components/sandboxes/BytebeatSynth.astro` (Line 593)
- **Mechanism**:
  - `BytebeatSynth` instantiates `audioCtx.createScriptProcessor(2048, 0, 2)`:
    ```ts
    // BytebeatSynth.astro:592-593
    const bufferSize = 2048;
    scriptNode = audioCtx.createScriptProcessor(bufferSize, 0, 2);
    ```
  - The W3C WebAudio specification formally deprecated `ScriptProcessorNode` in favor of `AudioWorkletNode`.
  - `ScriptProcessorNode` executes its `onaudioprocess` callback synchronously on the **browser's main UI thread**. When `BytebeatSynth` executes concurrently with heavy canvas rendering (such as the 128x128 2D spatial fractal rasterizer in lines 903–950), main-thread garbage collection or layout recalculations can easily exceed the 46.4ms buffer deadline (2048 samples at 44.1kHz), causing audible audio stutter, buffer underruns, and crackling.
- **Remediation**:
  Encapsulate the bytebeat formula evaluation in an inline `AudioWorkletProcessor` instantiated via a Blob URL (`URL.createObjectURL(new Blob([workletCode], { type: 'application/javascript' }))`), maintaining fallback to `ScriptProcessorNode` only if `audioCtx.audioWorklet` is unavailable.

#### 1.3 Ear Protection Limiters & Dynamics Compression
- **Severity**: **Exemplary (Audio Safety Invariant)**
- **Target File**: `src/components/sandboxes/ThereminCanvas.astro` (Lines 212–220)
- **Mechanism**:
  Because optical theremins allow free continuous modulation of frequency, filter resonance, and tape delay feedback, acoustic feedback loops can easily escalate into high-amplitude ear-damaging distortion. `ThereminCanvas.astro` inserts a dedicated `DynamicsCompressorNode` at the output stage:
  ```ts
  const compressor = audioCtx.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-12, audioCtx.currentTime);
  compressor.knee.setValueAtTime(30, audioCtx.currentTime);
  compressor.ratio.setValueAtTime(12, audioCtx.currentTime);
  compressor.attack.setValueAtTime(0.003, audioCtx.currentTime);
  compressor.release.setValueAtTime(0.25, audioCtx.currentTime);
  compressor.connect(audioCtx.destination);
  ```
  This guarantees safe headphone listening levels regardless of user pointer gestures or extreme delay settings.

---

### 2. Audio-Visual Sync & Clock Architecture

#### 2.1 Coupling Audio Clocks to requestAnimationFrame (The "Two Clocks" Anti-Pattern)
- **Severity**: **Critical (Acoustic Timing Invariant)**
- **Target Files**:
  - `src/components/sandboxes/EuclideanRhythmWheel.astro` (Lines 431–457)
  - `src/components/sandboxes/GranularShredderCanvas.astro` (Lines 300–305)
- **Mechanism**:
  In `EuclideanRhythmWheel.astro`, audio step evaluation is coupled directly inside the canvas animation loop:
  ```ts
  // EuclideanRhythmWheel.astro:448-457
  function draw(now: number) {
    ...
    const normalizedAngle = (currentAngle + Math.PI / 2 + Math.PI * 2) % (Math.PI * 2);
    const currentStep = Math.floor((normalizedAngle / (Math.PI * 2)) * track.steps);

    if (isPlaying && currentStep !== track.lastStep) {
      track.lastStep = currentStep;
      if (track.pattern[currentStep]) {
        playSound(track.name, audioCtx?.currentTime || 0);
      }
    }
  ```
  And similarly in `GranularShredderCanvas.astro`:
  ```ts
  // GranularShredderCanvas.astro:301-305
  const intervalMs = 1000 / grainRate;
  if (isPlaying && now - lastGrainTime >= intervalMs) {
    triggerGrain();
    lastGrainTime = now;
  }
  ```
- **Consequences**:
  1. **Acoustic Jitter**: Video refresh rates are subject to thermal throttling, display syncing, and DOM event stalls. On a 60Hz screen, frame times jitter between 14ms and 22ms. Quantizing musical beats or micro-acoustic grains to display refresh callbacks produces sloppy, unstable tempo perception.
  2. **Step Dropping Under Load**: If the browser drops a single frame (e.g., 33ms or 50ms pause during garbage collection or background tab switching), `currentStep` advances by more than 1 step. Because the code only evaluates `currentStep` and updates `track.lastStep = currentStep`, any intermediate hit on a skipped step is permanently lost!
  3. **Background Tab Silence / Freezing**: Modern browsers throttle `requestAnimationFrame` to 0–1 fps or suspend it completely when the tab is inactive. Consequently, the rhythm wheel and granular cloud stop making sound whenever the user switches browser tabs.
  4. **Grain Density Hard Ceiling**: In `GranularShredderCanvas`, because at most one grain is spawned per rAF invocation, the grain rate slider (which allows up to 80 grains/sec) is hard-capped at 60 grains/sec on standard 60Hz displays.
- **Remediation**:
  Implement the standard WebAudio clock lookahead scheduler (Chris Wilson's *"A Tale of Two Clocks"* design pattern). Use a small `setInterval` (e.g., 25ms) that queries `audioCtx.currentTime` and schedules notes/grains occurring within a lookahead window (`audioCtx.currentTime + 0.1s`) using precise hardware audio timestamps. `requestAnimationFrame` should only observe playback state for visual rendering.

#### 2.2 Oscilloscope Phase Stabilization via Zero-Crossing Triggering
- **Severity**: **Exemplary (Signal Processing Invariant)**
- **Target File**: `src/components/sandboxes/BytebeatSynth.astro` (Lines 1060–1085)
- **Mechanism**:
  Standard oscilloscope visualizations that naively map FFT or time-domain byte arrays directly to canvas coordinates suffer from severe visual jitter as the waveform drifts horizontally across frames. `BytebeatSynth.astro` implements a hardware-style rising-edge zero-crossing trigger search:
  ```ts
  let triggerOffset = 0;
  for (let i = 0; i < timeDataL.length - visibleSamples; i++) {
    if (timeDataL[i] < 128 && timeDataL[i + 1] >= 128) {
      triggerOffset = i;
      break;
    }
  }
  ```
  This locks the visual waveform phase to the rising edge of each cycle, creating a rock-solid, authentic analog CRT oscilloscope representation.

---

### 3. Memory & Teardown Lifecycle

#### 3.1 Teardown Listener Re-registration Compliance
- **Severity**: **Exemplary (Architecture Invariant)**
- **Target Files**: All 6 audio sandboxes
  - `ChiptuneSynth.astro` (Line 1309)
  - `BytebeatSynth.astro` (Line 1183)
  - `ThereminCanvas.astro` (Line 378)
  - `GranularShredderCanvas.astro` (Line 368)
  - `AudioVisualizer3DCanvas.astro` (Line 415)
  - `EuclideanRhythmWheel.astro` (Line 524)
- **Finding**:
  Unlike the 13 general sandboxes flagged in Scope 2 (which placed `document.addEventListener('astro:before-swap', cleanup, { once: true })` at module scope), **every single audio sandbox registers its `astro:before-swap` listener inside its `init()` function**.
  When the user navigates away and returns via Astro's ViewTransitions router, `init()` executes again on `astro:page-load`, properly re-arming the teardown closure.
  Furthermore, every sandbox strictly calls `audioCtx.close().catch(() => {})` and cancels its respective `requestAnimationFrame` IDs and interval timers.

#### 3.2 Initial Load Double-Invocation Bug
- **Severity**: **Moderate (Lifecycle Hygiene)**
- **Target Files**:
  - `ChiptuneSynth.astro` (Lines 1313–1314)
  - `BytebeatSynth.astro` (Lines 1186–1187)
  - `ThereminCanvas.astro` (Lines 381–382)
  - `GranularShredderCanvas.astro` (Lines 371–372)
  - `AudioVisualizer3DCanvas.astro` (Lines 418–419)
  - `EuclideanRhythmWheel.astro` (Lines 527–528)
- **Mechanism**:
  At the bottom of each script block, the following pattern is universally deployed:
  ```ts
  initXYZ();
  document.addEventListener('astro:page-load', initXYZ);
  ```
  In Astro ClientRouter / ViewTransitions:
  1. On the very first page load of the site, the browser executes the `<script>` tag immediately, running `initXYZ()` (First Execution).
  2. Astro then completes DOM hydration and fires the `astro:page-load` document event, which immediately invokes `initXYZ()` a **second time** on the exact same DOM instance.
- **Consequences**:
  - Event listeners on DOM controls (`scaleBtns`, `waveBtns`, `trackBtns`, sliders) are bound twice.
  - In `ChiptuneSynth.astro`, two identical `keydown` listeners are registered on `window`.
  - In `ThereminCanvas.astro`, `resize` listeners are attached twice.
  - Two `astro:before-swap` teardown listeners are queued.
- **Remediation**:
  Either remove the direct `initXYZ()` invocation at script root (relying solely on `astro:page-load`), or guard `initXYZ()` using an idempotent DOM attribute marker (`if (container.dataset.initialized) return; container.dataset.initialized = 'true';`). Note that `BytebeatSynth.astro` mitigates this partially by explicitly calling its teardown `cleanupBytebeat()` at line 307 at the start of `initBytebeat()`.

#### 3.3 Missing Touch Event Bindings
- **Severity**: **Minor (Mobile Usability)**
- **Target Files**:
  - `src/components/sandboxes/ThereminCanvas.astro` (Lines 301–306)
  - `src/components/sandboxes/AudioVisualizer3DCanvas.astro` (Lines 282–300)
- **Finding**:
  - `ThereminCanvas.astro` displays a HUD badge with the text `"TOUCH TO PLAY"` (Line 44), but canvas event listeners only bind to `mousemove` and `mouseleave`:
    ```ts
    canvas.addEventListener('mousemove', (e) => handlePointer(e.clientX, e.clientY));
    canvas.addEventListener('mouseleave', () => { ... });
    ```
    On iOS Safari and Android Chrome, touch interactions do not synthesize `mousemove` reliably and instead trigger vertical page scrolling.
  - Similarly, `AudioVisualizer3DCanvas.astro` only binds `mousedown`, `mousemove`, and `mouseup` for 3D camera rotation, rendering the 3D waterfall orbit impossible to manipulate on touch screens.
- **Remediation**:
  Migrate from mouse events to W3C Pointer Events (`pointerdown`, `pointermove`, `pointerup`, `pointercancel`) with CSS `touch-action: none;` on the canvas element, exactly as successfully implemented in `BytebeatSynth.astro` (Lines 791–809).

---

### 4. Performance, Audio Glitching & Anti-Aliasing

#### 4.1 Parameter Zipper Noise from `setValueAtTime` on Continuous Controls
- **Severity**: **Moderate (Audio Glitch Invariant)**
- **Target Files**:
  - `src/components/sandboxes/ThereminCanvas.astro` (Line 182)
  - `src/components/sandboxes/BytebeatSynth.astro` (Line 571)
  - `src/components/sandboxes/ChiptuneSynth.astro` (Lines 1000, 1089, 1107, 1117)
  - `src/components/sandboxes/EuclideanRhythmWheel.astro` (Line 324)
- **Mechanism**:
  When a user rapidly drags a slider (e.g. Master Volume, Tape Delay Feedback, Filter Cutoff, Filter Q), high-frequency DOM input events fire. The code responds with instantaneous parameter updates:
  ```ts
  // ChiptuneSynth.astro:1089
  masterGain.gain.setValueAtTime(masterVol, audioCtx.currentTime);

  // ChiptuneSynth.astro:1107
  masterFilter.frequency.setValueAtTime(filterCutoff, audioCtx.currentTime);

  // ThereminCanvas.astro:182
  delayFeedback.gain.setValueAtTime(feedbackAmount, audioCtx.currentTime);

  // EuclideanRhythmWheel.astro:324
  masterGain.gain.setValueAtTime(v, audioCtx.currentTime);
  ```
  Because `setValueAtTime` instantly truncates the current waveform amplitude to the new target value without a transition curve, the audio buffer receives discontinuous vertical steps. This generates audible high-frequency harmonic distortion, known in digital audio engineering as **"zipper noise"** or transient popping.
- **Remediation**:
  Replace `setValueAtTime` with exponential target smoothing:
  ```ts
  param.setTargetAtTime(targetValue, audioCtx.currentTime, 0.015);
  ```
  A time constant of $15\text{ms}$ is imperceptible to human ear as latency, but completely eliminates zipper noise.

#### 4.2 Waveform Switching Phase Discontinuities
- **Severity**: **Minor (DSP Pop)**
- **Target File**: `src/components/sandboxes/ThereminCanvas.astro` (Line 174)
- **Mechanism**:
  ```ts
  currentWave = (btn.getAttribute('data-wave') || 'sine') as OscillatorType;
  if (osc) osc.type = currentWave;
  ```
  Switching `osc.type` mid-oscillation causes an instantaneous jump between distinct mathematical functions (e.g., sine at $+0.8$ abruptly switching to sawtooth at $-0.6$). This causes a loud acoustic pop.
- **Remediation**:
  Cross-fade between oscillator types using a quick $10\text{ms}$ gain dip or wait for zero-crossing.

#### 4.3 Heap Allocation in 60 FPS Animation Loop
- **Severity**: **Moderate (Garbage Collection Invariant)**
- **Target File**: `src/components/sandboxes/AudioVisualizer3DCanvas.astro` (Lines 324–329)
- **Mechanism**:
  Inside the 60fps `render()` loop of `AudioVisualizer3DCanvas`:
  ```ts
  // AudioVisualizer3DCanvas.astro:324-329
  // Push new frequency slice to top of waterfall history
  const newSlice = new Float32Array(FFT_BINS);
  for (let i = 0; i < FFT_BINS; i++) {
    newSlice[i] = (freqData[i] / 255) * ampMultiplier;
  }
  historyBuffer.pop();
  historyBuffer.unshift(newSlice);
  ```
  At 60 FPS, this code instantiates 60 brand-new `Float32Array(64)` objects per second ($3,600$ heap allocations per minute) and invokes `unshift()` on a JavaScript Array (an $O(N)$ memory shift of all 36 elements). This directly violates the *"Zero-Jank Physics & Memory Invariant"* of the repository, inducing GC pressure and periodic frame drops.
- **Remediation**:
  Preallocate a contiguous flat typed buffer `new Float32Array(HISTORY_ROWS * FFT_BINS)` or a fixed array of preallocated slices indexed via a ring-buffer head pointer (`head = (head + 1) % HISTORY_ROWS`). This achieves zero allocations in the animation loop.

#### 4.4 High-DPI (Retina) Canvas Resolution Disparity
- **Severity**: **Minor (Visual Fidelity)**
- **Target Files**:
  - `src/components/sandboxes/ThereminCanvas.astro` (Lines 312–313)
  - `src/components/sandboxes/GranularShredderCanvas.astro` (Lines 285–286)
  - `src/components/sandboxes/AudioVisualizer3DCanvas.astro` (Lines 306–307)
- **Finding**:
  While `BytebeatSynth.astro`, `EuclideanRhythmWheel.astro`, and `ChiptuneSynth.astro` correctly account for `window.devicePixelRatio`, the other three sandboxes set:
  ```ts
  canvas.width = rect.width;
  canvas.height = rect.height;
  ```
  On modern MacBook Retina displays ($2\times$) or high-end smartphones ($3\times$), these canvases render at 1x low resolution and are scaled up by CSS, resulting in noticeably blurry waveforms, fuzzy gridlines, and soft particle edges.

---

## Component-by-Component Deep Audit Matrix

| Component | Lines | DSP Topology & Nodes | Clock / Sync Driver | Lifecycle & Teardown | Anti-Zipper / Smoothing | High-DPI Retina | Health Score |
| :--- | :---: | :--- | :--- | :--- | :--- | :---: | :---: |
| **`ChiptuneSynth.astro`** | 1,325 | 5 Chips (NES, GB, SID, FM, Amiga), 15-bit Galois LFSR, WaveShaper, BiquadFilter, Master Gain, Analyser | `setInterval` (16th note) + WebAudio 60Hz Arp + rAF Scope | Teardown inside `init()`, cancels intervals & rAF, closes AudioCtx | ⚠️ Sliders use `setValueAtTime`; notes use exponential decay | ✅ Handled | **8.6 / 10** |
| **`BytebeatSynth.astro`** | 1,189 | ⚠️ Deprecated `ScriptProcessorNode` (2048), Splitter, Dual Analysers, Master Gain | Main-thread `onaudioprocess` + Zero-crossing CRT scope | Exemplary `cleanupBytebeat()` with `cleanupFns[]`, cleans on re-init | ⚠️ Volume slider uses `setValueAtTime`; safe math evaluator | ✅ Handled | **8.4 / 10** |
| **`ThereminCanvas.astro`** | 384 | Oscillator, Lowpass Filter, DelayNode, Delay Feedback Gain, DynamicsCompressor | Pointer Tracking + rAF Ripple Particles | Teardown inside `init()`, closes AudioCtx, removes resize | ✅ Audio parameters use `setTargetAtTime`; ⚠️ Delay slider uses `setValueAtTime` | ❌ Blurry (1x) | **8.2 / 10** |
| **`GranularShredderCanvas.astro`** | 374 | AudioBufferSource, GainNode, StereoPanner, Master Gain, Synthetic Soundbanks | ❌ Coupled to `requestAnimationFrame` (caps grain rate, halts on blur) | Teardown inside `init()`, cancels rAF, closes AudioCtx | ✅ Clean ADSR linear/exponential envelopes | ❌ Blurry (1x) | **7.7 / 10** |
| **`AudioVisualizer3DCanvas.astro`** | 421 | Multi-wave Oscillator, Lowpass Filter, Note Gain, 256-FFT Analyser, Master Gain | `setInterval` (160ms) + 60fps 3D Waterfall / Lissajous rAF | Teardown inside `init()`, cancels timer & rAF, closes AudioCtx | ✅ Envelopes use linear/exponential ramps | ❌ Blurry (1x) + ⚠️ 60fps heap churn | **7.8 / 10** |
| **`EuclideanRhythmWheel.astro`** | 530 | 4 Drum voices (Kick, Snare, HiHat, Resonant Bass Filter), Master Gain | ❌ Coupled to `requestAnimationFrame` (drops beats, halts on blur) | Teardown inside `init()`, cancels rAF, closes AudioCtx | ✅ Exponential voice decays; ⚠️ Master volume uses `setValueAtTime` | ✅ Handled | **7.9 / 10** |

---

## Prioritized Remediation Roadmap

### Priority 0: Critical Acoustic Architecture & Invariants (Must Fix First)

1. **Decouple Audio Clocks from requestAnimationFrame** (`EuclideanRhythmWheel.astro` & `GranularShredderCanvas.astro`)
   - Replace rAF step-detection with a WebAudio lookahead scheduler (`setInterval` every 25ms querying `audioCtx.currentTime` and scheduling events up to $100\text{ms}$ in the future).
   - Guarantees zero dropped beats, eliminates display jitter, enables uninterrupted background tab playback, and unlocks true 80+ grains/sec granular clouds.
2. **De-Zipper All Continuous Slider Audio Parameters** (`ThereminCanvas.astro`, `BytebeatSynth.astro`, `ChiptuneSynth.astro`, `EuclideanRhythmWheel.astro`)
   - Replace all instances of `AudioParam.setValueAtTime(val, audioCtx.currentTime)` with `AudioParam.setTargetAtTime(val, audioCtx.currentTime, 0.015)`.

### Priority 1: Performance & Lifecycle Hygiene

3. **Eliminate 60 FPS Heap Allocations in 3D Visualizer** (`AudioVisualizer3DCanvas.astro`)
   - Replace dynamic `new Float32Array(FFT_BINS)` and `historyBuffer.unshift()` with a preallocated ring buffer indexed by a circular pointer (`head = (head + 1) % HISTORY_ROWS`).
4. **Idempotent Guard for Initial Page Load Double-Init** (All 6 sandboxes)
   - Add a guard clause checking `container.dataset.initialized` or trigger initialization strictly on `astro:page-load` to prevent duplicate DOM event listeners and duplicate teardown registrations on initial load.
5. **Modernize Bytebeat DSP with AudioWorklet** (`BytebeatSynth.astro`)
   - Migrate formula compilation and sample synthesis into an `AudioWorkletNode` instantiated via Blob URL, freeing the main UI thread from DSP calculation.

### Priority 2: Mobile & Visual Polish

6. **Add Pointer Events & CSS `touch-action: none`** (`ThereminCanvas.astro` & `AudioVisualizer3DCanvas.astro`)
   - Replace mouse-only listeners with `pointerdown` / `pointermove` to fulfill the "TOUCH TO PLAY" guarantee on mobile devices.
7. **Implement High-DPI (devicePixelRatio) Scaling** (`ThereminCanvas.astro`, `GranularShredderCanvas.astro`, `AudioVisualizer3DCanvas.astro`)
   - Scale canvas backing store by `window.devicePixelRatio || 1` to ensure crisp vector and FFT rendering on Retina displays.
