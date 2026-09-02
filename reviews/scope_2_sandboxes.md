# Deep Architectural & Performance Audit: Interactive Sandboxes & Computational Graphics Subsystem

**Scope**: `src/components/sandboxes/`, `src/pages/sandboxes/`, `src/data/sandbox*.ts`, `src/utils/sandboxFullscreen.ts`  
**Auditor**: Sandboxes & Visualization Core Auditor  
**Date**: September 2026  
**Health Score**: **8.5 / 10.0 (Minor)**  

---

## Executive Summary

The computational sandboxes subsystem on `yusufakcakaya.com` represents a tour-de-force of zero-dependency computational mathematics, generative art, and real-time WebAudio DSP. Across 32 distinct sandboxes, the architecture demonstrates strict adherence to raw memory efficiency (TypedArrays), robust mathematical foundations (RK4, Navier-Stokes, Gray-Scott, Euler integration, Bjorklund polyrhythms, Lenia continuous solitons), and educational depth (KaTeX formulas, historical origins, and foundational citations).

However, our rigorous audit identified a critical **Astro ViewTransitions lifecycle flaw** affecting **13 sandboxes**: `document.addEventListener('astro:before-swap', ..., { once: true })` registered at module top-level scope causes teardown listeners to permanently detach after the first navigation away, leading to orphaned `requestAnimationFrame` loops, unstopped webcam streams, and leaked DOM listeners on repeat page visits. Additionally, **27 sandboxes** lack High-DPI (`devicePixelRatio`) canvas scaling, causing fuzzy rendering on modern Retina displays, and `BytebeatSynth.astro` utilizes the deprecated main-thread `createScriptProcessor` API.

---

## Calibrated Scoring Breakdown

| Dimension | Weight | Score | Status | Key Justification |
| :--- | :---: | :---: | :---: | :--- |
| **1. Architecture & Invariants** | 30% | **8.0 / 10** | Moderate | Flawless TypedArray utilization & WebAudio graphs, but 13 sandboxes suffer from repeat-visit teardown unbinding (`{ once: true }` outside `init()`), plus missing teardown in `SandboxActionBar` & `SandboxLearningDrawer`. |
| **2. Code Structure & Modularity** | 25% | **8.8 / 10** | Minor | Exceptional centralized metadata catalog (`sandboxCategories`, `sandboxPlusModes`, `sandboxResources`); clean reusable action bars & learning drawers. Mega-sandboxes (1,200–1,600 lines) co-locate UI with simulation logic. |
| **3. LLM Readiness & Operability** | 25% | **9.0 / 10** | Minor | Complete mathematical formalisms, KaTeX formulas, and algorithms cataloged in `src/data/sandboxResources.ts`. Inline code is well-commented. Tuning constants could be more strictly isolated into top-level config dictionaries. |
| **4. Performance & Robustness** | 20% | **8.2 / 10** | Moderate | Zero layout thrashing in animation loops, sub-stepped physics, lazy user-gesture audio unlocking. 27 sandboxes lack Retina DPR scaling, and Bytebeat uses `createScriptProcessor`. |
| **Composite Calibrated Score** | **100%** | **8.5 / 10** | **Minor** | High-quality, robust engineering with targeted lifecycle and DPR polish required. |

---

## Detailed Findings by Review Dimension

### 1. Architecture & Invariants

