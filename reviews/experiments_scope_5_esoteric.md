# Deep Architectural & Mathematical Audit: Esoteric & Computational Sandboxes Subsystem (Scope 5)

**Scope**: 
- `src/components/sandboxes/BefungeVmCanvas.astro`
- `src/components/sandboxes/PoincareHyperbolicCanvas.astro`
- `src/components/sandboxes/QuantumWalkCanvas.astro`
- `src/components/sandboxes/ModemTelecomCanvas.astro`
- `src/components/sandboxes/AsciiCamRaycaster.astro`
- `src/components/sandboxes/SdfRaymarcherCanvas.astro`
- `src/components/sandboxes/VictoryProoferCanvas.astro`

**Auditor**: Scope 5 Auditor (Esoteric & Computational Sandboxes)  
**Date**: September 2026  
**Health Score**: **7.5 / 10.0 (Moderate)**  
**Standardized Band**: **7.0 – 8.4 (Moderate)**  

---

## 1. Executive Summary

Scope 5 encompasses the esoteric, non-Euclidean, quantum, telecommunication, and cryptographic computational sandboxes of `yusufakcakaya.com`. These components showcase ambitious technical breadth: a 2D self-modifying Befunge-93 virtual machine, Möbius automorphism Poincaré disk tilings, unitary 1D Hadamard quantum walk evolutions, analog V.8/V.34 modem DSP synthesis, WebGL signed distance field (SDF) sphere tracing, and client-side RFC 2104 HMAC-SHA256 proof-of-victory verification.

While `VictoryProoferCanvas` and `SdfRaymarcherCanvas` boast mathematically pristine core cryptographic and sphere-tracing algorithms, our comprehensive audit revealed **severe mathematical bugs, lifecycle race conditions, and repository invariant violations** across several components:
1. **Critical Hardware Stream Leak (Camera)**: `AsciiCamRaycaster.astro` exhibits an asynchronous race condition during `getUserMedia()` initialization; navigating away during permission acquisition permanently abandons an active camera track with the green recording LED active.
2. **GPU Context & Shader Leaks**: `SdfRaymarcherCanvas.astro` fails to dispose of WebGL shaders, programs, buffers, or trigger `WEBGL_lose_context` upon `astro:before-swap`, risking GPU context exhaustion (limit 8–16 contexts) upon repeat client navigations.
3. **Flawed Hyperbolic Geometry & Exponential Call Explosion**: `PoincareHyperbolicCanvas.astro` contains a copy-paste variable error in `computePolygonRadius` (`sinPiP` assigned `sin(PI/q)`), swapped distance terms, and branches via Euclidean vector addition (`cAdd`) rather than hyperbolic transformations, alongside an unconstrained $O(p^d)$ recursion ($8^5 = 32,768$ calls/frame) at depth 5.
4. **Broken Befunge Interpreter & Factorial Crash**: `BefungeVmCanvas.astro` completely omits implementation for standard I/O opcodes `&` (read int) and `~` (read char), breaking the preloaded Cartridge 04 (`factorial`) on step 1.
5. **Simulated State Drift & Broken UI Hooks**: `QuantumWalkCanvas.astro` never computes or updates the `quantum-norm-val` DOM metric (hardcoded "1.0000"), leaves the Classical coin selector mapped to the Identity operator, and omits frontmatter-promised decoherence/phase controls.
6. **Zero-Jank Invariant Violations**: Despite the strict `AGENTS.md` invariant mandating raw TypedArrays (`Float32Array`), multiple sandboxes (`QuantumWalk`, `Poincare`, `VictoryProofer`) allocate hundreds of JS objects per animation frame inside hot loops.

---

## 2. Standardized Scoring Calibration Breakdown

