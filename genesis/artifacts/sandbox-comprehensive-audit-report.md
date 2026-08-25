# Comprehensive 32-Sandbox Quality & i18n Audit Report

**Auditor Protocol**: Sequential Detached Review (Gemini 3.1 Pro Agents across 4 Clusters)  
**Total Computational Sandboxes Audited**: 32  
**Static Routes Checked**: 64 (32 TR + 32 EN)  

---

## 📊 Executive Scorecard

| Category | Score | Status | Key Observation |
| :--- | :---: | :---: | :--- |
| **Mathematical Logic & DSP Audio** | `9.5/10` | 🟢 Excellent | Native Jos Stam fluid algorithms, RK4 integrators, WebAudio synthesizers, and quantum walks written from scratch without bulky third-party libraries. |
| **Routing & Metadata i18n** | `10/10` | 🟢 Perfect | 100% dual-language static route generation, localized project cards, learning drawers, and metadata parity (`sandboxResources.ts` / `projects.ts`). |
| **Component UI Localisation** | `3.5/10` | 🟡 Debt | Only `VictoryProoferCanvas` accepts `lang` prop. Sandboxes 1–31 contain hardcoded English strings inside floating HUD panels. |
| **View Transitions Teardown** | `3.0/10` | 🔴 Critical | Absence of `astro:before-swap` cleanup hooks across canvas animation loops (`requestAnimationFrame`), WebAudio contexts, and resize handlers. |
| **High-DPI Retina Scaling** | `4.0/10` | 🟡 Debt | Only 4 sandboxes implement `devicePixelRatio` canvas backing-store buffer scaling; remainder render at 1:1 CSS dimensions. |

---

## 🔬 Cluster-by-Cluster Analysis

### Cluster 1: Classical Physics & Cellular Automata (Sandboxes 1–8)
*`particle-physics`, `cellular-automata`, `boids`, `chiptune`, `bytebeat`, `double-pendulum`, `euclidean-rhythms`, `ascii-cam`*

- **Zero-Jank & Performance**:
  - `BytebeatSynth` and `DoublePendulumCanvas` correctly scale canvas backing store by `devicePixelRatio`.
  - `ChiptuneSynth` uses `setInterval` for step sequencing which causes audio jitter on low-power tabs; should use WebAudio `currentTime` lookahead scheduling.
- **Lifecycle & Memory**:
  - All 8 lack `astro:before-swap` teardown. Navigating between sandbox pages leaves orphan `requestAnimationFrame` loops and persistent WebAudio contexts.
- **i18n**:
  - Metadata and educational drawers are bilingual; internal HUD buttons (`RESET`, `GRAVITY STRENGTH`, `TEMPO`) are hardcoded in English.

---

### Cluster 2: Complex Dynamics & Audio DSP (Sandboxes 9–16)
*`fluid-dynamics`, `physarum`, `sandpile`, `langtons-ant`, `smoothlife`, `softbody-jelly`, `theremin`, `granular-shredder`*

- **Zero-Jank & Performance**:
  - `FluidDynamicsCanvas` and `AbelianSandpileCanvas` make excellent use of pre-allocated contiguous `Float32Array` / `Int32Array` buffers, avoiding GC frame drops.
  - All 8 canvas elements miss `devicePixelRatio` scaling, causing slight blurriness on Retina displays.
- **Lifecycle & Memory**:
  - `ThereminCanvas` and `GranularShredderCanvas` instantiate `AudioContext` without closing or suspending on route changes.
  - Ghost `requestAnimationFrame` loops persist across Astro View Transitions.
- **i18n**:
  - HUD panels have hardcoded English (`VISCOSITY`, `OPTICAL THEREMIN HUD`, `GRAIN CLOUD`).

---

### Cluster 3: 3D Graphics, Telecom & Geometric Math (Sandboxes 17–24)
*`sdf-raymarcher`, `gravity-nbody`, `modem-telecom`, `barnsley-fern`, `chladni-plates`, `reaction-diffusion`, `delaunay-voronoi`, `audio-visualizer-3d`*

- **Zero-Jank & Performance**:
  - `SdfRaymarcherCanvas` (WebGL) handles viewport aspect ratios and GL shader pipelines cleanly.
  - `ChladniPlatesCanvas` uses `Float32Array` nodal resonance grids efficiently.
  - `RelativisticNBodyCanvas` continuously allocates `{x, y}` trail objects; should migrate to ring buffer arrays.
- **Lifecycle & Memory**:
  - `ModemTelecomCanvas` and `AudioVisualizer3DCanvas` lack unmount cleanup on `astro:before-swap`, leaving oscillators and microphone streams active in the background.
- **i18n**:
  - Missing `lang` prop in components; Turkish route pages contain hardcoded English layout subtitles (`PURE GPU EXECUTION`).

---

### Cluster 4: Esoteric Compute, Quantum & Cryptography (Sandboxes 25–32)
*`strange-attractors-3d`, `befunge-vm`, `poincare-hyperbolic`, `quantum-walk`, `lsystem-flora`, `rule110-automata`, `bifurcation-chaos`, `victory-proofer`*

- **Zero-Jank & Performance**:
  - `Rule110AutomataCanvas` utilizes `Uint8Array` history slices with zero GC overhead.
  - `VictoryProoferCanvas` particle system automatically self-terminates after 4.5s.
  - `StrangeAttractorsCanvas` allocates JS particle objects per frame; should transition to `Float32Array`.
- **Lifecycle & Memory**:
  - All except `VictoryProoferCanvas` lack unmount listeners for `astro:before-swap`.
  - `VictoryProoferCanvas` instantiates `new AudioContext()` per chime; should cache a singleton instance.
- **i18n**:
  - `VictoryProoferCanvas` is the gold standard: accepts `lang?: 'tr' | 'en'` and uses a structured `labels` dictionary for complete bilingual parity.
  - Sandboxes 25–31 have hardcoded English HUD controls.

---

## 🛠️ Recommended Action Roadmap

```mermaid
graph TD
    A["Universal Teardown Standard"] --> B["Add astro:before-swap Listener"]
    B --> C["cancelAnimationFrame(rafId)"]
    B --> D["audioCtx.close() & suspend()"]
    B --> E["window.removeEventListener(resize/pointer)"]
    
    F["High-DPI Retina Fix"] --> G["canvas.width = rect.width * dpr"]
    G --> H["ctx.scale(dpr, dpr)"]
    
    I["Bilingual UI Standard"] --> J["Add lang Prop to Component"]
    J --> K["Extract labels Dictionary"]
    K --> L["Inject from Page Route (TR / EN)"]
```

1. **Standardize Component Lifecycle (`astro:before-swap`)**:
   Implement a universal cleanup pattern across all 32 sandboxes to cancel animation frames, close audio contexts, and remove window listeners.
2. **Implement Retina Scaling (`devicePixelRatio`)**:
   Scale all 2D canvas backing store buffers by `window.devicePixelRatio || 1` while preserving CSS display sizes.
3. **Plumb `lang` Prop to All Sandboxes**:
   Standardize all 31 sandbox components to mirror `VictoryProoferCanvas.astro` with a localized `labels` dictionary.