#### 1.1 Invariant Breach: Repeat-Visit Teardown Unbinding (`{ once: true }` outside `init()`)
- **Severity**: **Critical (Architecture Invariant)**
- **Target Files**:
  - `src/components/sandboxes/AbelianSandpileCanvas.astro` (Line 316)
  - `src/components/sandboxes/AsciiCamRaycaster.astro` (Line 309)
  - `src/components/sandboxes/BarnsleyFernCanvas.astro` (Line 303)
  - `src/components/sandboxes/DelaunayVoronoiCanvas.astro` (Line 389)
  - `src/components/sandboxes/DoublePendulumCanvas.astro` (Line 1209)
  - `src/components/sandboxes/FluidDynamicsCanvas.astro` (Line 447)
  - `src/components/sandboxes/LangtonsAntCanvas.astro` (Line 350)
  - `src/components/sandboxes/PhysarumCanvas.astro` (Line 345)
  - `src/components/sandboxes/ReactionDiffusionCanvas.astro` (Line 341)
  - `src/components/sandboxes/RelativisticNBodyCanvas.astro` (Line 507)
  - `src/components/sandboxes/SdfRaymarcherCanvas.astro` (Line 410)
  - `src/components/sandboxes/SmoothLifeCanvas.astro` (Line 379)
  - `src/components/sandboxes/SoftbodyJellyCanvas.astro` (Line 475)
- **Mechanism**:
  In these 13 components, `document.addEventListener('astro:before-swap', cleanup, { once: true })` is declared at the top-level script scope. In Astro's client-side router (ViewTransitions), component module scripts evaluate **once** on initial site load. 
  1. User visits `/sandboxes/gravity-nbody`: `initNBody()` executes and `astro:before-swap` is registered with `{ once: true }`.
  2. User navigates away: `astro:before-swap` fires, runs `cleanup()`, and removes itself because of `{ once: true }`.
  3. User navigates back to `/sandboxes/gravity-nbody`: `astro:page-load` fires and invokes `initNBody()`, restarting the simulation loop and event listeners.
  4. Top-level script code **does not re-execute**, so no `astro:before-swap` listener is registered for this second visit.
  5. User navigates away again: No teardown runs! Animation loops (`requestAnimationFrame`), window listeners (`resize`, `mousemove`), and camera streams (`AsciiCamRaycaster` `videoStream.getTracks()`) run indefinitely in the background.
- **Reference Standard**:
  In contrast, `AutomataCanvas.astro` (L1627), `BoidsCanvas.astro` (L1619), `ChiptuneSynth.astro` (L1309), and `ParticleCanvas.astro` (L1523) correctly place `document.addEventListener('astro:before-swap', teardown, { once: true })` **inside** their `init()` function, guaranteeing re-registration on every `astro:page-load`.

#### 1.2 Event Listener & Timer Leak in Helper Components
- **Severity**: **Moderate**
- **Target Files**:
  - `src/components/sandboxes/SandboxActionBar.astro` (Lines 118–145)
  - `src/components/sandboxes/SandboxLearningDrawer.astro` (Lines 248–254)
- **Mechanism**:
  - `SandboxActionBar.astro` calls `bindSandboxControls()`, which returns a cleanup closure that detaches `fullscreenchange`, `webkitfullscreenchange`, `keydown`, and cancels `trackSandboxInteractions` interval timers. However, `SandboxActionBar.astro` discards the returned cleanup function and lacks an `astro:before-swap` listener. Every client-side page load attaches duplicate fullscreen and keydown listeners to `document` and `window`.
  - `SandboxLearningDrawer.astro` attaches `window.addEventListener('sandbox:plus-toggle', onToggle)` on every `astro:page-load` without ever removing it on `astro:before-swap`, accumulating stale closures on `window`.

#### 1.3 Zero-Jank Physics & Memory Invariant Compliance
- **Severity**: **Exemplary (Compliant)**
- **Target Files**: All canvas engines (`AutomataCanvas`, `ParticleCanvas`, `BoidsCanvas`, `FluidDynamicsCanvas`, `PhysarumCanvas`, `ReactionDiffusionCanvas`, `SandpileCanvas`, etc.)
- **Finding**: Contiguous `Float32Array`, `Uint8Array`, and `Int32Array` buffers are used for all spatial grid states, particle attributes, velocity fields, and audio wave data. Zero object instantiation occurs within the 60fps animation loops.

---

### 2. Code Structure & Modularity

