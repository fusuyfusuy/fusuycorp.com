# Sensory & Cognitive Accessibility Audit: Computational Sandboxes Lab
**Target Artifacts**: `src/data/sandboxCategories.ts`, `src/components/sandboxes/SandboxFilter.astro`, `src/pages/sandboxes/index.astro`, `src/pages/en/sandboxes/index.astro`, and interaction layers across all 32 sandboxes in `src/components/sandboxes/`.
**Investigator**: Argon (Frontier Architect & Adversarial Prosecutor)
**Status**: COMPLETE ADVERSARIAL INSPECTION — ALL CITATIONS ROOT-CAUSE PROVEN AGAINST COLD SOURCE CODE

---

## Executive Summary & Severity Ranking

The computational lab presents high visual and acoustic ambition across 32 canvas sandboxes, but suffers from systemic sensory hazards, broken touch event models, and a taxonomical category error.

| Severity | Count | Summary of Root-Cause Vulnerabilities |
|---|---|---|
| **CRITICAL** | **3** | **1. Unmutable Audio Squeal & Noise Injection**: 11 of 19 audio-synthesizing sandboxes provide ZERO mute button and ZERO volume slider, blasting piercing frequencies (e.g. 2100Hz CED tones and white noise in `ModemTelecomCanvas:254-260`, screaming dual-sawtooth drones in `StrangeAttractorsCanvas:366-375`, unmuted entropy sawtooth in `Rule110AutomataCanvas:222-225`).<br>**2. Mobile Touch-Then-Mouse Double-Fire / Inversion Loop**: Dual-binding of `touchstart` (`{ passive: true }`) and synthetic `mousedown`/`click` breaks touch interaction: in `Rule110AutomataCanvas:359-364`, touching a seed cell flips and instantly un-flips it; in `LangtonsAntCanvas:278-283`, every touch tap spawns two ants; in `ParticleCanvas:1134-1193`, touching leaves particle force stuck indefinitely; in `BoidsCanvas:1408-1425`, audio pings double-fire with phase distortion.<br>**3. SdfRaymarcher Pointer-Capture Black Hole**: `SdfRaymarcherCanvas:399-420` binds `pointerdown` with `setPointerCapture` on canvas, but listens for `mousemove`/`mouseup` on `window`. On mobile/touch devices, touch rotation either fails completely or locks permanently into dragging. |
| **HIGH** | **4** | **1. Complete Absence of Reduced-Motion & Pause Controls**: Exactly 0 of 32 sandboxes query `prefers-reduced-motion` in CSS or JS. 16 of 32 sandboxes provide no pause button, running uncapped 60/120fps loops continuously.<br>**2. Bytebeat DC-Offset DAC Jumps & Aliased Squeal**: `BytebeatSynth:626-697` streams stepped 8-bit evaluations directly to `destination` with NO high-pass DC-blocking filter and NO limiter, emitting speaker-damaging driver pops and harsh aliasing up to 22kHz.<br>**3. Untrapped Pointer Interrupts (`pointercancel`)**: 6 sandboxes (`BefungeVm`, `DelaunayVoronoi`, `EuclideanRhythmWheel`, `GranularShredder`, `QuantumWalk`, `SdfRaymarcher`) omit `pointercancel`, leaving drag or cursor states stuck during browser gestures or incoming OS events.<br>**4. Sub-Fingerprint Touch Targets (WCAG 2.5.5 / 2.5.8)**: 337 buttons fail minimum size requirements across the lab. In `ChiptuneSynth:366`, 32-step sequencer buttons shrink to 9.2px wide on mobile (79% below WCAG AAA 44px, 61% below AA 24px). |
| **MEDIUM** | **3** | **1. Taxonomical Category Error & False Calmness**: The proposed 5 dimensions (`visual-flow`, `cause-effect`, `auditory-rhythm`, `calm-zen`, `pattern-logic`) conflate sensory channel with emotional arousal and cognitive load. Sandboxes like `StrangeAttractors` or `RelativisticNBody` exhibit visual flow while possessing vestibular and acoustic hazard profiles.<br>**2. Unannounced Screen Reader Filtering (ARIA Zero)**: `SandboxFilter.astro:16-36` contains zero ARIA tab/pressed states, and `#sandbox-results-count` lacks `aria-live="polite"`. Blind or screen-reader users receive zero confirmation of active filters or matching card counts.<br>**3. CI Hardcoded Count Drift & Fragile Seams**: `CATEGORY_DEFINITIONS` has hardcoded counts (6, 6, 7, etc.) that desync upon category mutations, while `tests/verify-build.mjs:1187-1202` strictly asserts the exact literal IDs `id="sandbox-category-group"` and `data-toy-category`. |

---

## Dimension 1: Sensory & Cognitive Taxonomy Falsification

### 1.1 The Ontological Conflation (Why the 5 Proposed Dimensions Fail)
The proposed 5 dimensions:
`visual-flow`, `cause-effect`, `auditory-rhythm`, `calm-zen`, `pattern-logic`
commit a fundamental architectural category error by projecting three orthogonal semantic axes onto a single discrete 1D enum:

```
[Axis 1: Perceptual Modality]   -> Visual, Auditory, Somatosensory/Kinetic
[Axis 2: Sensory Arousal Level] -> Soothing / Low-Stimulation vs High-Stimulation / Active
[Axis 3: Cognitive Complexity]  -> Direct Play (0 reading, low WM) vs Systemic Logic (high abstraction)
```

