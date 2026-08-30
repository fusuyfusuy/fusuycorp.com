# Scope 2 Audit Report: Simulation & Physics Sandboxes

## Executive Summary
- **Health Score**: 7.2/10 (Moderate)
- **Status**: Excellent structural hygiene, but multiple heavy physics sandboxes violate the core "Zero-jank" invariant by relying on OOP object allocations instead of typed arrays.
- **Top Finding**: `ParticleCanvas` and `RelativisticNBodyCanvas` instantiate and shift thousands of plain JS objects (`{ x, y, vx, ... }`) within `requestAnimationFrame` loops. This induces severe Garbage Collection (GC) pressure and main-thread jank. Furthermore, `BytebeatSynth` leverages the deprecated, main-thread-blocking `ScriptProcessorNode`.

## 1. Invariant Compliance
### ❌ Failures: "Zero-Jank" (TypedArrays vs GC Pressure)
- [RelativisticNBodyCanvas.astro](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/RelativisticNBodyCanvas.astro#L161): Uses `bodies: Body[]` (plain JS objects) instead of `Float32Array`. Crucially, orbital trails are managed by constantly `push`ing and `shift`ing objects in the 60fps render loop, triggering extreme GC churn.
- [ParticleCanvas.astro](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ParticleCanvas.astro): Scales up to 10,000 particles and "fusion sparks" using dynamic `push()` allocation. Must be refactored to a `Float32Array` with a fixed stride.
- [SoftbodyJellyCanvas.astro](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/SoftbodyJellyCanvas.astro): Employs classical OOP arrays (`Point`, `Spring`, `Body`) in place of a data-oriented array buffer for nodes and spring constraints.

### ✅ Passes: Teardown Listeners
- All 32 analyzed components cleanly register `astro:before-swap` hooks.
- `requestAnimationFrame` loops are cleanly cancelled (`cancelAnimationFrame`).
- Bound window events (e.g., `mousemove`, `resize`) are aggressively unregistered.
- `AudioContext` instances explicitly call `.close()` during teardown.

## 2. Correctness & Robustness
- **NaN / Infinity Prevention**: 
  - [SoftbodyJellyCanvas.astro](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/SoftbodyJellyCanvas.astro) correctly guards division by zero using `if (dist === 0) return;` in its spring solver.
  - [DoublePendulumCanvas.astro](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/DoublePendulumCanvas.astro#L464) handles zero denominators with a robust `denom1 !== 0 ? num1 / denom1 : 0` ternary check.
  - [RelativisticNBodyCanvas.astro](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/RelativisticNBodyCanvas.astro) incorporates a safe softening parameter (`+ 100`) to prevent zero division in its $1/dist^2$ gravitational calculations.

## 3. Performance & Memory
- **Memory Allocation**: The primary bottleneck across the physics suite is dynamic object allocation inside `requestAnimationFrame`. Migrating position, velocity, and color data into contiguous blocks (`Float32Array` / `Uint8Array`) will bypass the garbage collector entirely and leverage CPU cache locality.

## 4. Audio DSP
- **Gain Ramping**: [ChiptuneSynth.astro](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ChiptuneSynth.astro) excellently utilizes `exponentialRampToValueAtTime` to evade DC offsets and audio popping.
- **Audio Thread Offloading**: [BytebeatSynth.astro](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/BytebeatSynth.astro) processes raw DSP through `audioCtx.createScriptProcessor()`. This API is deprecated and blocks the main UI thread. It also uses instantaneous `setValueAtTime` for volume modulation, inducing subtle stepper clicks on slider movement.

## Actionable Remediations
1. **Refactor Physics Engines**: Convert `ParticleCanvas` and `RelativisticNBodyCanvas` to a Data-Oriented Design (DOD). Instantiate `new Float32Array(MAX_ENTITIES * STRIDE)` on mount and mutate flat indices to eliminate all `push()` / `shift()` calls.
2. **Modernize Audio Worklets**: Upgrade `BytebeatSynth` to utilize `AudioWorkletNode` for off-thread DSP. Replace volume `setValueAtTime` with `setTargetAtTime` for exponential smoothing without clicks.
3. **OOP Eradication**: Decouple `SoftbodyJellyCanvas` from class instantiation in favor of structurally parallel array buffers.