#### 2.1 Centralized Catalog & Data Hygiene
- **Severity**: **Exemplary (Compliant)**
- **Target Files**:
  - `src/data/sandboxCategories.ts` (5 categories, 32 mapped toys, bilingual counts)
  - `src/data/sandboxPlusModes.ts` (Plus mode configs, unlock thresholds, badges, feature matrices)
  - `src/data/sandboxResources.ts` (1,026 lines of structured learning metadata, LaTeX formulas, and literature citations)
  - `src/utils/terminal/vfs.ts` (100% parity: all 32 sandboxes registered in VFS)

#### 2.2 Monolithic Component Complexity in Mega-Sandboxes
- **Severity**: **Minor**
- **Target Files**:
  - `src/components/sandboxes/AutomataCanvas.astro` (1,633 lines)
  - `src/components/sandboxes/BoidsCanvas.astro` (1,624 lines)
  - `src/components/sandboxes/ParticleCanvas.astro` (1,528 lines)
  - `src/components/sandboxes/ChiptuneSynth.astro` (1,324 lines)
  - `src/components/sandboxes/DoublePendulumCanvas.astro` (1,215 lines)
  - `src/components/sandboxes/BytebeatSynth.astro` (1,187 lines)
- **Finding**:
  While co-locating UI markup, styling, and simulation code adheres to *Locality over Layering*, these 6 files contain over 1,200 lines each. In each file, DOM event wiring (e.g. 20+ slider inputs and preset buttons) is directly interleaved with pure mathematical solvers (Lenia continuous convolutions, 3-species predator boid steering vectors, RK4 sub-steppers). While readable by LLMs in a single pass, refactoring the mathematical kernels into pure simulation functions distinct from DOM rendering would ease independent unit testing.

---

### 3. LLM Readiness & Agent Operability

#### 3.1 Mathematical Formalisms & KaTeX Documentation
- **Severity**: **Exemplary (Compliant)**
- **Target Files**: `src/data/sandboxResources.ts`, `src/components/sandboxes/SandboxLearningDrawer.astro`
- **Finding**:
  Every sandbox is equipped with standard LaTeX equations rendered server-side via KaTeX:
  - *Double Pendulum*: Lagrangian differential equations $\frac{d}{dt}\left(\frac{\partial L}{\partial \dot{\theta}_i}\right) - \frac{\partial L}{\partial \theta_i} = 0$
  - *Fluid Dynamics*: Incompressible Navier-Stokes momentum $\frac{\partial \mathbf{u}}{\partial t} = -(\mathbf{u} \cdot \nabla)\mathbf{u} + \nu \nabla^2 \mathbf{u} - \frac{1}{\rho}\nabla p + \mathbf{f}$
  - *Reaction-Diffusion*: Gray-Scott nonlinear cubic kinetics $\frac{\partial u}{\partial t} = D_u \nabla^2 u - u v^2 + F(1 - u)$
  - *Chiptune / FM*: Chowning phase modulation {\text{FM}}(t) = A \sin\left(2\pi f_c t + I \sin(2\pi f_m t)\right)$
  - *Boids*: Reynolds weighted steering force vector $\vec{F}_{net} = w_s \vec{F}_{sep} + w_a \vec{F}_{ali} + w_c \vec{F}_{coh} + w_w \vec{F}_{wind}$

#### 3.2 Parameter Isolation & Agent Modifiability
- **Severity**: **Minor**
- **Finding**:
  While grid constants (`GRID_SIZE`, `NUM_AGENTS`, `FFT_BINS`) are defined at the top of script blocks, many numerical parameters (damping coefficients, particle radii, drag factors, cutoff limits) are hard-coded inline inside step methods. Providing a typed `const CONFIG = { ... }` object at the top of each script block will allow LLM agents to safely tweak physics constants without risking syntax errors in the core numerical loops.

---

### 4. Performance & Robustness