1. **`visual-flow` vs `calm-zen` overlap**:
   - `calm-zen` is an affective arousal state (low heart rate, non-overwhelming).
   - `visual-flow` is a perceptual motion modality.
   - *Counterexample*: `StrangeAttractorsCanvas` and `RelativisticNBodyCanvas` have intense "visual flow" (continuous trajectories). Yet they exhibit rapid high-frequency orbital whipping, erratic velocities, and flickering motion trails that induce vestibular disorientation and motion sickness. If tagged as `visual-flow`, sensory-sensitive users seeking soothing motion are subjected to vestibular overload.
2. **`cause-effect` is non-discriminative (Dustbin Category)**:
   - Every single interactive canvas in the lab responds to user input: poking jelly (`SoftbodyJellyCanvas`), touching fluid (`FluidDynamicsCanvas`), dragging particles (`ParticleCanvas`), toggling cells (`AutomataCanvas`), or moving the theremin (`ThereminCanvas`).
   - If half the lab qualifies as `cause-effect`, the filter lacks discriminative utility.
3. **`auditory-rhythm` excludes non-rhythmic sound synthesis**:
   - `ThereminCanvas` is continuous glissando / drone synthesis, NOT rhythm.
   - `GranularShredderCanvas` is asynchronous micro-sound grain texture, NOT rhythm.
   - `ModemTelecomCanvas` is FSK carrier squeals and white noise, NOT rhythm.
   - `BytebeatSynth` is algorithmic math-noise.
   - Furthermore, 12 sandboxes categorized under physics, chaos, automata, or esoteric (`Automata`, `Boids`, `ChladniPlates`, `StrangeAttractors`, `Rule110`, `QuantumWalk`, `BifurcationChaos`, etc.) synthesize sound! A sound-sensitive user avoiding the "audio" tag will still trigger sound synthesis in these toys.

---

## Dimension 2: Sensory Overload Vectors (Cold Source Audit)

### 2.1 The Unmutable Audio Hall of Shame
Of the 19 sandboxes synthesizing audio via `AudioContext`, **11 sandboxes contain ZERO mute controls and ZERO volume sliders**:

| Sandbox File | Lines | Audio Primitive & Output | Hazard Profile |
|---|---|---|---|
| [`ModemTelecomCanvas.astro`](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ModemTelecomCanvas.astro#L180-L260) | 180-260 | `playTone(2100, 2100, 1.2, t)` & `playNoise(1.5, t)` | Blasts 2100Hz pure CED tone for 1.2s + full-scale white noise burst for 1.5s at hardcoded gain. No volume slider, no mute button, no abort. |
| [`StrangeAttractorsCanvas.astro`](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/StrangeAttractorsCanvas.astro#L366-L375) | 366-375, 580 | Dual `sawtooth` oscillators connected directly to destination. | Continuous dual-sawtooth drone tracking velocity. No mute, no volume. |
| [`Rule110AutomataCanvas.astro`](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/Rule110AutomataCanvas.astro#L222-L266) | 222-225, 266 | `sawtooth` oscillator at 160Hz continuously tracking entropy. | Continuous harsh drone while automata steps. No mute, no volume. |
| [`ChladniPlatesCanvas.astro`](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ChladniPlatesCanvas.astro#L215-L219) | 215-219 | Resonant `sine` oscillator started on boot. | Continuous acoustic hum. No mute, no volume. |
| [`BifurcationChaosCanvas.astro`](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/BifurcationChaosCanvas.astro#L202-L207) | 202-207 | Bank of `sine` oscillators. | Continuous chord drone. No mute, no volume. |
| [`QuantumWalkCanvas.astro`](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/QuantumWalkCanvas.astro#L233-L240) | 233-240 | `sawtooth` oscillator at `800 + Math.random() * 600` Hz. | Ear-piercing 800-1400Hz clicks on state collapse. No mute, no volume. |
| [`BefungeVmCanvas.astro`](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/BefungeVmCanvas.astro#L313-L324) | 313-324 | `square` oscillator at instruction execution speed. | Buzzing square-wave acoustic drill at high clock rates. No mute, no volume. |
| [`PoincareHyperbolicCanvas.astro`](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/PoincareHyperbolicCanvas.astro#L194-L197) | 194-197, 398 | `sine` oscillator tracking hyperbolic cursor distance. | Unmutable continuous tone. No mute, no volume. |
| [`LSystemFloraCanvas.astro`](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/LSystemFloraCanvas.astro#L231-L238) | 231-238 | `sine` oscillator chords on branch generation. | Unmutable chords. No volume control. |
| [`GranularShredderCanvas.astro`](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/GranularShredderCanvas.astro#L283-L286) | 283-286 | Granular audio buffer source cloud. | No master volume slider; no mute toggle (only toggle cloud on/off). |
| [`VictoryProoferCanvas.astro`](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/VictoryProoferCanvas.astro#L229-L241) | 229-241 | `triangle` oscillator chords on inference steps. | Unmutable sound chimes. No volume control. |

---

## Actionable Blueprint & Remediation Plan

1. **Orthogonal Sensory Taxonomy (Option B)**: Keep existing `ToyCategory` for CI test compliance; add orthogonal `SensoryProfile` (`audio`, `motion`, `cognitiveLoad`, `calmSafe`).
2. **Unify on Pointer Events**: Eliminate legacy `touchstart`/`touchmove` + `mousedown` dual listeners; implement symmetrical `setPointerCapture` and `pointercancel` handling.
3. **Audio Safety & Mute Standards**: Provide master volume and mute toggles across all 11 unmuted audio-producing sandboxes; add high-pass filter and compressor to `BytebeatSynth`.
4. **Reduced-Motion & Pause**: Support `prefers-reduced-motion` in `global.css` and ensure all 16 unpausable sandboxes provide a pause toggle.
