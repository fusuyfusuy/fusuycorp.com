# Deep Architectural & Performance Audit: Automata Sandboxes Subsystem (Scope 2)

**Subsystem**: Computational Experiments — Automata Sandboxes  
**Scope**:
- `src/components/sandboxes/AutomataCanvas.astro` (Conway, Lenia, Brian's Brain, Turmites, Wireworld, Cyclic)
- `src/components/sandboxes/LangtonsAntCanvas.astro`
- `src/components/sandboxes/Rule110AutomataCanvas.astro`
- `src/components/sandboxes/AbelianSandpileCanvas.astro`
- `src/components/sandboxes/SmoothLifeCanvas.astro`
- `src/components/sandboxes/PhysarumCanvas.astro`

**Auditor**: Scope 2 Auditor (Automata Sandboxes)  
**Date**: September 2026  
**Composite Calibrated Score**: **8.6 / 10.0 (Minor)**  
**Standardized Band**: **8.5 – 9.4 (Minor)**

---

## Executive Summary

The Automata Sandboxes subsystem on `yusufakcakaya.com` comprises six high-fidelity computational simulations spanning classic discrete cellular automata (Conway B/S, Wolfram Rule 110, Brian's Brain, Wireworld, Cyclic, Turmites, Langton's Ant), self-organized criticality (Abelian Sandpile), continuous partial-differential soliton dynamics (Bert Chan's Lenia and Stephan Rafler's SmoothLife), and agent-based emergent bio-networks (Jeff Jones' Physarum Polycephalum).

Across all six engines, mathematical modeling is rigorously grounded in peer-reviewed literature, featuring rich interactive HUDs, parameter tweaking, preset vaults, and WebAudio sonification. **Lifecycle teardown is exemplary (9.6/10)**: all six sandboxes register `astro:before-swap` inside their `init()` routines with `{ once: true }`, cleanly terminating animation loops, detaching window listeners, and closing WebAudio contexts upon client-side ViewTransitions navigation.

However, the audit uncovers **critical memory allocation anomalies** in `Rule110AutomataCanvas.astro` (allocating 120–240 `Uint8Array` buffers and executing O(N) array shifts per second) and `AutomataCanvas.astro` (allocating thousands of dynamic HSL template strings and invoking individual `ctx.fillRect()` calls every frame instead of blitting via `ImageData`). Additionally, `SmoothLifeCanvas.astro` executes brute-force spatial convolutions on the main thread (~8.7 million lookups/frame), `AbelianSandpileCanvas.astro` incurs 50 buffer copies per frame, Rule 110's "Ether Filter" is an aesthetic parity heuristic rather than an algebraic background cancellation filter, and resizing the window in Rule 110 destroys simulation history.

---

## Standardized Scoring Calibration Matrix

| Dimension | Weight | Score | Status | Key Justification |
| :--- | :---: | :---: | :---: | :--- |
| **1. Discrete & Continuous Solvers** | 30% | **8.8 / 10** | Minor | Faithful mathematical implementations across 11 discrete & continuous CA regimes. Cosmetic glider filtering in Rule 110, strict B-first notation parser, and Physarum repellant acting as trail eraser rather than active negative chemo-emitter. |
| **2. Memory & Zero-Jank Invariants** | 30% | **7.6 / 10** | Moderate | Excellent baseline TypedArray usage. Hampered by high-frequency GC churn in `Rule110` (2x `Uint8Array` per row + `shift()`), cell-by-cell `fillRect` and HSL string allocations in `AutomataCanvas`, and 50 `.set()` buffer copies/frame in Sandpile. |
| **3. Lifecycle & Teardown Protocol** | 25% | **9.6 / 10** | Exemplary | Flawless repeat-visit teardown isolation: `astro:before-swap` inside `init()`, RAF cancellation, comprehensive listener removal (resize, keydown, mouse, touch), and safe WebAudio `.close()` cleanup. |
| **4. Interactive Controls & Sizing** | 15% | **8.4 / 10** | Moderate | Rich curated rule catalogs, multi-regime Plus Mode switching, and parameter sliders. Rule 110 wipes history on resize; SmoothLife CPU convolution induces frame drops; High-DPI (`devicePixelRatio`) scaling absent across all canvases. |
| **Composite Calibrated Score** | **100%** | **8.6 / 10** | **Minor** | Robust, mathematically elegant, and lifecycle-safe subsystem requiring targeted memory-buffer and rendering optimizations. |

---

## Detailed Findings by Objective

### Objective 1: Discrete & Continuous Solvers

#### 1.1 Conway B/S Rule Parser & Moore CA Regimes
- **Target File**: [`src/components/sandboxes/AutomataCanvas.astro`](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/AutomataCanvas.astro#L456-L462)
- **Status**: **Robust with Syntax Restriction**
- **Analysis**:
  - The B/S parser uses regex:
    ```typescript
    const match = str.toUpperCase().match(/B([0-8]*)\/S([0-8]*)/);
    ```
  - While this handles standard Conway notation (`B3/S23`, `B36/S23`), it strictly rejects Golly/Life32 standard notation (`S23/B3` or `23/3`). If a user inputs standard Golly format, `match` evaluates to null, silently preserving previous custom rules without user notification.
  - In [`stepStandard()`](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/AutomataCanvas.astro#L520-L580), live evaluation relies on `customSurvive.includes(n)` and `customBirth.includes(n)`. While functional for small arrays ($N \le 9$), representing the rule as bitmasks (`(birthMask >> n) & 1`) would allow branchless evaluation.
  - The 8 pre-configured Moore rules (`conway`, `highlife`, `seeds`, `daynight`, `mazectric`, `life-without-death`, `morley`, `diamoeba`) are 100% faithful to the LifeWiki catalog.

#### 1.2 Continuous Lenia Soliton Solver & Numerical Stability
- **Target File**: [`src/components/sandboxes/AutomataCanvas.astro`](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/AutomataCanvas.astro#L764-L807)
- **Status**: **Mathematically Sound & Unconditionally Bounded**
- **Analysis**:
  - Implements Bert Chan's continuous cellular automaton using an annular Gaussian convolution kernel:
    $$K(r) = \exp\left(-\left(\frac{r/R - 0.5}{0.15}\right)^2\right), \quad R = 10$$
  - To maintain interactive frame rates without a WebGL compute shader or 2D FFT library, the spatial loop subsamples coordinates with stride $dr, dc \in \{-10, -8, \dots, 8, 10\}$ (121 kernel sample points per grid cell).
  - Growth function $G(u) = 2 \cdot \exp\left(-\frac{(u - \mu)^2}{2\sigma^2}\right) - 1$ maps potential $u \in [0, 1]$ to $[-1, 1]$ with $\mu = 0.15$, $\sigma = 0.035$.
  - Forward Euler integration step $\Delta t = 0.15$ updates the continuous field:
    ```typescript
    const nextVal = Math.min(1.0, Math.max(0.0, currentVal + LENIA_DT * growth));
    ```
  - **Numerical Stability**: Because $G(u) \in [-1, 1]$ and values are clamped strictly to $[0.0, 1.0]$, the differential field is unconditionally stable against catastrophic numerical divergence (energy blowup / NaN propagation).

#### 1.3 Stephan Rafler's SmoothLife Integration Step
- **Target File**: [`src/components/sandboxes/SmoothLifeCanvas.astro`](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/SmoothLifeCanvas.astro#L166-L185), [`#L282-L320`](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/SmoothLifeCanvas.astro#L282-L320)
- **Status**: **Accurate but Computationally Saturated**
- **Analysis**:
  - Continuous generalization of Conway's Game of Life utilizing smooth sigmoid transition functions $\sigma_1$, $\sigma_2$, and survival/birth mapping $S(n, m)$ with outer radius $r_a = 12.0$ and inner radius $r_i = 4.0$.
  - **Lattice vs. Continuous Normalization Mismatch**: In lines 284–285, `areaInner = Math.PI * ri * ri` ($\approx 50.265$) and `areaOuter = Math.PI * (ra * ra - ri * ri)` ($\approx 402.12$). However, the discrete pixel lattice contains exactly 49 points for $d^2 \le r_i^2$ and 403 points for $r_i^2 < d^2 \le r_a^2$. Normalizing by the continuous circle area introduces a static gain error ($\approx 2.5\%$).
  - **Computational Bottleneck**: On a $160 \times 120$ grid, iterating over a $25 \times 25$ bounding box ($d \le 12$) executes $\approx 8.68 \times 10^6$ inner-loop sample checks per frame. On mid-range devices, this brute-force CPU convolution exceeds the 16.6ms frame budget, dropping frame rates below 30 FPS.

#### 1.4 Langton's Ant Highway & Turmites Formulation
- **Target Files**:
  - [`src/components/sandboxes/LangtonsAntCanvas.astro`](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/LangtonsAntCanvas.astro#L257-L284)
  - [`src/components/sandboxes/AutomataCanvas.astro`](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/AutomataCanvas.astro#L729-L761)
- **Status**: **Exemplary**
- **Analysis**:
  - In `LangtonsAntCanvas.astro`, state transitions follow the string rule modulo length ($R \to +1 \pmod 4$, $L \to +3 \pmod 4$). The classic "RL" rule exhibits spontaneous symmetry breaking and reliably forms the 104-step diagonal highway after $\sim 10,000$ steps.
  - Boundary conditions wrap toroidally (`(y + dy + GRID_SIZE) % GRID_SIZE`), which causes the emergent highway to eventually wrap around and self-collide, triggering secondary chaotic scattering as expected on a finite torus.
  - Multi-agent Turmites in `AutomataCanvas.astro` generalize this with relative turns ('R', 'L', 'U') across an 8-state color pallet.

#### 1.5 Rule 110 Glider Filter ("Ether Filter")
- **Target File**: [`src/components/sandboxes/Rule110AutomataCanvas.astro`](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/Rule110AutomataCanvas.astro#L206-L231), [`#L352-L355`](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/Rule110AutomataCanvas.astro#L352-L355)
- **Status**: **Algorithmic Defect (Cosmetic Heuristic)**
- **Analysis**:
  - Discrete evolution correctly implements Wolfram's 1D cellular bitmask:
    ```typescript
    const neighborhood = (left << 2) | (self << 1) | right;
    const bit = (ruleNum >> neighborhood) & 1;
    ```
  - However, the "Ether Filter" feature is marketed as isolating localized glider particles against the periodic background. In the code:
    ```typescript
    if (etherFilter) {
      ctx.fillStyle = (c + r) % 4 === 0 ? '#00f0ff' : '#ff2a85';
    }
    ```
  - This is merely an alternating 4-cell checkerboard color shift! In Cook's (2004) universality proof, Rule 110 "ether" is a 14-cell spatial by 7-step temporal tiling ($P = 14, T = 7$). A true glider filter performs XOR phase cancellation against the 14-cell background pattern. The current implementation is purely decorative.

#### 1.6 Abelian Sandpile Avalanche & Open Dissipative Sink
- **Target File**: [`src/components/sandboxes/AbelianSandpileCanvas.astro`](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/AbelianSandpileCanvas.astro#L196-L227)
- **Status**: **Exemplary Mathematics**
- **Analysis**:
  - Implements the Bak-Tang-Wiesenfeld (BTW) model of self-organized criticality (SOC).
  - Unstable nodes ($z(x, y) \ge 4$) distribute $q = \lfloor z/4 \rfloor$ grains to 4 orthogonal neighbors.
  - Perimeter boundary cells discard toppled grains off-grid (`if (x > 0) ...`), establishing an open dissipative Dirichlet boundary (sink). This allows the system to shed energy and converge to its canonical critical attractor.

#### 1.7 Physarum Mold Trail Deposition & Chemorepulsion
- **Target File**: [`src/components/sandboxes/PhysarumCanvas.astro`](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/PhysarumCanvas.astro#L199-L256)
- **Status**: **Minor Domain Discrepancy**
- **Analysis**:
  - Implements Jeff Jones' (2010) multi-agent transport network with 30,000 agents navigating chemo-attractant trails via 3-point sensory probing (forward, left $-\theta$, right $+\theta$).
  - Boundary walls return $-1$ in `sense()`, preventing agents from sticking to edges.
  - Diffusion uses a $3 \times 3$ box blur with evaporation factor $0.85 \le \lambda \le 0.99$. Because $\lambda < 1.0$, the discrete diffusion PDE is unconditionally stable against numeric overflow.
  - **Repellant Interaction Discrepancy**: Clicking "Repellant" sets trail cells to `0` ([line 270](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/PhysarumCanvas.astro#L270)). In the model, empty space is also `0`. Consequently, "Repellant" acts as an **eraser** rather than an active chemorepellent. To actively repel agents, the trail value should be negative (e.g., $-5.0$), which would cause agents to steer away from the marked zone.

---

### Objective 2: Memory & Zero-Jank Invariants

#### 2.1 Critical Memory Churn in Rule 110 Automata
- **Target File**: [`src/components/sandboxes/Rule110AutomataCanvas.astro`](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/Rule110AutomataCanvas.astro#L206-L225)
- **Severity**: **Moderate (High GC Pressure)**
- **Analysis**:
  - In `generateNextRow()`, every single row generation allocates:
    1. `const next = new Uint8Array(cols);` (Line 207)
    2. `gridHistory.push(new Uint8Array(currentRow));` (Line 222 — redundant clone)
    3. `gridHistory.shift();` (Line 224 — O(N) array reallocation on an array of typed arrays)
  - At the maximum speed of 120 rows/second, this allocates **240 TypedArray objects per second** and invokes `shift()` 120 times/second on the main UI thread.
  - **Remediation**: Allocate a single flat circular ring buffer `const history = new Uint8Array(rows * cols)` with a rolling head pointer `headIndex = (headIndex + 1) % rows`. This eliminates 100% of object allocations and array shifting.

#### 2.2 Micro-Jank: Canvas fillRect & String Allocations in AutomataCanvas
- **Target File**: [`src/components/sandboxes/AutomataCanvas.astro`](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/AutomataCanvas.astro#L843-L950)
- **Severity**: **Minor**
- **Analysis**:
  - Unlike `LangtonsAntCanvas`, `AbelianSandpileCanvas`, and `PhysarumCanvas` (which write pixel data into a pre-allocated `ImageData.data` Uint8ClampedArray and execute a single `drawImage` blit), `AutomataCanvas` renders both standard and Lenia modes by iterating over all cells and calling `ctx.fillRect(px, py, pw, ph)`.
  - In addition, it synthesizes dynamic HSL strings inside the loop:
    ```typescript
    ctx.fillStyle = `hsl(${hue}, 90%, 60%)`; // Line 935
    ctx.fillStyle = `hsl(${hue}, 100%, ${lightness}%)`; // Line 850
    ```
  - For a grid of 5,000 active cells, this generates 5,000 short-lived strings and 5,000 canvas 2D state changes per frame (at 25–60 FPS), causing unnecessary garbage collection spikes.

#### 2.3 Buffer Copying Overhead in Abelian Sandpile
- **Target File**: [`src/components/sandboxes/AbelianSandpileCanvas.astro`](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/AbelianSandpileCanvas.astro#L197), [`#L218`](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/AbelianSandpileCanvas.astro#L218)
- **Severity**: **Minor**
- **Analysis**:
  - In `step()`, the simulation executes:
    ```typescript
    nextGrid.set(grid);
    // ... toppling loop ...
    grid.set(nextGrid);
    ```
  - At 25 sub-steps per frame, this performs **50 full memory copies** of a $180 \times 180$ Int32Array (129.6 KB each) per frame ($\approx 6.48\text{ MB/frame}$, or $388\text{ MB/s}$ of main memory bandwidth).
  - While L2/L3 cache absorbs this on desktop, mobile devices experience thermal throttles. Pointer swapping combined with differential node toppling or active queue tracking would reduce memory bandwidth by over 90%.

#### 2.4 Unthrottled 60Hz DOM Text Updates
- **Target Files**:
  - `src/components/sandboxes/LangtonsAntCanvas.astro` (Line 339: `stepCounter.textContent = totalSteps.toLocaleString()`)
  - `src/components/sandboxes/AbelianSandpileCanvas.astro` (Line 305: `toppleCounter.textContent = totalTopples.toLocaleString()`)
- **Severity**: **Minor**
- **Analysis**:
  - Updating DOM `textContent` with formatted string conversions (`.toLocaleString()`) on every animation frame triggers style recalculation and string garbage.
  - In contrast, `PhysarumCanvas.astro` ([lines 304–308](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/PhysarumCanvas.astro#L304-L308)) correctly throttles counter updates to once every 1,000ms.

---

### Objective 3: Lifecycle & ViewTransitions Teardown

#### 3.1 Astro ViewTransitions Per-Visit Isolation
- **Target Files**: All 6 components
- **Status**: **100% Compliant (Exemplary)**
- **Verification Proof**:
  - All 6 components register their teardown handler strictly **inside** their respective `init()` function:
    - `AutomataCanvas.astro`: [Line 1627](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/AutomataCanvas.astro#L1627)
    - `LangtonsAntCanvas.astro`: [Line 354](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/LangtonsAntCanvas.astro#L354)
    - `Rule110AutomataCanvas.astro`: [Line 381](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/Rule110AutomataCanvas.astro#L381)
    - `AbelianSandpileCanvas.astro`: [Line 320](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/AbelianSandpileCanvas.astro#L320)
    - `SmoothLifeCanvas.astro`: [Line 391](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/SmoothLifeCanvas.astro#L391)
    - `PhysarumCanvas.astro`: [Line 349](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/PhysarumCanvas.astro#L349)
  - When a user navigates between routes, the listener executes once, tears down resources, and detaches itself. Upon returning, `astro:page-load` invokes `init()`, cleanly re-registering `astro:before-swap` for the new lifecycle.
  - Automated verification via `node tests/verify-sandbox-lifecycle-teardown.mjs` exits 0 with all 32 sandboxes passing.

#### 3.2 Animation Frame & Timer Cancellation
- **Target Files**: All 6 components
- **Status**: **Exemplary**
- **Analysis**:
  - Module-scoped `rafId` variables are tracked across all engines.
  - At the beginning of each `init()` call, existing animation frames and timers are checked and cancelled (`if (rafId !== null) cancelAnimationFrame(rafId)`), guarding against double-initialization edge cases.

#### 3.3 Event Listener Detachment & WebAudio Cleanup
- **Target Files**: All 6 components
- **Status**: **Exemplary**
- **Analysis**:
  - Window listeners (`resize`, `keydown`, `mousemove`, `mouseup`, `touchend`) are held in typed function references (`onResize`, `onMouseMove`, `onMouseUp`, `onTouchEnd`, `onKeyDown`) and explicitly removed via `window.removeEventListener()` during teardown.
  - In `AutomataCanvas.astro` ([lines 1620–1625](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/AutomataCanvas.astro#L1620-L1625)) and `Rule110AutomataCanvas.astro` ([lines 372–375](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/Rule110AutomataCanvas.astro#L372-L375)), WebAudio contexts are properly closed with error-catching promises:
    ```typescript
    if (audioCtx) {
      audioCtx.close().catch(() => {});
      audioCtx = null;
    }
    ```

---

### Objective 4: Interactive Controls & Performance

#### 4.1 Preset Switching & Curated Stamp Libraries
- **Target Files**: All 6 components
- **Status**: **Exemplary**
- **Analysis**:
  - `AutomataCanvas.astro` offers an unmatched 22 pre-configured patterns across 6 regimes:
    - Standard Moore: Gosper Glider Gun, Simkin Glider Gun, Replicator, Pulsar, Spaceship (LWSS), Acorn, Pentadecathlon.
    - Continuous Lenia: Orbium Soliton, Tetrium, Smooth Wave.
    - Brian's Brain: Spiral Rotor, Axon Wavefront, Pacemaker.
    - Wireworld: Clock Generator (perimeter 16), Diode, 1-bit Full Adder.
    - Cyclic: Demon Swirl, Biomes, Archimedean Vortex.
    - Turmites: Highway, Labyrinth, Chaos.
  - Preset transitions cleanly reset generation counters, clear stale trails, and switch active HUD panels.

#### 4.2 State Preservation on Canvas Resize
- **Target Files**: All 6 components
- **Status**: **Mixed (1 Defect, 5 Compliant)**
- **Analysis**:
  - **`AutomataCanvas.astro` (Exemplary)**: In [`resize()`](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/AutomataCanvas.astro#L485-L498), the engine performs a 2D block-copy of both the discrete `grid` and continuous `leniaField` from `[0..min(rows, oldRows)]` and `[0..min(cols, oldCols)]`. Resizing the browser preserves the active simulation without clearing state!
  - **`LangtonsAntCanvas`, `AbelianSandpile`, `SmoothLife`, `Physarum` (Exemplary)**: Simulation dimensions are decoupled from the canvas display size ($240\times 240$, $180\times 180$, $160\times 120$, $320\times 220$). Window resize adjusts canvas viewport dimensions and scales offscreen blits without wiping simulation state.
  - **`Rule110AutomataCanvas.astro` (Defect)**: In [`resize()`](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/Rule110AutomataCanvas.astro#L148-L155), resizing the canvas invokes `reset()`, immediately destroying the entire waterfall generation history.

#### 4.3 High-DPI (Retina / devicePixelRatio) Rendering
- **Target Files**: All 6 components
- **Status**: **Missing High-DPI Canvas Scaling**
- **Analysis**:
  - All 6 sandboxes configure canvas dimensions directly using CSS bounding box integers:
    ```typescript
    canvas.width = rect.width;
    canvas.height = rect.height;
    ```
  - While discrete automata rendered with `ctx.imageSmoothingEnabled = false` achieve an authentic retro pixel aesthetic, continuous simulations (`SmoothLife`, `Lenia`, `Physarum`) and vector overlays (ant heads, HUD crosshairs) appear slightly fuzzy on modern Retina (DPR 2x/3x) screens.
  - Multiplying canvas dimensions by `window.devicePixelRatio` and scaling the rendering context by `dpr` would achieve crystal-clear visual parity across all displays.

---

## Prioritized Recommendations

### Priority 1: High-Frequency Memory & State Preservation Fixes (P1)
1. **Rule 110 Circular Ring Buffer**:
   - Refactor `gridHistory` in `Rule110AutomataCanvas.astro` from an array of `Uint8Array` objects to a single pre-allocated flat buffer `new Uint8Array(rows * cols)` with a modulo write pointer. Eliminate `gridHistory.shift()` and `new Uint8Array` allocations in `generateNextRow()`.
2. **Rule 110 Non-Destructive Resize**:
   - In `Rule110AutomataCanvas.astro` line 154, preserve existing rows on resize rather than calling `reset()`.
3. **AutomataCanvas ImageData Blitting**:
   - Refactor `AutomataCanvas.astro`'s render pass to use an offscreen `ImageData` buffer for standard and Lenia modes instead of cell-by-cell `ctx.fillRect()` and dynamic HSL template strings.

### Priority 2: Algorithmic Rigor & PDE Improvements (P2)
4. **Physarum Negative Chemorepellant**:
   - Update `PhysarumCanvas.astro` click action for `repel` to write $-5.0$ into `trailMap` rather than $0$. Update `diffuseAndEvaporate()` and `sense()` to handle signed trail dynamics so agents actively flee marked zones.
5. **Rule 110 Mathematical Glider Filter**:
   - Replace the cosmetic `(c + r) % 4` coloring in `Rule110AutomataCanvas.astro` with an authentic 14-cell spatial by 7-step temporal periodic background XOR mask.
6. **SmoothLife Discrete Weight Normalization**:
   - In `SmoothLifeCanvas.astro`, pre-compute discrete kernel weight sums (`kernelSumInner` = 49, `kernelSumOuter` = 403) rather than using continuous disk areas ($\pi r^2$). Consider reducing grid to $120 \times 90$ or subsampling with stride 2 to restore 60 FPS on CPU.
7. **Abelian Sandpile Buffer Swapping**:
   - In `AbelianSandpileCanvas.astro`, replace dual `nextGrid.set(grid)` copies with double-buffering pointer swaps.

### Priority 3: UI/UX & High-DPI Polish (P3)
8. **Conway B/S Notation Parser Flexibility**:
   - Expand `parseBsRule()` in `AutomataCanvas.astro` to accept Golly `S23/B3` and `23/3` formats alongside `B3/S23`.
9. **Retina Display Support**:
   - Integrate `window.devicePixelRatio || 1` canvas scaling across all 6 sandboxes with appropriate context scaling.
10. **Throttle HUD Counter Text Updates**:
    - Throttle DOM `.textContent` updates in `LangtonsAntCanvas` and `AbelianSandpileCanvas` to $\approx 10\text{ Hz}$ (every 100ms) to eliminate main-thread layout thrashing.
