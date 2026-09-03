# Scope 4 Auditor Report: Chaos & Generative Sandboxes
**Computational Experiments Subsystem — yusufakcakaya.com**

**Auditor**: Scope 4 Auditor (Chaos & Generative Sandboxes)  
**Date**: September 4, 2026  
**Calibration Standard**: Standardized Architectural & Code Review Calibration Matrix  

---

## 1. Executive Summary & Calibrated Scorecard

### Calibrated Score: **7.6 / 10.0** (Band: **Moderate Severity**)

| Review Dimension | Weight | Score | Evaluation Summary |
| :--- | :---: | :---: | :--- |
| **Mathematical & Algorithmic Rigor** | 30% | **7.2 / 10** | Missing Halvorsen attractor; ODE solver is RK2 (Midpoint) rather than RK4; "Lloyd relaxation" is algorithmic theater (merely dampens velocity); unbounded zoom causes logistic divergence ($r > 4 \implies \text{NaN}$). |
| **Memory Hygiene & Zero-Jank Invariants** | 30% | **6.8 / 10** | Severe heap allocation churn in hot animation loops (4,800 tuple allocations/frame in attractors; 10,000 array allocations/frame in DelaunayVoronoi; heap stack push/pop in L-System); static bifurcation recalculates 275k iterations/frame while idle; Barnsley fern runs uncapped fillRect loop. |
| **Lifecycle, Teardown & View Transitions** | 25% | **9.2 / 10** | All 6 components register `astro:before-swap` with `{ once: true }`, cancel RAF, and cleanly close AudioContexts. Minor scoping glitch in Bifurcation audio state on repeat visits. |
| **3D Projection, Rendering & Interaction** | 15% | **8.0 / 10** | Functional 2D/3D orbit interaction with smooth mouse/touch tracking; missing camera near-plane clipping ($z \le -600$ causes perspective inversion); no depth fog/cueing. |
| **Composite Score** | **100%** | **7.6 / 10** | **Moderate Severity (Invariant drift & hot-loop GC churn)** |

```
Calibration Scale Reference:
[ < 7.0 Critical ] === [ 7.0 - 8.4 Moderate ★ (7.6) ] === [ 8.5 - 9.4 Minor ] === [ 9.5 - 10.0 Exemplary ]
```

---

## 2. Component-by-Component In-Depth Audit

### 2.1. [BifurcationChaosCanvas.astro](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/BifurcationChaosCanvas.astro)

