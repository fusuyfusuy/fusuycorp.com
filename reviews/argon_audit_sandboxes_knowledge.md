# ADVERSARIAL AUDIT REPORT: SANDBOXES, DSP LIFECYCLE & KNOWLEDGE VAULTS
**Auditor**: Argon (Frontier Architect & Adversarial Prosecutor, Pro Tier)  
**Target Repository**: `fusuyfusuy/yusufakcakaya.com`  
**Scope**: All 32 Sandboxes (`src/components/sandboxes/*.astro`), Shell/HUD (`src/utils/sandboxHud.ts`, `src/utils/sandboxFullscreen.ts`), and Knowledge Vaults (`src/data/sandboxResources.ts`, `src/i18n/sandboxResources.ts`).  
**Status**: COMPLETE PROSECUTION & MACHINE-VERIFIED FALSIFICATION  

---

## 1. EXECUTIVE SUMMARY & SEVERITY TRIAGE MATRIX

| Severity | Category | Defect Title & Primary Citation | Impact / Counterexample Summary |
|---|---|---|---|
| **CRITICAL** | DSP Lifecycle | **AudioVisualizer3D Render Loop Never Started**<br>`src/components/sandboxes/AudioVisualizer3DCanvas.astro:362, 437` | `render()` is declared and self-schedules via rAF, but **has no kickoff invocation anywhere in the file**. Canvas remains permanently static on hard load; 0 frames drawn for 100% of visitors. |
| **CRITICAL** | Systemic Lifecycle | **Pattern A: Teardown-Before-Guard Race in 24 of 32 Sandboxes**<br>`src/components/sandboxes/*.astro` (24 files) | Module eval runs `init*()`, armed rAF loop starts. `ClientRouter` / Astro dispatches `astro:page-load`, re-running `init*()`. Teardown (`cancelAnimationFrame`) executes **before** `if (__sandboxBooted) return;`, freezing the canvas on direct page visits. |
| **CRITICAL** | DSP Lifecycle | **GranularShredder MasterGain Mute Lockout**<br>`src/components/sandboxes/GranularShredderCanvas.astro:164, 230, 281-288` | Bank buttons create `audioCtx` without creating `masterGain`. Clicking "START CLOUD" checks `if (!audioCtx)` and skips `masterGain` allocation. `triggerGrain` early-returns on `!masterGain` forever. Synth is permanently muted. |
| **HIGH** | Input & DPR | **DoublePendulum Bob Hit-Testing Divergence on Retina**<br>`src/components/sandboxes/DoublePendulumCanvas.astro:713, 1043` | `resize()` clamps DPR with `Math.min(devicePixelRatio, 2)`, but `onPointerDown`/`onPointerMove` use unclamped `devicePixelRatio`. On displays with DPR > 2 (modern iPhones, Retina Macs), mouse/touch hit-testing misses the bobs completely. |
| **HIGH** | DPR & Rendering | **Bytebeat Canvas Double-Scaling Distortion**<br>`src/components/sandboxes/BytebeatSynth.astro:854, 926, 1008, 1050, 1077` | `ctx.setTransform(dpr, 0, 0, dpr, 0, 0)` already scales all canvas draw units, but draw routines re-multiply `lineWidth`, `gridSize`, `scanGap`, and `arc` radius by `window.devicePixelRatio`. Lines and curves render 4x to 6x thicker than intended on Retina displays. |
| **HIGH** | Experiment Contract | **Abelian Sandpile Mismatched Buttons & Grain Caps**<br>`src/data/sandboxResources.ts:167` vs `src/components/sandboxes/AbelianSandpileCanvas.astro:11, 22, 114` | Instruction commands user to `Click 'Center Drop' (+60k grains) and set speed to 35x`. 'Center Drop' does not exist in DOM (it is `⏳ DROP AT CENTER` in EN, `⏳ MERKEZE DÖK` in TR, and is a *mode toggle*, not an injection button). Grain injection is `💥 +10K GRAINS`. In TR, English 'Center Drop' is cited verbatim. |
| **MEDIUM** | Experiment Contract | **Phantom Keyboard Shortcuts in Experiment Cards**<br>`src/i18n/sandboxResources.ts:327, 362` vs `ChladniPlatesCanvas.astro:399`, `DelaunayVoronoiCanvas.astro:546` | Turkish Chladni experiment cites `(veya '5' tuşuna basın)` to scatter sand; Turkish Delaunay experiment cites `(veya 'L' tuşunu basılı tutarak)` for Lloyd steps. Neither file handles anything other than `e.key === 'Tab'`. Keypresses are dead. |
| **MEDIUM** | Physical Honesty | **Relativistic N-Body Simulation is 100% Newtonian Symplectic Euler**<br>`src/data/sandboxResources.ts:285` vs `RelativisticNBodyCanvas.astro:434-450` | Branded "Relativistic N-Body" and documented as "leapfrog Euler", the code implements purely Newtonian inverse-square gravity with Symplectic Euler integration and a hard artificial speed cap (`MAX_SPEED = 25`). Contains zero relativistic geodesics, frame-dragging, or Schwarzschild/Lorentz corrections. |
| **LOW** | Security / Links | **Insecure Plaintext HTTP Resource URLs**<br>`src/data/sandboxResources.ts:88, 119, 355` | 3 canonical academic resources cite unencrypted `http://` URLs (`canonical.org`, `cgm.cs.mcgill.ca`, `algorithmicbotany.org`). Vulnerable to mixed-content blocking. |
| **LOW** | Zero-Jank / Memory | **Hot-Loop Per-Frame String Template Allocations**<br>`BoidsCanvas.astro:1097`, `QuantumWalkCanvas.astro:493`, `StrangeAttractorsCanvas.astro:474` | Per-particle/per-site `ctx.strokeStyle = \`rgba(...)\`` and `\`hsl(...)\`` allocations inside 60 FPS animation loops generate ~10,000 garbage-collected string allocations per second. |

---

## Actionable Execution Steps for Flash Builder

1. **AudioVisualizer3D**: Add kickoff `render();` and hoist `__sandboxBooted` check.
2. **GranularShredder**: Ensure `masterGain` is checked and created independently of `if (!audioCtx)`.
3. **Pattern A Guard Ordering**: Hoist `if (!container || (container as any).__sandboxBooted) return;` above `cancelAnimationFrame` across the 24 identified sandboxes.
4. **DoublePendulum DPR**: Clamp DPR to 2 in pointer hit handlers (`Math.min(window.devicePixelRatio || 1, 2)`).
5. **Bytebeat DPR**: Remove redundant `* (window.devicePixelRatio || 1)` multipliers in drawing code.
6. **Knowledge Vault Contract**: Fix Abelian Sandpile button references, correct Barnsley Fern slider limits, remove dead keyboard shortcut notes in Chladni/Delaunay Turkish cards, and upgrade plaintext HTTP URLs to HTTPS.