#### 4.1 Retina / High-DPI Scaling (`devicePixelRatio`)
- **Severity**: **Moderate**
- **Target Files**: 27 canvas sandboxes (all except `BytebeatSynth`, `ChiptuneSynth`, `DoublePendulumCanvas`, `EuclideanRhythmWheel`, `SdfRaymarcherCanvas`)
- **Finding**:
  27 sandboxes assign `canvas.width = rect.width; canvas.height = rect.height;` without multiplying by `window.devicePixelRatio || 1`. 
  - On Retina / 4K / mobile displays with DPR 2.0 or 3.0, vector graphics (particle vectors, orbital trails, softbody springs, Voronoi edges, Poincaré disk geodesics) suffer from noticeable visual blurriness due to bitmap upscaling.
  - *Note*: For fixed low-res grid automata (e.g. 128x128 `ReactionDiffusion`, `SmoothLife`, `Sandpile`), integer pixel scaling with `ctx.imageSmoothingEnabled = false` is correct. However, all continuous vector renderers should scale their backing store buffer by `dpr` while keeping CSS display dimensions fixed.

#### 4.2 Deprecated `createScriptProcessor` in `BytebeatSynth.astro`
- **Severity**: **Minor / Moderate**
- **Target File**: `src/components/sandboxes/BytebeatSynth.astro` (Lines 593–630)
- **Finding**:
  `BytebeatSynth` instantiates `audioCtx.createScriptProcessor(2048, 0, 2)` to generate real-time PCM audio samples from user bytebeat formulas. `createScriptProcessor` executes on the main browser thread; any heavy main-thread UI layout or GC pause causes audible clicks and glitching. Upgrading to an `AudioWorkletNode` (loaded via inline blob URL) will guarantee glitch-free real-time audio playback on a dedicated high-priority audio thread.

#### 4.3 WebAudio Autoplay Policy & Gesture Unlocking
- **Severity**: **Exemplary (Compliant)**
- **Target Files**: All 14 audio-enabled sandboxes
- **Finding**:
  All audio sandboxes defer `AudioContext` creation and resume (`audioCtx.resume()`) to explicit user gestures (Play button clicks or direct canvas pointerdown). No unprompted autoplay warnings are generated in browser consoles.

#### 4.4 Frame-Rate Stability & Layout Thrashing
- **Severity**: **Exemplary (Compliant)**
- **Target Files**: All 32 sandboxes
- **Finding**:
  `getBoundingClientRect()` calls are strictly confined to `resize` and pointer event handlers (`click`, `mousemove`, `pointerdown`), with **zero layout thrashing DOM reads** executed inside the `requestAnimationFrame` render loops.

---

## Prioritized Actionable Remediations

### Phase 1: High Priority (Lifecycle Invariant & Leak Fixes)
1. **Fix Teardown Scope in 13 Canvas Components**:
   Move `document.addEventListener('astro:before-swap', cleanup, { once: true })` **inside** the `init()` function of `AbelianSandpileCanvas`, `AsciiCamRaycaster`, `BarnsleyFernCanvas`, `DelaunayVoronoiCanvas`, `DoublePendulumCanvas`, `FluidDynamicsCanvas`, `LangtonsAntCanvas`, `PhysarumCanvas`, `ReactionDiffusionCanvas`, `RelativisticNBodyCanvas`, `SdfRaymarcherCanvas`, `SmoothLifeCanvas`, and `SoftbodyJellyCanvas`. This ensures proper re-registration on every `astro:page-load` cycle.
2. **Fix Helper Component Teardown**:
   - In `SandboxActionBar.astro`, store the cleanup function returned by `bindSandboxControls()` and invoke it on `astro:before-swap`.
   - In `SandboxLearningDrawer.astro`, register an `astro:before-swap` listener to remove `window.removeEventListener('sandbox:plus-toggle', onToggle)`.