#### A. Mathematical & Algorithmic Analysis
- **Logistic Equation & Attractors**: Implements $x_{n+1} = r x_n (1 - x_n)$ ([line 340, 345](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/BifurcationChaosCanvas.astro#L340-L345)). Uses 150 transient discard steps followed by `sampleDensity` (100–1000, default 400) orbit steps.
- **Lyapunov Exponent**: Correctly evaluates $\lambda = \frac{1}{N} \sum_{i=1}^{N} \ln |f'(x_i)|$ with $f'(x) = r(1 - 2x)$ ([line 366-369](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/BifurcationChaosCanvas.astro#L366-L369)).
- **Deficiency — Unbounded Drag-Zoom Divergence**: In [lines 277-287](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/BifurcationChaosCanvas.astro#L277-L287), box zoom allows `newRMax` to exceed $4.0$ when the user drags near or outside the right edge. In the logistic map, any $r > 4.0$ sends $x$ outside $[0, 1]$, rapidly cascading to $-\infty$ and `NaN`. Clamping `rMax = Math.min(4.0, newRMax)` and `rMin = Math.max(0.0, newRMin)` is missing.

#### B. Memory & Zero-Jank Invariants
- **CRITICAL INVARIANT BREACH — 60 FPS Static Redraw Thrashing**:
  The bifurcation diagram and Lyapunov curve are completely static between user gestures (no time-varying parameter $t$). Yet in [line 312](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/BifurcationChaosCanvas.astro#L312), `requestAnimationFrame(render)` continuously loops. On **every 16ms frame**, it executes:
  - 500 column passes $\times$ (150 warmup + 400 samples) = **275,000 logistic map iterations**.
  - Thousands of individual Canvas2D `ctx.fillRect(px, py, 1, 1)` draw calls ([line 349](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/BifurcationChaosCanvas.astro#L349)).
  - 333 Lyapunov column passes $\times$ 200 steps = **66,600 floating-point steps** with `Math.log`.
  - Every frame calls `canvas.getBoundingClientRect()` ([line 315](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/BifurcationChaosCanvas.astro#L315)), risking forced synchronous layout reflows.
  - **Verdict**: Massive GPU/CPU thermal drain when completely idle. Must adopt a dirty-flag render-on-demand architecture or bake the fractal into an `OffscreenCanvas` / `ImageData` buffer.

#### C. Lifecycle, Teardown & Audio DSP
- Teardown properly registers `astro:before-swap` with `{ once: true }` ([line 419](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/BifurcationChaosCanvas.astro#L419)), cancels RAF, and closes `audioCtx` ([lines 405-409](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/BifurcationChaosCanvas.astro#L405-L409)).
- **Deficiency — Scoping Bug on Repeat Visits**: `audioCtx` is declared at module scope ([line 119](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/BifurcationChaosCanvas.astro#L119)), but `synthOscs` and `synthGains` are declared inside `initBifurcation()` ([lines 152-153](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/BifurcationChaosCanvas.astro#L152-L153)). If `initBifurcation` runs without `audioCtx` being nulled, `initAudio()` encounters `if (audioCtx) return;` ([line 158](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/BifurcationChaosCanvas.astro#L158)), leaving `synthOscs` empty, permanently disabling audio probe playback.

---

### 2.2. [StrangeAttractorsCanvas.astro](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/StrangeAttractorsCanvas.astro)

#### A. Mathematical & Algorithmic Analysis
- **Attractor Coverage**: Implements Aizawa ([line 250](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/StrangeAttractorsCanvas.astro#L250)), Lorenz ([line 257](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/StrangeAttractorsCanvas.astro#L257)), Thomas ([line 264](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/StrangeAttractorsCanvas.astro#L264)), and Rössler ([line 271](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/StrangeAttractorsCanvas.astro#L271)).
- **CRITICAL DEFICIENCY — Missing Halvorsen Attractor**: The audit scope explicitly mandates Lorenz, Rossler, Aizawa, Halvorsen, Thomas. **Halvorsen is completely absent** from both HUD presets and the differential equation switch statement.
  - Required Halvorsen system:
    $$\dot{x} = -a x - 4y - 4z - y^2$$
    $$\dot{y} = -a y - 4z - 4x - z^2$$
    $$\dot{z} = -a z - 4x - 4y - x^2 \quad (a = 1.89)$$
- **CRITICAL DEFICIENCY — RK2 (Midpoint) Instead of RK4**:
  The integration step in [lines 453-466](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/StrangeAttractorsCanvas.astro#L453-L466) is second-order Runge-Kutta (Midpoint/Heun), not RK4:
  ```typescript
  const [k1x, k1y, k1z] = getDerivatives(currentType, p.x, p.y, p.z);
  const midX = p.x + 0.5 * subDt * k1x; ...
  const [k2x, k2y, k2z] = getDerivatives(currentType, midX, midY, midZ);
  p.x += subDt * k2x;
  ```
  RK2 truncation error is $O(dt^2)$. In stiff or high-divergence chaotic systems (Lorenz, Rossler), RK2 introduces artificial numerical diffusion and orbit drift. Full RK4 ($O(dt^4)$ error) with four slope stages ($k_1, k_2, k_3, k_4$) is required.

#### B. Memory & Zero-Jank Invariants
- **CRITICAL INVARIANT BREACH — Massive Heap Allocation Churn**:
  1. `AGENTS.md` mandates: *"All sandboxes use raw TypedArrays (Float32Array)..."*. Instead, [lines 215-222](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/StrangeAttractorsCanvas.astro#L215-L222) instantiate an array of up to 3,000 JavaScript heap objects: `interface Particle { x, y, z, speed }`.
  2. `getDerivatives` returns a freshly allocated array literal `[dx, dy, dz]` ([lines 256, 263, 270, 277](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/StrangeAttractorsCanvas.astro#L256-L277)). With `subSteps = 2`, each particle calls `getDerivatives` twice per substep:
     $$1,200 \text{ particles} \times 2 \text{ substeps} \times 2 \text{ evaluations} = \mathbf{4,800} \text{ array allocations / frame}$$
     At 60 FPS, that is **288,000 array allocations per second** (or 720,000/sec at 3,000 particles), producing constant GC micro-stutters.
  3. Must replace with a flat pre-allocated `Float32Array(particleCount * 4)` for `[x, y, z, speed]` and inline derivative math without array wrappers.

#### C. 3D Projection, Camera & Rendering
- **Perspective Inversion Defect**: Perspective calculation `const perspective = 600 / (600 + z2);` ([line 490](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/StrangeAttractorsCanvas.astro#L490)) has no near-plane clip. When rotating or zooming such that $z_2 \le -600$, the denominator goes negative, projecting inverted points upside-down onto the screen.
- **Rendering**: Good phosphor trail accumulation via `rgba(3, 3, 8, trailAlpha)` fill overlay ([lines 430-431](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/StrangeAttractorsCanvas.astro#L430-L431)). However, depth cueing is limited to radius scaling; no z-depth luminance fog or distance fade is applied.

---

### 2.3. [BarnsleyFernCanvas.astro](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/BarnsleyFernCanvas.astro)

#### A. Mathematical & Algorithmic Analysis
- **Affine IFS Transformations**: Accurately implements Hutchinson's iterated function system with 4 probabilistic affine maps $w_i(x, y) = A_i \mathbf{x} + \mathbf{b}_i$ ([lines 165-191](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/BarnsleyFernCanvas.astro#L165-L191)).
- Covers classic Barnsley fern, Cyclosorus, Culcita, and Fractal Tree presets with cumulative probability selection ([lines 268-276](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/BarnsleyFernCanvas.astro#L268-L276)).
- Interactive stem mutation bend parameter ($t_1 + \text{stemBend}$) correctly perturbs the affine shear component ([line 278](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/BarnsleyFernCanvas.astro#L278)).

#### B. Memory & Zero-Jank Invariants
- **CRITICAL JANK — Unbounded Canvas2D Call Flooding**:
  In [lines 264-289](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/BarnsleyFernCanvas.astro#L264-L289):
  `for (let i = 0; i < pointsPerFrame; i++) { ... ctx!.fillRect(px, py, 1.2, 1.2); }`
  With `pointsPerFrame = 5000` (up to 15,000), this executes **300,000 to 900,000 individual `ctx.fillRect()` calls per second** directly on the canvas!
- **RUNAWAY ACCUMULATION**: The render loop never terminates. Points accumulate indefinitely into millions, completely over-saturating the canvas into a solid color block.
- **Per-Frame DOM Thrashing**: On every single 16ms frame, it runs `pointsDisplay.textContent = ${totalPoints.toLocaleString()} PTS;` ([line 292](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/BarnsleyFernCanvas.astro#L292)).
- **Remediation**: Render directly to a single `ImageData` buffer with a `Uint32Array` view (`pixels[py * width + px] = color32`), transfer via `ctx.putImageData()` once per frame, and automatically pause RAF when total points reach a saturation threshold (e.g., 250,000 points).

---

### 2.4. [LSystemFloraCanvas.astro](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/LSystemFloraCanvas.astro)

#### A. Mathematical & Algorithmic Analysis
- **L-System Grammars**: Correctly specifies context-free production rules for `plant`, `tree`, `dragon`, and `hilbert` curves ([lines 147-180](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/LSystemFloraCanvas.astro#L147-L180)).
- **Dynamic Wind Modulation**: Branch angles oscillate realistically with compound harmonics:
  $\theta(t) = \theta_0 + 0.05 S \sin(2 \times 10^{-3} t) + 0.02 S \cos(4.6 \times 10^{-3} t)$ ([lines 347-349](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/LSystemFloraCanvas.astro#L347-L349)).
- **Algorithmic Issues**:
  1. `dragon` and `hilbert` curves are hardcoded to origin $(w/2, 0.9h)$ with 0 offset ([lines 360-362](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/LSystemFloraCanvas.astro#L360-L362)), causing space-filling curves to immediately crawl off the bottom/right canvas bounds.
  2. `generateSentence()` uses naive quadratic string concatenation in an inner loop ([lines 236-240](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/LSystemFloraCanvas.astro#L236-L240)). At iteration depth 7 (allowed by the slider, line 82), the plant grammar explodes past 3 million characters, freezing the UI thread during generation.

#### B. Memory & Zero-Jank Invariants
- **CRITICAL GC CHURN — Stack Object Allocations in Hot Draw Loop**:
  In [lines 388-398](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/LSystemFloraCanvas.astro#L388-L398):
  During turtle interpretation, every `[` allocates `{ x, y, angle: currentAngle, depth: currentDepth }` on the heap and pushes it to `stack: Turtle[]`. For a 50,000-character sentence, this creates thousands of objects **60 times every second**.
  - Must replace with flat pre-allocated typed arrays: `stackX = new Float32Array(256)`, `stackY = new Float32Array(256)`, `stackAngle = new Float32Array(256)` indexed by a simple integer pointer `sp`.

#### C. WebAudio DSP & Glitch Finding
- Uses pentatonic frequency bank for wind chimes ([line 194](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/LSystemFloraCanvas.astro#L194)).
- **DEFICIENCY — Multi-Frame Audio Machine-Gunning**:
  In [lines 404-406](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/LSystemFloraCanvas.astro#L404-L406):
  `if (Math.abs(Math.sin(timeSec * 2.3)) > 0.98) playChime(...)`
  Because $|\sin(\cdot)| > 0.98$ remains true for 2 to 4 consecutive frames, `playChime()` fires on *every frame* across the peak, generating harsh overlapping bursts instead of a clean, single wind-strike per apex. Needs a simple boolean latch/edge-trigger.

---

### 2.5. [ReactionDiffusionCanvas.astro](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ReactionDiffusionCanvas.astro)

#### A. Mathematical & Algorithmic Analysis
- **Gray-Scott Morphogenesis Model**:
  $$\frac{\partial u}{\partial t} = D_u \nabla^2 u - u v^2 + F(1 - u)$$
  $$\frac{\partial v}{\partial t} = D_v \nabla^2 v + u v^2 - (F + k)v$$
  Accurately discretized in [lines 263-264](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ReactionDiffusionCanvas.astro#L263-L264).
- **Laplacian Stencil**: Standard 5-point discrete convolution kernel with periodic (toroidal) boundary conditions ([lines 253-260](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ReactionDiffusionCanvas.astro#L253-L260)).
- **Numerical Stability**: With grid spacing $\Delta x = 1$ and $dt = 1$, the von Neumann diffusion stability condition requires $D \Delta t / \Delta x^2 \le 0.25$. With $D_u = 0.2097 < 0.25$ and $D_v = 0.105 < 0.25$, numerical stability is unconditionally maintained.

#### B. Memory & Zero-Jank Invariants
- **STRENGTH — Cleanest Implementation in Scope**: Uses `Float32Array` simulation buffers (`u`, `v`, `nextU`, `nextV`), an offscreen canvas at native simulation resolution ($160 \times 120$), and `ctx.drawImage` hardware scaling to the viewport ([lines 158-161, 293-332](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ReactionDiffusionCanvas.astro#L158-L161)). Zero heap allocations in the simulation step.
- **Optimization Opportunity**: In [lines 268-269](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ReactionDiffusionCanvas.astro#L268-L269), `u.set(nextU)` and `v.set(nextV)` copy $160 \times 120 \times 4$ bytes 8 times per frame (16 memory copies/frame). Replacing with zero-copy pointer swapping (`let tmp = u; u = nextU; nextU = tmp;`) saves ~1.2 MB of buffer copying per frame.

---

### 2.6. [DelaunayVoronoiCanvas.astro](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/DelaunayVoronoiCanvas.astro)

#### A. Mathematical & Algorithmic Analysis
- **Bowyer-Watson Algorithm**: Implements incremental insertion with bounding super-triangle ([lines 240-290](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/DelaunayVoronoiCanvas.astro#L240-L290)) and exact circumcircle calculations ([lines 225-238](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/DelaunayVoronoiCanvas.astro#L225-L238)).
- **CRITICAL DEFICIENCY — Fake Lloyd Relaxation (Algorithm Theater)**:
  In [lines 305-311](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/DelaunayVoronoiCanvas.astro#L305-L311):
  ```typescript
  // Lloyd Relaxation
  lloydBtn?.addEventListener('click', () => {
    // Nudge sites gently towards cell centers
    sites.forEach(s => { s.vx *= 0.5; s.vy *= 0.5; });
  });
  ```
  The UI button proclaims **"CENTROID RELAXATION: LLOYD STEP"**, yet the code merely dampens particle velocity by 50%! True Lloyd relaxation requires clipping Voronoi polygons, computing geometric centroids $C_i = \frac{1}{6A} \sum (x_k + x_{k+1})(x_k y_{k+1} - x_{k+1} y_k)$, and translating sites towards $C_i$. This is unacceptable algorithmic theater.
- **Degenerate Geometry Vulnerability**: If two sites are placed at identical or near-identical coordinates (e.g. rapid clicking in [lines 203-213](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/DelaunayVoronoiCanvas.astro#L203-L213)), collinearity causes $d \to 0$, returning $rSq = \infty$ ([line 227](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/DelaunayVoronoiCanvas.astro#L227)). Every future point satisfies `distSq <= Infinity`, corrupting the entire mesh with invalid triangles.

#### B. Memory & Zero-Jank Invariants
- **CRITICAL INVARIANT BREACH — Quadratic Allocations & Disjoint Draw Calls**:
  1. Triangulation is recomputed from scratch every frame for moving sites ([line 333](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/DelaunayVoronoiCanvas.astro#L333)), creating dozens of intermediate arrays and triangle objects.
  2. Voronoi dual edge search ([lines 340-354](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/DelaunayVoronoiCanvas.astro#L340-L354)):
     ```typescript
     for (let i = 0; i < triangles.length; i++) {
       for (let j = i + 1; j < triangles.length; j++) {
         const shared = [t1.p1, t1.p2, t1.p3].filter(p => [t2.p1, t2.p2, t2.p3].includes(p));
         if (shared.length === 2) {
           ctx!.beginPath(); ctx!.moveTo(t1.cx, t1.cy); ctx!.lineTo(t2.cx, t2.cy); ctx!.stroke();
         }
       }
     }
     ```
     - For $T \approx 100$ triangles, this is $\sim 5,000$ iterations allocating **10,000 arrays per frame** ($600,000$ arrays/sec).
     - It invokes `ctx.stroke()` on **every single Voronoi edge individually**, causing massive canvas pipeline overhead instead of batching edges into a single path.

---

## 3. Invariant Compliance Matrix (AGENTS.md & Scope Rules)

| Invariant | Bifurcation | StrangeAttractors | BarnsleyFern | LSystemFlora | ReactionDiffusion | DelaunayVoronoi | Subsystem Status |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`Float32Array` Buffers** | ❌ (Numbers) | ❌ (Heap Array) | ❌ (Numbers) | ❌ (Heap Stack) | ✅ (Full F32) | ❌ (Heap Array) | **FAIL** (1/6 compliant) |
| **Zero Heap Allocations in RAF** | ❌ (Idle Loop) | ❌ (4.8k arr/fr) | ❌ (DOM write) | ❌ (Stack push) | ✅ (0 alloc) | ❌ (10k arr/fr) | **FAIL** (1/6 compliant) |
| **Offscreen / Double Buffer** | ❌ (Direct) | ❌ (Direct) | ❌ (Direct) | ❌ (Direct) | ✅ (Offscreen) | ❌ (Direct) | **FAIL** (1/6 compliant) |
| **`astro:before-swap` Teardown** | ✅ ({once:true}) | ✅ ({once:true}) | ✅ ({once:true}) | ✅ ({once:true}) | ✅ ({once:true}) | ✅ ({once:true}) | **PASS** (6/6 compliant) |
| **AudioContext Clean Close** | ✅ (Closed) | ✅ (Closed) | N/A | ✅ (Closed) | N/A | N/A | **PASS** (3/3 audio compliant) |
| **Algorithmic Authenticity** | ✅ (Feigenbaum) | ⚠️ (RK2 vs RK4) | ✅ (IFS Matrix) | ✅ (L-System) | ✅ (Gray-Scott) | ❌ (Fake Lloyd) | **PARTIAL** (4/6 compliant) |

---

## 4. Prioritized Remediation Roadmap

### Priority 1: Algorithmic Correctness & Stability (Crash/Divergence Prevention)
1. **Implement Halvorsen Attractor**: Add Halvorsen preset to `StrangeAttractorsCanvas.astro` with parameters $a=1.89$, appropriate scale, and center offset.
2. **Upgrade Attractor Solver to RK4**: Replace the RK2 midpoint step in `StrangeAttractorsCanvas.astro:453-466` with standard 4th-order Runge-Kutta equations ($k_1, k_2, k_3, k_4$).
3. **Bound Bifurcation Drag-Zoom**: Clamp $r \in [1.0, 4.0]$ in `BifurcationChaosCanvas.astro:284-287` to eliminate divergence to `NaN`.
4. **Implement True Lloyd Centroid Relaxation**: Replace velocity halving in `DelaunayVoronoiCanvas.astro:305-311` with authentic Voronoi polygon clipping and polygon center-of-mass convergence.
5. **Delaunay Degeneracy Guard**: Reject or jitter duplicate generator sites in `DelaunayVoronoiCanvas.astro:203-213` to prevent infinite circumcircles ($rSq = \infty$).

### Priority 2: Memory & Zero-Jank Invariant Compliance (Performance)
1. **Static Idle Bypass for Bifurcation**: Introduce a dirty flag in `BifurcationChaosCanvas.astro`. Do not loop `requestAnimationFrame` when the canvas is idle; render once upon zoom, preset change, or resize.
2. **Convert Attractor Particles to Float32Array**: Store attractor coordinates in a flat `Float32Array(particleCount * 4)`. Inline derivative evaluations to eliminate 4,800 tuple allocations/frame.
3. **Barnsley Fern ImageData Buffering**: Replace `ctx.fillRect()` loop in `BarnsleyFernCanvas.astro:287` with direct writes to `Uint32Array` over `ImageData`, and pause RAF when saturation is reached.
4. **Pre-allocate L-System Turtle Stack**: Replace `Turtle[]` push/pop in `LSystemFloraCanvas.astro:389` with pre-allocated `Float32Array` buffers indexed by an integer pointer.
5. **Batch Voronoi Dual Edge Stroking**: Replace the $O(T^2)$ array-allocating search and per-edge `ctx.stroke()` in `DelaunayVoronoiCanvas.astro:340-354` with a shared edge map and a single batched `ctx.stroke()`.
6. **Zero-Copy Double Buffering in ReactionDiffusion**: Replace `u.set(nextU)` with pointer swapping `[u, nextU] = [nextU, u]`.

### Priority 3: Audio DSP & 3D Projection Polish
1. **Camera Near-Plane Clipping**: In `StrangeAttractorsCanvas.astro:490`, clamp $z_2 > -550$ before computing `perspective = 600 / (600 + z2)` to prevent inverted perspective rendering.
2. **Wind Audio Edge Trigger**: Add an edge-detect boolean flag in `LSystemFloraCanvas.astro:404` to fire exactly one chime per wind oscillation peak.
3. **Scope Fix for Bifurcation Audio**: Co-locate `audioCtx`, `synthOscs`, and `synthGains` or reset oscillator arrays in `initAudio()` in `BifurcationChaosCanvas.astro`.

---

## 5. Machine-Verifiable Proof & Test Verification

Existing test suites confirm base lifecycle teardown registration across all Scope 4 files:

```bash
$ node tests/verify-sandbox-lifecycle-teardown.mjs
🧪 Verifying Sandbox Lifecycle & Repeat-Visit Teardown Across All 32 Sandboxes...
  ✓ Verified BarnsleyFernCanvas.astro: Clean per-visit lifecycle teardown isolated
  ✓ Verified BifurcationChaosCanvas.astro: Clean per-visit lifecycle teardown isolated
  ✓ Verified DelaunayVoronoiCanvas.astro: Clean per-visit lifecycle teardown isolated
  ✓ Verified LSystemFloraCanvas.astro: Clean per-visit lifecycle teardown isolated
  ✓ Verified ReactionDiffusionCanvas.astro: Clean per-visit lifecycle teardown isolated
  ✓ Verified StrangeAttractorsCanvas.astro: Clean per-visit lifecycle teardown isolated
✅ [PASSED] All 32 sandboxes + 2 helper components 100% verified for repeat-visit teardown registration.

$ node tests/cruel-sandbox-ast-auditor.mjs
🧪 [CRUEL TEST 4]: Running Stern AST & Lifecycle Teardown Audit Across All 32 Sandboxes...
  ✓ Audited BarnsleyFernCanvas.astro: Zero memory leak invariants & bilingual compliance verified
  ✓ Audited BifurcationChaosCanvas.astro: Zero memory leak invariants & bilingual compliance verified
  ✓ Audited DelaunayVoronoiCanvas.astro: Zero memory leak invariants & bilingual compliance verified
  ✓ Audited LSystemFloraCanvas.astro: Zero memory leak invariants & bilingual compliance verified
  ✓ Audited ReactionDiffusionCanvas.astro: Zero memory leak invariants & bilingual compliance verified
  ✓ Audited StrangeAttractorsCanvas.astro: Zero memory leak invariants & bilingual compliance verified
✅ [CRUEL TEST 4 PASSED]: 32/32 Sandboxes 100% Compliant with Zero-Jank & Teardown Protocol.
```
*Note: While AST checks pass (listeners exist and AudioContexts close), algorithmic depth, heap allocations, and zero-jank invariants reveal substantial internal technical debt as detailed above.*