| Dimension | Weight | Score | Status | Justification |
| :--- | :---: | :---: | :---: | :--- |
| **1. Domain Logic & Mathematics** | 30% | **7.2 / 10** | Moderate | Exact HMAC-SHA256 and IQ tetrahedral SDF normal estimation, but compromised by Befunge-93 missing input opcodes (`&`, `~`), invalid hyperbolic radius derivation & Euclidean tiling additions in Poincaré, and Quantum Walk classical coin failure. |
| **2. Memory, Leaks & Lifecycle** | 30% | **7.0 / 10** | Moderate | Teardown is registered inside `init()` (fixing top-level unbinding), but suffers from async camera stream acquisition leaks in `AsciiCam`, complete omission of WebGL GPU resource deallocation in `SdfRaymarcher`, and uncancelled `setTimeout` timers in `ModemTelecom`. |
| **3. Controls, Errors & Fallbacks** | 20% | **8.0 / 10** | Moderate | Interactive sliders are intuitive, but use blocking `alert()`/`prompt()` dialogs, lack WebGL failure fallbacks, omit unhandled promise rejection handlers on clipboard APIs, and fail to constrain $1/p + 1/q < 1/2$. |
| **4. Invariant Compliance (Zero-Jank)** | 20% | **8.2 / 10** | Moderate | 60 FPS animation loops maintained, but `Float32Array` typed arrays are abandoned in `QuantumWalk` (201 objects/step), `Poincare` (all vertices), and `VictoryProofer` (confetti particles). |
| **Composite Calibrated Score** | **100%** | **7.5 / 10** | **Moderate** | Functional interactive artifacts with critical mathematical and lifecycle patches required before production hardening. |

---

## 3. Detailed Component Audits