### Phase 2: Medium Priority (High-DPI & Audio Modernization)
3. **Implement DPR Scaling on Vector Sandboxes**:
   Update vector-based canvas sandboxes (`ParticleCanvas`, `BoidsCanvas`, `RelativisticNBodyCanvas`, `SoftbodyJellyCanvas`, `DelaunayVoronoiCanvas`, `BarnsleyFernCanvas`, `StrangeAttractorsCanvas`, `ThereminCanvas`, `PoincareHyperbolicCanvas`, `LSystemFloraCanvas`, `ChladniPlatesCanvas`) to scale canvas resolution by `dpr = window.devicePixelRatio || 1` and apply `ctx.scale(dpr, dpr)`.
4. **Migrate `BytebeatSynth` to `AudioWorklet`**:
   Replace `createScriptProcessor` with an inline `Blob`-based `AudioWorkletNode` to decouple audio sample generation from main-thread UI operations.

### Phase 3: Quality of Life (Agent Operability)
5. **Standardize `CONFIG` Top-Level Parameter Dictionaries**:
   Consolidate numerical simulation constants (gravitational constant, drag, restitution, spring constants, timestep) into explicit typed `CONFIG` objects at the top of script blocks for easy tuning by LLMs and human contributors.

---

## Verification Matrix

| Target Component | Invariant Audit | Teardown Status | TypedArray Status | DPR Status |
| :--- | :---: | :---: | :---: | :---: |
| `AutomataCanvas.astro` | ✅ PASS | ✅ Re-registers in init | ✅ Double Uint8Array | ⚪ Fixed Grid (1x intentional) |
| `BoidsCanvas.astro` | ✅ PASS | ✅ Re-registers in init | ✅ Float32Array spatial hash | ⚠️ Missing DPR scale |
| `ParticleCanvas.astro` | ✅ PASS | ✅ Re-registers in init | ✅ Float32Array 10k particles | ⚠️ Missing DPR scale |
| `ChiptuneSynth.astro` | ✅ PASS | ✅ Re-registers in init | ✅ Float32Array DSP buffers | ✅ DPR Supported |
| `DoublePendulumCanvas.astro` | ⚠️ WARN | ❌ Top-level `{ once: true }` | ⚪ Structs | ✅ DPR Supported |
| `AsciiCamRaycaster.astro` | ⚠️ WARN | ❌ Top-level `{ once: true }` | ⚪ DOM Braille | ⚪ Character Grid |
| `RelativisticNBodyCanvas.astro` | ⚠️ WARN | ❌ Top-level `{ once: true }` | ✅ Float32Array positions | ⚠️ Missing DPR scale |
| `FluidDynamicsCanvas.astro` | ⚠️ WARN | ❌ Top-level `{ once: true }` | ✅ Float32Array 72x72 grid | ⚪ Offscreen Scaled |
| `ReactionDiffusionCanvas.astro`| ⚠️ WARN | ❌ Top-level `{ once: true }` | ✅ Float32Array morphogens | ⚪ Offscreen Scaled |
| `PhysarumCanvas.astro` | ⚠️ WARN | ❌ Top-level `{ once: true }` | ✅ Float32Array 30k agents | ⚪ Offscreen Scaled |
| `SdfRaymarcherCanvas.astro` | ⚠️ WARN | ❌ Top-level `{ once: true }` | ✅ WebGL Quad Buffers | ✅ DPR Supported |
| `BytebeatSynth.astro` | ⚠️ WARN | ✅ Cleaned on swap | ✅ Float32Array audio | ✅ DPR Supported (ScriptProcessor) |
| `SandboxActionBar.astro` | ⚠️ WARN | ❌ Missing swap teardown | ⚪ UI Helper | ⚪ N/A |
| `SandboxLearningDrawer.astro` | ⚠️ WARN | ❌ Leaking window toggle listener | ⚪ UI Helper | ⚪ N/A |
