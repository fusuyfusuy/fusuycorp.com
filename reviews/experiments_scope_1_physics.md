# Deep Architectural & Performance Audit: Physics Sandboxes & Computational Mechanics (Scope 1)

**Subsystem**: Computational Experiments Subsystem  
**Scope Target**:
- `src/components/sandboxes/ParticleCanvas.astro`
- `src/components/sandboxes/RelativisticNBodyCanvas.astro`
- `src/components/sandboxes/DoublePendulumCanvas.astro`
- `src/components/sandboxes/FluidDynamicsCanvas.astro`
- `src/components/sandboxes/SoftbodyJellyCanvas.astro`
- `src/components/sandboxes/ChladniPlatesCanvas.astro`
- `src/components/sandboxes/BoidsCanvas.astro`

**Auditor**: Scope 1 Auditor (Physics Sandboxes)  
**Date**: September 2026  
**Health Score**: **8.2 / 10.0 (Moderate)**  

---

## Executive Summary

This audit evaluates the core physics and mechanics sandboxes on `yusufakcakaya.com`. These components simulate physical phenomena ranging from classical Lagrangian mechanics (RK4 double pendulum) and continuum fluid dynamics (Jos Stam's Stable Fluids) to quantum hydrodynamics (pilot wave theory), topological flocking (Cavagna STARFLAG boids), and acoustic nodal vibration (Chladni plates).

The subsystem exhibits exceptional mathematical rigor: Jos Stam's Navier-Stokes solver, Moore & Chenciner 3-body choreographies, and Runge-Kutta 4th-order integrators are implemented cleanly with zero external npm library overhead. In addition, recent lifecycle remediations have moved `astro:before-swap` listeners inside `init()` routines with `{ once: true }`, ensuring reliable cleanup across client-side router page navigations.

However, the audit identified three cross-cutting architectural and performance deficiencies that pull the composite score to **8.2 (Moderate)**:
1. **Severe GC Allocation Churn in Hot Loops**: `DoublePendulumCanvas.astro` allocates up to 576,000 transient array literals per second in its `updateRK4()` sub-step loop; `FluidDynamicsCanvas.astro` generates 4,096 dynamic `hsla(...)` string allocations every frame in its rendering path; `ParticleCanvas.astro` creates thousands of string templates and heap objects per frame.
2. **Mobile Touch Interaction Blindspot**: Three of the seven sandboxes (`RelativisticNBodyCanvas.astro`, `FluidDynamicsCanvas.astro`, and `SoftbodyJellyCanvas.astro`) only attach mouse event listeners (`mousedown`, `mousemove`, `mouseup`), completely ignoring Touch and Pointer APIs and breaking mobile interactivity.
3. **High-DPI / Retina Canvas Blurriness**: Six of the seven sandboxes omit `window.devicePixelRatio` scaling, rendering 1:1 CSS pixels to physical backing stores and producing blurry graphics on modern Retina and mobile screens (only `DoublePendulumCanvas.astro` correctly scales backing stores by DPR).

---

## Standardized Scoring Calibration Matrix

Audited against the project's standardized calibration rubric:

| Score Band | Severity | Criteria & Subsystem Findings |
| :---: | :---: | :--- |
| **< 7.0** | **Critical** | Remote code execution, unescaped XSS, node crashes. *(Zero occurrences)* |
| **7.0 – 8.4** | **Moderate** | **Assigned Band (8.2)**: Excessive heap GC churn in 60fps render loops (DoublePendulum 576k arrays/sec; FluidDynamics 4k strings/frame); total absence of touch input on 3 sandboxes; lack of High-DPI DPR scaling across 6 sandboxes; zero-division vulnerability in ParticleCanvas Kerr mode. |
| **8.5 – 9.4** | **Minor** | Minor styling nuances, optional query validation, non-critical layout recalculations. |
| **9.5 – 10.0** | **Exemplary** | Zero invariant violations, full TypedArray SoA layouts, zero garbage allocation at 60fps, complete lifecycle isolation. |

### Calibrated Dimension Breakdown

| Dimension | Weight | Score | Band | Key Justification |
| :--- | :---: | :---: | :---: | :--- |
| **1. Numerical Solvers & Mechanics** | 30% | **8.6 / 10** | Minor | High-precision RK4, Symplectic Euler, and Stam Navier-Stokes; Plummer softening; penalized by un-substepped Euler in Particle/Boids and unguarded `0/0` division in Kerr jet calculation. |
| **2. Memory & Zero-Jank Invariants** | 30% | **7.8 / 10** | Moderate | Boids and Chladni achieve pristine TypedArray zero-allocation; DoublePendulum suffers severe array churn in RK4; Particle and Fluid dynamically allocate strings and objects at 60fps. |
| **3. Lifecycle & ViewTransitions Teardown** | 25% | **9.0 / 10** | Minor | Verified `astro:before-swap` inside `init()` across all 7; clean WebAudio teardown in Chladni and Boids; ParticleCanvas exhibits duplicate listener registration on initial page load. |
| **4. Responsive Design & Canvas Scaling** | 15% | **7.4 / 10** | Moderate | Only DoublePendulum supports DPR scaling; 3 of 7 sandboxes lack touch event listeners for mobile devices. |
| **Composite Calibrated Score** | **100%** | **8.2 / 10** | **Moderate** | Mathematically robust, but requires GC elimination, mobile pointer unification, and DPR scaling. |

---

## Detailed Component Audits

### 1. `src/components/sandboxes/ParticleCanvas.astro` (1,528 Lines)
- **Numerical Solvers & Mechanics (Score: 8.0/10)**:
  - Uses explicit Forward Euler integration (`p.x += p.vx; p.y += p.vy`) with constant drag (`0.985`).
  - No sub-stepping: large time-steps or intense mouse forces can trigger particle tunneling through boundaries or erratic velocity spikes.
  - **Zero-Division / NaN Flaw** ([Line 749, 761](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ParticleCanvas.astro#L749-L761)): In Kerr black hole mode, `const dist = Math.sqrt(dx * dx + dy * dy);` is followed by `const nx = dx / dist; const ny = dy / dist;`. If a particle's coordinate coincides with the cursor/singularity (`dist === 0`), `dx / dist` evaluates to `NaN`. This permanently corrupts `p.vx` and `p.x` into `NaN`. (Tokamak mode at [Line 612](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ParticleCanvas.astro#L612) correctly guards with `|| 1`, and merger mode uses gravitational softening `+ 900`).
- **Memory & Zero-Jank Invariants (Score: 7.2/10)**:
  - Wave equations use `Float32Array` ([Line 305-307](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ParticleCanvas.astro#L305-L307)), but particles are held as an array of JavaScript objects: `interface Particle` ([Line 340-355](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ParticleCanvas.astro#L340-L355)). Up to 10,000 heap objects are iterated every frame.
  - Emitter mode ([Line 816](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ParticleCanvas.astro#L816)) dynamically pushes new particle objects during animation frames.
  - Tokamak micro-fusion ([Line 642, 656](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ParticleCanvas.astro#L642-L656)) dynamically allocates and splices `fusionSparks` objects inside the render step.
  - Render loop string allocations ([Line 974, 1024](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ParticleCanvas.astro#L974-L1024)): `ctx.fillStyle = hsl(${hue}, 100%, 65%) runs for up to 10,000 particles per frame, generating hundreds of thousands of heap strings per second.
  - DOM thrashing: Text content mutation on `countValue.textContent` ([Line 837](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ParticleCanvas.astro#L837)) fires unthrottled during emitter stream.
- **Lifecycle & ViewTransitions Teardown (Score: 8.8/10)**:
  - `document.addEventListener('astro:before-swap', cleanup, { once: true })` is registered inside `initParticlePhysics()` ([Line 1523](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ParticleCanvas.astro#L1523)).
  - `cleanup` cleanly detaches 11 distinct event listeners on window, canvas, and container ([Line 1507-1521](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ParticleCanvas.astro#L1507-L1521)) and cancels `rafId`.
  - **Double-Binding Invariant Drift**: Top-level script calls `initParticlePhysics()` at [Line 1526](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ParticleCanvas.astro#L1526) and ALSO binds `document.addEventListener('astro:page-load', initParticlePhysics)` at [Line 1527](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ParticleCanvas.astro#L1527). On initial page load, `initParticlePhysics` runs twice; while `rafId` is cancelled at [Line 277](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ParticleCanvas.astro#L277), new closure listeners for `keydown`, `resize`, and `mouseup` are bound twice.
- **Responsive & Scaling (Score: 7.5/10)**:
  - Lacks `devicePixelRatio` scaling ([Line 360-363](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ParticleCanvas.astro#L360-L363)).
  - Supports mobile touch gestures (`touchstart`, `touchmove`, `touchend`), but triggers `canvas.getBoundingClientRect()` inside every touch/move event.

---

### 2. `src/components/sandboxes/RelativisticNBodyCanvas.astro` (524 Lines)
- **Numerical Solvers & Mechanics (Score: 9.3/10)**:
  - Implements **Semi-implicit (Symplectic) Euler** integration ([Line 380-388](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/RelativisticNBodyCanvas.astro#L380-L388)): velocities are updated from gravitational acceleration first, then positions are stepped using updated velocities. This preserves phase space volume and planetary orbital stability over thousands of revolutions.
  - Sub-stepping: 4 sub-steps per frame (`subSteps = 4; stepDt = dt / subSteps;` [Line 356, 359](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/RelativisticNBodyCanvas.astro#L356-L359)).
  - Plummer Gravitational Softening: `distSq = dx * dx + dy * dy + 100;` ([Line 372](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/RelativisticNBodyCanvas.astro#L372)). Ensures `dist >= 10`, completely eliminating `1/r^2` division-by-zero singularities.
  - Open boundary: Ejected bodies drift into infinity without reaping.
- **Memory & Zero-Jank Invariants (Score: 8.8/10)**:
  - Recently upgraded orbit trails to preallocated circular ring buffers in `Float32Array` ([Line 162-177, 391-402](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/RelativisticNBodyCanvas.astro#L162-L177)): zero array slicing or allocations during trail updates.
  - Minor: Uses `bodies.forEach()` ([Line 440, 458](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/RelativisticNBodyCanvas.astro#L440-L458)) in the render loop, allocating closures each frame.
- **Lifecycle & ViewTransitions Teardown (Score: 9.4/10)**:
  - `astro:before-swap` listener registered inside `initNBody()` at [Line 519](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/RelativisticNBodyCanvas.astro#L519) with `{ once: true }`.
  - Re-entrance safety: `initNBody()` explicitly clears existing `rafId`, `onMouseMove`, `onMouseUp`, and `onResize` at [Lines 121-133](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/RelativisticNBodyCanvas.astro#L121-L133) before re-initialization.
- **Responsive & Scaling (Score: 6.5/10)**:
  - **No DPR Scaling**: Backing store set directly to CSS pixel bounding box ([Line 346-347](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/RelativisticNBodyCanvas.astro#L346-L347)).
  - **No Mobile Touch Support**: Slingshot vector mechanism only listens to `canvas.addEventListener('mousedown')`, `window.addEventListener('mousemove')`, and `window.addEventListener('mouseup')` ([Line 308, 323, 340](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/RelativisticNBodyCanvas.astro#L308-L340)). Completely inoperable on touch screens.

---

### 3. `src/components/sandboxes/DoublePendulumCanvas.astro` (1,220 Lines)
- **Numerical Solvers & Mechanics (Score: 9.6/10)**:
  - **4th-Order Runge-Kutta (RK4)** integration ([Line 470-514](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/DoublePendulumCanvas.astro#L470-L514)) of full nonlinear coupled Lagrangian equations of motion.
  - Dynamic sub-stepping: 8 sub-steps in normal mode, 6 in swarm mode, 12 in Lyapunov chaos exponent mode ([Line 1046](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/DoublePendulumCanvas.astro#L1046)).
  - Zero-division guards on equations of motion denominators: `denom1 !== 0 ? num1 / denom1 : 0;` ([Line 464-465](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/DoublePendulumCanvas.astro#L464-L465)).
  - Canonical angle wrapping via double modulo `((a + PI) % (2*PI) + 2*PI) % (2*PI) - PI;` ([Line 512-513](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/DoublePendulumCanvas.astro#L512-L513)).
- **Memory & Zero-Jank Invariants (Score: 6.8/10 - CRITICAL CHURN)**:
  - In `updateRK4()` ([Line 472-502](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/DoublePendulumCanvas.astro#L472-L502)), every sub-step allocates:
    - `y0 = [a1, w1, a2, w2]` (array literal)
    - `k1 = this.derivatives(y0)` (4-tuple return array)
    - `y1 = [...]` (array literal)
    - `k2 = this.derivatives(y1)` (4-tuple return array)
    - `y2 = [...]` (array literal)
    - `k3 = this.derivatives(y2)` (4-tuple return array)
    - `y3 = [...]` (array literal)
    - `k4 = this.derivatives(y3)` (4-tuple return array)
  - **Total**: 8 transient array allocations per pendulum per sub-step.
  - In Lyapunov mode (100 pendulums * 12 sub-steps * 8 arrays = 9,600 arrays per frame = **576,000 heap arrays/sec**). This causes severe GC pauses and micro-stuttering on lower-end devices.
- **Lifecycle & ViewTransitions Teardown (Score: 9.8/10 - GOLD STANDARD)**:
  - Implements the robust `boot()` architecture pattern ([Line 1200-1216](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/DoublePendulumCanvas.astro#L1200-L1216)) with a top-level `cleanupFn` tracker. Existing instances are guaranteed clean teardown before re-initializing.
  - Properly closes WebAudio `audioCtx.close().catch(() => {})` at [Line 1194](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/DoublePendulumCanvas.astro#L1194).
  - Explicitly detaches window resize, keydown, canvas pointer events, and container custom events ([Line 1186-1192](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/DoublePendulumCanvas.astro#L1186-L1192)).
- **Responsive & Scaling (Score: 9.5/10 - GOLD STANDARD)**:
  - Fully supports `devicePixelRatio` scaling ([Line 1004-1005](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/DoublePendulumCanvas.astro#L1004-L1005)). All bob radii, line widths, and coordinate math scale crisply.
  - Unifies mouse and touch through the standard Pointer Events API (`pointerdown`, `pointermove`, `pointerup`, `pointercancel`) ([Line 1188-1191](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/DoublePendulumCanvas.astro#L1188-L1191)).

---

### 4. `src/components/sandboxes/FluidDynamicsCanvas.astro` (464 Lines)
- **Numerical Solvers & Mechanics (Score: 9.4/10)**:
  - Implements Jos Stam's Stable Fluids Navier-Stokes solver (Semi-Lagrangian advection, implicit diffusion via Gauss-Seidel relaxation, Helmholtz-Hodge projection) ([Line 162-255](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/FluidDynamicsCanvas.astro#L162-L255)).
  - Unconditionally stable: semi-Lagrangian backtracing eliminates CFL time-step explosion limits.
  - Precomputes linear solver reciprocal `cRecip = 1.0 / c` ([Line 176](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/FluidDynamicsCanvas.astro#L176)).
  - Clamping in `advect` (`0.5 <= x <= N + 0.5`) strictly protects against buffer overruns.
- **Memory & Zero-Jank Invariants (Score: 7.6/10)**:
  - Physics state is impeccably backed by `Float32Array` buffers ([Line 147-152](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/FluidDynamicsCanvas.astro#L147-L152)): `u`, `v`, `u_prev`, `v_prev`, `dens`, `dens_prev`.
  - Plus mode allocation ([Line 387-392](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/FluidDynamicsCanvas.astro#L387-L392)): Allocates array of 4 point objects and `forEach` closure every frame.
  - Rendering heap bottleneck ([Line 420-434](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/FluidDynamicsCanvas.astro#L420-L434)): Evaluates up to 4,096 cells via individual `ctx.fillRect()`, constructing a brand new `hsla(...)` string for every cell every frame. (Should be rendered into a single `ImageData` / `Uint32Array` pixel buffer).
- **Lifecycle & ViewTransitions Teardown (Score: 9.2/10)**:
  - `astro:before-swap` registered inside `initFluidDynamics()` at [Line 459](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/FluidDynamicsCanvas.astro#L459) with `{ once: true }`.
  - Re-entrance listeners cleaned up at [Lines 114-126](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/FluidDynamicsCanvas.astro#L114-L126).
  - Minor: `container.addEventListener('sandbox:plus-toggle')` at [Line 342](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/FluidDynamicsCanvas.astro#L342) is not detached in `cleanup()`.
- **Responsive & Scaling (Score: 6.5/10)**:
  - No DPR scaling ([Line 352-353](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/FluidDynamicsCanvas.astro#L352-L353)).
  - **No Mobile Touch Support**: Only listens to `mousedown`, `mousemove`, `mouseup` ([Line 323, 332, 337](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/FluidDynamicsCanvas.astro#L323-L337)). Mobile visitors cannot interact with or stir the fluid.

---

### 5. `src/components/sandboxes/SoftbodyJellyCanvas.astro` (492 Lines)
- **Numerical Solvers & Mechanics (Score: 8.8/10)**:
  - Position Verlet integration (`x_new = x + (x - x_old) * damping + a * dt^2`) ([Line 164-169](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/SoftbodyJellyCanvas.astro#L164-L169)).
  - Sub-stepping: 6 sub-steps per frame (`subSteps = 6` at [Line 394](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/SoftbodyJellyCanvas.astro#L394)).
  - Zero-division guard: Spring relaxation method guards against zero distance `if (dist === 0) return;` ([Line 199](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/SoftbodyJellyCanvas.astro#L199)).
  - Boundary reflection: Damped bounce off bounding box walls ([Line 173-176](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/SoftbodyJellyCanvas.astro#L173-L176)).
- **Memory & Zero-Jank Invariants (Score: 7.4/10)**:
  - Relies on traditional object-oriented classes (`class Point`, `class Spring`) instead of TypedArrays ([Line 148, 180](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/SoftbodyJellyCanvas.astro#L148-L180)).
  - Nested closures in hot sub-step loop ([Line 396-399](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/SoftbodyJellyCanvas.astro#L396-L399)): `bodies.forEach(b => { b.points.forEach(...); b.springs.forEach(...); })` allocates closures on every sub-step.
  - String concatenation in render loop: `b.color + '44'` ([Line 430](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/SoftbodyJellyCanvas.astro#L430)).
- **Lifecycle & ViewTransitions Teardown (Score: 9.2/10)**:
  - `astro:before-swap` listener registered inside `initSoftbodyJelly()` at [Line 487](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/SoftbodyJellyCanvas.astro#L487) with `{ once: true }`.
  - Re-entrance listeners cleaned up at [Lines 115-126](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/SoftbodyJellyCanvas.astro#L115-L126).
- **Responsive & Scaling (Score: 6.5/10)**:
  - No DPR scaling ([Line 366-367](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/SoftbodyJellyCanvas.astro#L366-L367)).
  - **No Mobile Touch Support**: Only listens to `mousedown`, `mousemove`, `mouseup` ([Line 323, 355, 360](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/SoftbodyJellyCanvas.astro#L323-L360)). Mobile users cannot grab or fling jelly vertices.

---

### 6. `src/components/sandboxes/ChladniPlatesCanvas.astro` (345 Lines)
- **Numerical Solvers & Mechanics (Score: 9.5/10)**:
  - Evaluates 2D standing Helmholtz wave equation: `chladni(x, y, n, m) = a * sin(n * piX) * sin(m * piY) + b * sin(m * piX) * sin(n * piY)` ([Line 173-179](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ChladniPlatesCanvas.astro#L173-L179)).
  - Central difference gradient computation ([Line 261-262](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ChladniPlatesCanvas.astro#L261-L262)) with constant nonzero denominator `2 * h = 0.02`. No division by zero.
  - Grains execute gradient descent toward vibration nodes (`|w| = 0`) combined with Langevin thermal diffusion ([Line 264-266](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ChladniPlatesCanvas.astro#L264-L266)).
  - Physical boundary clamping to `[-0.98, 0.98]` metal plate domain ([Line 269-272](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ChladniPlatesCanvas.astro#L269-L272)).
- **Memory & Zero-Jank Invariants (Score: 9.8/10 - EXEMPLARY)**:
  - 10,000 sand grains stored in raw `Float32Array` buffers: `posX`, `posY` ([Line 162-163](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ChladniPlatesCanvas.astro#L162-L163)).
  - **Zero allocations in 60fps loop**: `render()` and `stepGrains()` allocate zero objects, arrays, closures, or strings ([Line 252-277, 291-325](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ChladniPlatesCanvas.astro#L252-L277)).
- **Lifecycle & ViewTransitions Teardown (Score: 9.5/10)**:
  - `astro:before-swap` listener registered inside `initChladniPlates()` at [Line 340](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ChladniPlatesCanvas.astro#L340) with `{ once: true }`.
  - Teardown routine cancels RAF, removes window resize listener, and closes `AudioContext` ([Line 330-338](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ChladniPlatesCanvas.astro#L330-L338)).
- **Responsive & Scaling (Score: 7.5/10)**:
  - No DPR scaling ([Line 283-284](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ChladniPlatesCanvas.astro#L283-L284)).
  - Canvas gestures are not required (plate driven via UI buttons and sliders).

---

### 7. `src/components/sandboxes/BoidsCanvas.astro` (1,624 Lines)
- **Numerical Solvers & Mechanics (Score: 9.4/10)**:
  - Integrates Reynolds steering (Separation, Alignment, Cohesion) with topological $k=7$ nearest-neighbor interaction (Cavagna STARFLAG 2010) ([Line 607-641](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/BoidsCanvas.astro#L607-L641)).
  - Forward Euler velocity integration with strictly enforced max speed and max force limits.
  - Periodic toroidal boundary conditions with boundary padding ([Line 954-957](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/BoidsCanvas.astro#L954-L957)).
  - Vicsek flock coherence order parameter: $|\sum \vec{v}_i| / \sum |\vec{v}_i|$ ([Line 964-967](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/BoidsCanvas.astro#L964-L967)) modulating WebAudio drone resonance.
  - Distance checks strictly verify `dist > 0` before vector normalization.
- **Memory & Zero-Jank Invariants (Score: 9.6/10 - EXEMPLARY SoA)**:
  - Complete **Structure-of-Arrays (SoA)** architecture using `Float32Array`, `Uint8Array`, and `Int32Array` ([Line 416-428](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/BoidsCanvas.astro#L416-L428)): `posX`, `posY`, `velX`, `velY`, `accX`, `accY`, `species`, `energy`, `trailX`, `trailY`, `kDist`, `kIdx`.
  - Linked-cell spatial hash grid in `Int32Array` (`gridHead`, `gridNext`) ([Line 443-466](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/BoidsCanvas.astro#L443-L466)) enables true $O(N)$ neighborhood lookups without allocating a single JS array.
  - Zero allocation in simulation step.
  - Throttled DOM mutations: `tickerCoherence` updates guarded by `Math.random() < 0.1` ([Line 968](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/BoidsCanvas.astro#L968)).
  - Minor: Uses canvas `ctx.save()` / `ctx.restore()` matrix transformations per boid in render loop ([Line 1091-1107](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/BoidsCanvas.astro#L1091-L1107)).
- **Lifecycle & ViewTransitions Teardown (Score: 9.5/10)**:
  - `astro:before-swap` listener registered inside `initBoids()` at [Line 1619](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/BoidsCanvas.astro#L1619) with `{ once: true }`.
  - Cancels `rafId`, detaches window listeners (`resize`, `keydown`, `mouseup`), stops ambient drone oscillator, and closes `audioCtx` ([Line 1603-1618](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/BoidsCanvas.astro#L1603-L1618)).
- **Responsive & Scaling (Score: 8.0/10)**:
  - No DPR scaling ([Line 550-552](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/BoidsCanvas.astro#L550-L552)).
  - Mobile touch support implemented ([Line 1373-1411](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/BoidsCanvas.astro#L1373-L1411)) with `{ passive: false }` for obstacle wall drawing.

---

## Cross-Cutting Objective Findings

### Objective 1: Numerical Solvers & Mechanics
1. **Integration Scheme Hierarchy**:
   - **Exemplary**: `DoublePendulumCanvas.astro` implements high-precision RK4 with sub-stepping (8–12 steps/frame).
   - **Exemplary**: `RelativisticNBodyCanvas.astro` implements Symplectic (semi-implicit) Euler with sub-stepping (4 steps/frame), conserving orbital phase space.
   - **Exemplary**: `FluidDynamicsCanvas.astro` implements Jos Stam's Stable Fluids with Gauss-Seidel relaxation (4 passes) and unconditional semi-Lagrangian stability.
   - **Standard/Basic**: `SoftbodyJellyCanvas.astro` uses Verlet integration with 6 sub-steps.
   - **Fragile**: `ParticleCanvas.astro` and `BoidsCanvas.astro` use simple Forward Euler with 1 step per frame.
2. **Singularity & Division Guards**:
   - Plummer softening in `RelativisticNBodyCanvas.astro` (`distSq + 100`) and merger mode in `ParticleCanvas.astro` (`distSq + 900`) cleanly prevents $1/r^2$ blowups.
   - **Defect**: `ParticleCanvas.astro` [Line 761](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ParticleCanvas.astro#L761) lacks zero-distance protection in Kerr black hole mode, producing permanent `NaN` particle poisoning if a particle encounters singularity coordinates.

### Objective 2: Memory & Zero-Jank Invariants
1. **Structure-of-Arrays (SoA) Champions**:
   - `BoidsCanvas.astro` and `ChladniPlatesCanvas.astro` serve as the codebase gold standard for raw TypedArray usage (`Float32Array`, `Int32Array`).
   - `RelativisticNBodyCanvas.astro` successfully eliminated trail allocation via circular ring buffers.
2. **Severe GC Allocation Hotspots**:
   - `DoublePendulumCanvas.astro`: Up to 576,000 4-element array allocations per second in `updateRK4()`. Replacing `y0..y3` and `k1..k4` with scalar variables (`k1_a1, k1_w1...`) or a static scratch `Float64Array` will drop memory allocation to zero.
   - `FluidDynamicsCanvas.astro`: 4,096 template string evaluations `hsla(...)` every frame. An `ImageData` 32-bit pixel array (`Uint32Array`) blitted via `ctx.putImageData` will eliminate 100% of render string garbage.
   - `ParticleCanvas.astro`: 10,000 template string evaluations per frame in supernova/kerr modes, dynamic spark pushes/splices in tokamak mode, and object instantiation in emitter mode.

### Objective 3: Lifecycle & ViewTransitions Teardown
1. **`astro:before-swap` Registration**:
   - All 7 sandboxes properly register their `astro:before-swap` teardown callback *inside* their initialization functions with `{ once: true }`. This guarantees that navigating away cleans up resources, and returning via client router re-binds teardown.
2. **Audio Graph Disposal**:
   - Both audio-producing sandboxes (`ChladniPlatesCanvas.astro` and `BoidsCanvas.astro`), along with `DoublePendulumCanvas.astro`, explicitly call `audioCtx.close().catch(() => {})`, stop oscillators, and nullify references upon teardown.
3. **Double-Binding Drift on Initial Load**:
   - `ParticleCanvas.astro` calls `initParticlePhysics()` on module parse ([Line 1526](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ParticleCanvas.astro#L1526)) and attaches an `astro:page-load` listener ([Line 1527](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ParticleCanvas.astro#L1527)). Because `astro:page-load` also fires on the initial page load in Astro, `initParticlePhysics` executes twice back-to-back, binding duplicate window listeners.

### Objective 4: Responsive Design & Canvas Scaling
1. **Retina DPR Scaling**:
   - Only `DoublePendulumCanvas.astro` scales the canvas backing store by `window.devicePixelRatio` and scales its drawing operations accordingly.
   - The remaining 6 sandboxes (`ParticleCanvas`, `RelativisticNBodyCanvas`, `FluidDynamicsCanvas`, `SoftbodyJellyCanvas`, `ChladniPlatesCanvas`, and `BoidsCanvas`) set `canvas.width = rect.width`, resulting in fuzzy rendering on 2x/3x Retina screens.
2. **Touch/Pointer Support**:
   - **Full Support**: `DoublePendulumCanvas.astro` uses modern Pointer Events (`pointerdown`, `pointermove`, `pointerup`).
   - **Partial Support**: `ParticleCanvas.astro` and `BoidsCanvas.astro` implement touch event listeners alongside mouse listeners.
   - **Zero Mobile Support**: `RelativisticNBodyCanvas.astro`, `FluidDynamicsCanvas.astro`, and `SoftbodyJellyCanvas.astro` have zero touch listeners, rendering interactive manipulation impossible on mobile devices.

---

## Prioritized Recommendations & Action Plan

### P1: Numerical Safety & Mobile Interaction (Immediate)
1. **Patch Zero-Division in ParticleCanvas Kerr Mode**:
   - File: `src/components/sandboxes/ParticleCanvas.astro` ([Line 749, 761](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ParticleCanvas.astro#L749-L761))
   - Action: Guard `dist` calculation: `const dist = Math.sqrt(dx * dx + dy * dy) || 0.001;` to prevent `NaN` particle poisoning.
2. **Unify Pointer Events Across 3 Inoperable Sandboxes**:
   - Files: `RelativisticNBodyCanvas.astro`, `FluidDynamicsCanvas.astro`, `SoftbodyJellyCanvas.astro`
   - Action: Replace mouse listeners (`mousedown`, `mousemove`, `mouseup`) with Pointer Events (`pointerdown`, `pointermove`, `pointerup`), adding `touch-action: none` in CSS to unlock mobile slingshotting, fluid stirring, and jelly vertex dragging.
3. **Fix Initial-Load Double Execution in ParticleCanvas**:
   - File: `src/components/sandboxes/ParticleCanvas.astro` ([Line 1526-1527](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ParticleCanvas.astro#L1526-L1527))
   - Action: Adopt the standard `boot()` cleanup-tracking pattern used in `DoublePendulumCanvas.astro` ([Line 1200-1216](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/DoublePendulumCanvas.astro#L1200-L1216)) to prevent duplicate window listener attachment.

### P2: Zero-Allocation GC Elimination (Performance)
1. **Eliminate Array Allocation in DoublePendulum RK4**:
   - File: `src/components/sandboxes/DoublePendulumCanvas.astro` ([Line 470-514](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/DoublePendulumCanvas.astro#L470-L514))
   - Action: Replace 4-element array allocations with static scratch `Float64Array` buffers or unrolled scalar local variables. Drops heap allocations from 576,000 arrays/sec to zero.
2. **ImageData Rasterization in Fluid Dynamics**:
   - File: `src/components/sandboxes/FluidDynamicsCanvas.astro` ([Line 412-437](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/FluidDynamicsCanvas.astro#L412-L437))
   - Action: Replace 4,096 `ctx.fillRect()` and `hsla()` string template allocations with direct 32-bit integer writing into an `ImageData.data.buffer` (`Uint32Array`) blitted via `ctx.putImageData`.
3. **String Cache in ParticleCanvas**:
   - File: `src/components/sandboxes/ParticleCanvas.astro` ([Line 974, 1024](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ParticleCanvas.astro#L974-L1024))
   - Action: Quantize particle hues into 360 precomputed string lookups (`const HUE_CACHE = Array.from({length: 360}, (_, h) => hsl(${h}, 100%, 60%))`) to eliminate runtime string construction.

### P3: Retina Display DPR Scaling (Visual Quality)
1. **Standardize DPR Canvas Backing Store Scaling**:
   - Files: `ParticleCanvas.astro`, `RelativisticNBodyCanvas.astro`, `FluidDynamicsCanvas.astro`, `SoftbodyJellyCanvas.astro`, `ChladniPlatesCanvas.astro`, `BoidsCanvas.astro`
   - Action: Update `resize()` to scale backing store by `window.devicePixelRatio || 1` and apply `ctx.scale(dpr, dpr)`, matching the high-fidelity Retina rendering of `DoublePendulumCanvas.astro`.