### 3.1 `src/components/sandboxes/BefungeVmCanvas.astro`
- **Domain Logic & Correctness**:
  - **Missing Befunge-93 Opcodes (`&` and `~`)** ([Lines 250–378](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/BefungeVmCanvas.astro#L250-L378)): The interpreter implements arithmetic, stack, and directional instructions, but completely lacks `&` (input numeric value) and `~` (input ASCII character). In Cartridge 04 (`factorial`, [Line 159](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/BefungeVmCanvas.astro#L159)), the program begins with `&>:1-:v v *_$.@`. Because `&` is unhandled, it falls through as a no-op, popping an empty stack (`0`), decrementing to `-1`, and failing immediately.
  - **Division & Modulo by Zero** ([Lines 298–308](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/BefungeVmCanvas.astro#L298-L308)): Handled defensively by returning 0 on `a === 0`, adhering to standard pragmatic interpreter behavior.
  - **Toroidal Wrapping**: Correctly implements periodic boundary wrapping for 80×25 coordinates: `(ipX + dirX + COLS) % COLS` and `(ipY + dirY + ROWS) % ROWS`.
  - **Memory Leaks in STDOUT** ([Line 336](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/BefungeVmCanvas.astro#L336), [Line 342](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/BefungeVmCanvas.astro#L342)): String concatenation `stdout += ...` grows unbounded during long-running high-frequency programs (up to 600 Hz), never clearing except on cartridge reload.
- **Audio DSP & Teardown**:
  - **Oscillator Flooding** ([Lines 201–215](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/BefungeVmCanvas.astro#L201-L215)): At 600 Hz clock speed, `playTickSound()` can instantiate and schedule up to 600 `OscillatorNode` and `GainNode` instances per second. This causes audio buffer contention and CPU starvation.
  - **Teardown**: Properly closes `audioCtx` and cancels `rafId` in `cleanup` ([Lines 553–560](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/BefungeVmCanvas.astro#L553-L560)).
- **Interactive Controls & Invariants**:
  - **Blocking UI Dialog** ([Line 458](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/BefungeVmCanvas.astro#L458)): Clicking a matrix cell invokes `window.prompt()`, blocking the main execution thread and pausing animations.
  - **Invariant Breach**: Uses standard JavaScript arrays `string[][]` and `number[]` instead of contiguous typed buffers (`Uint8Array` for the 80×25 grid and `Int32Array` for the stack).

---

### 3.2 `src/components/sandboxes/PoincareHyperbolicCanvas.astro`
- **Domain Logic & Hyperbolic Geometry**:
  - **Flawed Hyperbolic Incircle Radius Derivation** ([Lines 210–220](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/PoincareHyperbolicCanvas.astro#L210-L220)):
    ```typescript
    const cosPiP = Math.cos(Math.PI / p);
    const sinPiP = Math.sin(Math.PI / q); // BUG: Uses q instead of p!
    const sinPiQ = Math.sin(Math.PI / q);
    const cosPiQ = Math.cos(Math.PI / q);
    ...
    const dist = Math.sqrt(Math.max(0.001, (cosPiP - sinPiQ) / (cosPiP + sinPiQ)));
    ```
    Line 212 erroneously computes `Math.sin(Math.PI / q)` for `sinPiP`. Furthermore, the hyperbolic trigonometry for the Poincaré disk distance from center to vertex of regular $\{p, q\}$ tiling is:
    $$r_E = \sqrt{\frac{\cos(\pi/q) - \sin(\pi/p)}{\cos(\pi/q) + \sin(\pi/p)}}$$
    The code inverts and scrambles the terms (`cosPiP - sinPiQ`), producing distorted initial polygons. Dead variables `numer` and `denom` ([Lines 216–217](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/PoincareHyperbolicCanvas.astro#L216-L217)) indicate an abandoned refactoring.
  - **Invalid Non-Hyperbolic Tiling Neighbor Expansion** ([Lines 418–429](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/PoincareHyperbolicCanvas.astro#L418-L429)):
    ```typescript
    const branch = cAdd(center, { re: edgeMid.re * 1.5, im: edgeMid.im * 1.5 });
    ```
    Adjacent tiles are computed by **Euclidean vector addition** (`cAdd`) rather than hyperbolic circle inversions or Möbius transformations across polygon edges. This produces overlapping, geometrically non-conformal shapes at recursion depths $> 1$.
  - **Exponential Recursion Threat** ([Lines 397–430](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/PoincareHyperbolicCanvas.astro#L397-L430)): With $p=8$ and `maxDepth = 5`, recursive branching spawns up to $8^5 = 32,768$ recursive canvas drawing invocations every frame (nearly 2 million drawing calls/sec), freezing browser rendering.
  - **Missing Hyperbolic Invariant Guard on Sliders** ([Lines 82–90](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/PoincareHyperbolicCanvas.astro#L82-L90)): Sliders allow $p=3, q=3$ or $p=4, q=4$. These violate the hyperbolic criterion $\frac{1}{p} + \frac{1}{q} < \frac{1}{2}$ (they are elliptic/spherical and Euclidean), resulting in complex/negative arguments clamped arbitrarily by `Math.max(0.001, ...)`.
- **Memory, Leaks & Audio**:
  - Möbius drag handlers `onMouseMove` and `onMouseUp` on `window` are cleanly registered and removed in `cleanup()` ([Lines 457–464](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/PoincareHyperbolicCanvas.astro#L457-L464)).
  - Audio oscillator uses continuous smooth frequency tracking (`setTargetAtTime`) and is safely closed on teardown.

---

### 3.3 `src/components/sandboxes/QuantumWalkCanvas.astro`
- **Domain Logic & Quantum Unitary Evolution**:
  - **Hadamard Coin Matrix & Shift Operator** ([Lines 220–250](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/QuantumWalkCanvas.astro#L220-L250)): The Hadamard coin $\frac{1}{\sqrt{2}}\begin{pmatrix}1 & 1 \\ 1 & -1\end{pmatrix}$ and conditional shift $S|L, x\rangle = |L, x-1\rangle$, $S|R, x\rangle = |R, x+1\rangle$ are mathematically exact. Symmetrical initialization $\frac{1}{\sqrt{2}}(|L\rangle + i|R\rangle)$ generates symmetric ballistic spreading.
  - **Classical Coin Mode Defect** ([Lines 220–238](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/QuantumWalkCanvas.astro#L220-L238)): When the user selects `04. Classical (Diffusion)` (`data-coin="classical"`), the code falls into the `else` branch, which implements the **Identity** operator, causing purely ballistic unmixed propagation rather than a classical randomized state!
  - **Static Hardcoded Metric in HUD** ([Line 108](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/QuantumWalkCanvas.astro#L108)): The probability sum metric `<span id="quantum-norm-val">1.0000</span>` is hardcoded in the HTML and **never updated** in JavaScript. If probability loss occurs, the HUD falsely displays a perfect `1.0000`.
  - **Ghost Frontmatter Controls**: Frontmatter defines `decoherence` ([Line 15](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/QuantumWalkCanvas.astro#L15)) and `phaseAngle` ([Line 17](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/QuantumWalkCanvas.astro#L17)), but neither slider exists in the DOM or script.
- **Memory, Leaks & Invariants**:
  - **Garbage Collection Pressure**: In every `step()`, line 210 executes `Array.from({ length: SITES }, () => ({ L_re: 0, L_im: 0, R_re: 0, R_im: 0 }))`, generating 201 discarded heap objects per step. At 20 Hz, this creates 4,020 allocations/sec.
  - **Invariant Fix Needed**: State should reside in contiguous `Float32Array(SITES * 4)` buffers (ping-pong state swapping).

---

### 3.4 `src/components/sandboxes/ModemTelecomCanvas.astro`
- **Domain Logic & Signal Processing**:
  - **Authentic Dialup Acoustic Handshake**: Implements accurate audio generation for Bell 202 FSK tones (1200 Hz / 2200 Hz), V.8 ANS tone (2100 Hz), dual-tone dialing (DTMF), and bandpass-filtered scrambler training noise ([Lines 157–232](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ModemTelecomCanvas.astro#L157-L232)).
  - **Simulated Constellation vs Reality** ([Lines 312–333](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ModemTelecomCanvas.astro#L312-L333)): The 16-QAM and 64-QAM constellations are static grid approximations with Gaussian jitter, not derived from real-time sampled I/Q carrier demodulation. For FSK, it draws a 2×2 grid of points rather than constant-envelope frequency trajectories. Demodulated ASCII output is faked via `setTimeout`.
- **Memory & Lifecycle Flaws**:
  - **Uncancelled Timers on Navigation** ([Line 233](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ModemTelecomCanvas.astro#L233), [Line 264](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ModemTelecomCanvas.astro#L264)): `setTimeout` callbacks for handshake completion and RX text delivery are not tracked in closure variables and never cleared during `astro:before-swap`, executing against detached DOM nodes.
  - **Permanent Animation Death Bug** ([Line 284](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/ModemTelecomCanvas.astro#L284)):
    ```typescript
    function render(_now: number) {
      const w = canvas.width;
      const h = canvas.height;
      if (!w || !h) return; // Returns WITHOUT calling requestAnimationFrame!
      ...
      rafId = requestAnimationFrame(render);
    }
    ```
    If `canvas.width` or `canvas.height` is 0 during container initialization or when the tab is backgrounded, `render()` returns early without requesting the next frame, permanently terminating the animation loop.

---

### 3.5 `src/components/sandboxes/AsciiCamRaycaster.astro`
- **Domain Logic & Naming**:
  - **Missing Raycaster (Misnomer)**: Despite being named `AsciiCamRaycaster` and titled "ASCII WEBCAM RAYCASTER", the component contains **zero raycasting or 3D projection logic**. It is strictly a 2D video/canvas ASCII thresholding filter using standard ITU-R BT.601 perceptual luminance: $0.299R + 0.587G + 0.114B$.
- **Camera Lifecycle & Critical Hardware Leak**:
  - **Asynchronous Stream Acquisition Race Condition** ([Lines 209–224](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/AsciiCamRaycaster.astro#L209-L224)):
    If the user clicks "START WEBCAM" and navigates to another page while the browser webcam permission prompt is pending:
    1. Navigation fires `astro:before-swap`, calling `cleanup()`. At this point, `videoStream` is still `null`.
    2. The user grants camera permission on the new page.
    3. `await navigator.mediaDevices.getUserMedia(...)` resolves on the orphaned component context.
    4. `videoStream = stream; video.srcObject = stream; video.play()` executes.
    5. The hardware camera track is **never stopped**, leaving the user's webcam actively recording in the background indefinitely!
  - **Incomplete Video Teardown** ([Lines 306–312](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/AsciiCamRaycaster.astro#L306-L312)): `cleanup()` stops the stream tracks, but fails to call `video.pause()` or set `video.srcObject = null`.
- **Performance & UI Controls**:
  - **Canvas Resizing Thrashing** ([Lines 268–269](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/AsciiCamRaycaster.astro#L268-L269)): Inside `processFrame()`, `hiddenCanvas.width = cols; hiddenCanvas.height = rows;` executes on every single frame, resetting the 2D context state and forcing canvas buffer reallocations at 60 FPS.
  - **Unhandled Promise Rejection** ([Line 200](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/AsciiCamRaycaster.astro#L200)): `navigator.clipboard.writeText()` lacks a `.catch()` rejection handler.
  - **Blocking Alert**: Line 222 uses `alert()` instead of an in-HUD warning banner.

---

### 3.6 `src/components/sandboxes/SdfRaymarcherCanvas.astro`
- **Domain Logic & 3D WebGL Shader**:
  - **SDF Mathematics & Normals** ([Lines 178–230](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/SdfRaymarcherCanvas.astro#L178-L230)): Implements exact distance estimators for sphere, box, torus, and octahedron. Employs Inigo Quilez’s tetrahedral normal estimation (4 evaluations instead of 6), delivering high-precision surface normals with low instruction count.
  - **Raymarching Loop & Lighting**: Standard pinhole camera model, ray stepping bounded by `u_max_steps`, diffuse lighting, and ambient + Fresnel rim highlights.
- **Critical GPU Memory & Context Leak**:
  - **Zero WebGL Resource Disposal** ([Lines 407–422](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/SdfRaymarcherCanvas.astro#L407-L422)):
    `cleanup()` only cancels `rafId` and removes window listeners. It **never calls**:
    - `gl.deleteShader(vs)`
    - `gl.deleteShader(fs)`
    - `gl.deleteProgram(prog)`
    - `gl.deleteBuffer(buf)`
    - `gl.getExtension('WEBGL_lose_context')?.loseContext()`
    Repeated navigation to and from this page leaks GPU programs and buffers, rapidly triggering browser WebGL context loss warnings.
  - **Unchecked Shader Compilation** ([Lines 278–292](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/SdfRaymarcherCanvas.astro#L278-L292)): Does not check `gl.getShaderParameter(shader, gl.COMPILE_STATUS)` or `gl.getProgramParameter(prog, gl.LINK_STATUS)`. If a mobile GPU fails to compile the fragment shader due to `highp` precision or loop bounds, drawing crashes silently.
  - **Uncapped Retina DPR Load** ([Lines 368–369](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/SdfRaymarcherCanvas.astro#L368-L369)): On 3x Retina displays, canvas resolution reaches ~2400×1950 (4.6M pixels), requiring up to 290M distance evaluations per frame without resolution clamping.

---

### 3.7 `src/components/sandboxes/VictoryProoferCanvas.astro`
- **Domain Logic & Cryptographic Verification**:
  - **HMAC-SHA256 Implementation** ([rabbithole.ts Lines 37–147](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/utils/terminal/rabbithole.ts#L37-L147)): Implements pure zero-dependency RFC 6234 SHA-256 and RFC 2104 HMAC-SHA256 with byte padding (`0x36` / `0x5c`).
  - **Signature Verification**: Verifies tokens of structure `RABBITHOLE-<TS>-<NONCE>-<SIG>` against `SECRET_SALT`, preventing token forgery while cleanly parsing timestamps and localizing to Istanbul timezone (`Europe/Istanbul`).
  - **Confetti Physics & Victory Chime**: Harmonic 4-note chord (C5, E5, G5, C6) synthesized via triangle oscillators and exponential decay envelopes. Confetti simulation features gravity and rotational velocity.
- **Teardown & Robustness**:
  - `victoryAudioCtx` is cleanly closed and `confettiRafId` cancelled on `astro:before-swap` ([Lines 380–390](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/VictoryProoferCanvas.astro#L380-L390)).
  - Auto-fill reads safely from `localStorage`. Clipboard paste is wrapped in `try/catch`.
- **Minor Shortcomings**:
  - Confetti particle array creates 180 heap objects per victory event rather than using a static `Float32Array`.
  - Line 352 uses `alert()` when no token is present in storage.

---

## 4. Cross-Cutting Seams & Repository Invariant Analysis

```mermaid
graph TD
    subgraph Invariant Compliance Matrix
        A[Zero-Jank TypedArray Mandate] -->|FAILED: 201 objects/step| QW[QuantumWalkCanvas]
        A -->|FAILED: Object allocations| PH[PoincareHyperbolicCanvas]
        A -->|FAILED: String concatenation| BF[BefungeVmCanvas]
        A -->|COMPLIANT: Float32Array Quad| SDF[SdfRaymarcherCanvas]

        B[Lifecycle Teardown Mandate] -->|LEAK: Active getUserMedia on Nav| AC[AsciiCamRaycaster]
        B -->|LEAK: GPU VRAM / Shaders| SDF
        B -->|LEAK: Orphaned setTimeout| MT[ModemTelecomCanvas]
        B -->|COMPLIANT: Clean Audio Teardown| VP[VictoryProoferCanvas]

        C[Mathematical Rigor] -->|BROKEN: P/Q Inversion & cAdd| PH
        C -->|BROKEN: Missing & and ~ Opcodes| BF
        C -->|BROKEN: Classical Mode = Identity| QW
        C -->|PRISTINE: HMAC-SHA256 & SDF| VP
    end
```

1. **The TypedArray Boundary Failure**: The repository invariant explicitly states: *"All sandboxes use raw TypedArrays (`Float32Array`), Canvas2D/WebGL, and WebAudio DSP with explicit astro:before-swap teardown listeners."* In Scope 5, only `SdfRaymarcherCanvas` (geometry quad) and `ModemTelecomCanvas` (WebAudio channel data) use typed buffers. `QuantumWalk`, `Poincare`, `Befunge`, and `VictoryProofer` rely entirely on dynamic object and array allocations.
2. **Asynchronous Hardware Capture vs Synchronous Routing**: Browser lifecycle navigation (`astro:before-swap`) is synchronous with respect to pending async promises. When asynchronous hardware access (`navigator.mediaDevices.getUserMedia`) is initiated, the promise resolution must check an active/mounted cancellation flag before attaching or playing streams.
3. **GPU Context Lifecycle Protocol**: Unlike 2D canvas contexts which are garbage collected with DOM elements, WebGL programs, shaders, and buffer allocations persist in GPU memory. Explicit disposal hooks are mandatory.

---

## 5. Prioritized Remediation Roadmap

### P1: Critical / Crash & Hardware Leak Fixes
1. **Fix Camera Stream Race Condition in `AsciiCamRaycaster.astro`**:
   Introduce a component-scoped boolean `isMounted = true`. Inside `camBtn.addEventListener`, verify `if (!isMounted) { stream.getTracks().forEach(t => t.stop()); return; }`. In `cleanup()`, set `isMounted = false`, call `video.pause()`, nullify `video.srcObject`, and stop any existing stream tracks.
2. **Dispose WebGL Resources in `SdfRaymarcherCanvas.astro`**:
   In `cleanup()`, call:
   ```typescript
   gl.deleteShader(vs);
   gl.deleteShader(fs);
   gl.deleteProgram(prog);
   gl.deleteBuffer(buf);
   gl.getExtension('WEBGL_lose_context')?.loseContext();
   ```
3. **Fix ModemTelecom Render Loop & Timers in `ModemTelecomCanvas.astro`**:
   Change `if (!w || !h) { rafId = requestAnimationFrame(render); return; }` so the loop does not permanently die. Store dialup and transmit timeout IDs in an array and `clearTimeout()` them in `cleanup()`.

### P2: Mathematical Correctness & Domain Logic Fixes
4. **Implement Missing Befunge-93 Opcodes in `BefungeVmCanvas.astro`**:
   Add `case '&'` (prompt/read integer into stack) and `case '~'` (read char ASCII into stack). Add ceiling cap to `stdout` (`stdout.length > 500 && (stdout = stdout.slice(-250))`). Throttle audio ticks so max 20 oscillator events occur per second during 600 Hz clock rates.
5. **Correct Hyperbolic Poincaré Math in `PoincareHyperbolicCanvas.astro`**:
   - Fix variable typo in `computePolygonRadius`: `const sinPiP = Math.sin(Math.PI / p)`.
   - Update distance equation to: $\sqrt{\frac{\cos(\pi/q) - \sin(\pi/p)}{\cos(\pi/q) + \sin(\pi/p)}}$.
   - Add invariant check: if $\frac{1}{p} + \frac{1}{q} \ge \frac{1}{2}$, visually clamp and display a non-hyperbolic notice.
   - Constrain max recursion depth to 4 and replace Euclidean `cAdd` neighbor generation with edge reflection automorphisms.
6. **Fix Classical Coin Mode & Metric in `QuantumWalkCanvas.astro`**:
   - Implement `case 'classical'`: apply randomized coin toss or decoherence phase randomization to `nextPsi`.
   - Wire `quantum-norm-val` in `step()` / `render()`: compute $\sum (|\psi_L|^2 + |\psi_R|^2)$ and update `textContent`.

### P3: Invariant Hardening & Polish
7. **Migrate Quantum Walk Amplitudes to `Float32Array`**:
   Replace `QState[]` with two ping-pong buffers `Float32Array(SITES * 4)` for zero GC allocations during 60 FPS evolution.
8. **Clamp WebGL Resolution on Retina Displays**:
   In `SdfRaymarcherCanvas.astro`, set `const dpr = Math.min(window.devicePixelRatio || 1, 1.5);` to protect mobile GPUs from thermal throttling.
9. **Eliminate Synchronous `alert()` / `prompt()`**:
   Replace blocking modals with subtle inline HUD banners across `BefungeVm`, `AsciiCam`, and `VictoryProofer`.
