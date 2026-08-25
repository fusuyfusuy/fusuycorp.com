# Plan: 7 Esoteric Sandboxes Expansion (The Subatomic & Chaotic Realm)

## 1. Executive Summary
Expand the yusufakcakaya.com interactive lab from 24 to 31 sandboxes by introducing 7 deeply esoteric, mathematically sublime, and sensory-transcendental computational experiments. Each sandbox will be built with zero external framework dependencies (Vanilla Canvas/WebAudio, strict TypeScript, responsive dark cybernetic UI), fully dual-language localized (TR/EN), documented with historical context and mathematical formulas in `sandboxResources.ts`, and executable from the interactive Quake terminal via VFS `.run` scripts.

---

## 2. The 7 Esoteric Sandboxes

```mermaid
mindmap
  root((7 Esoteric Sandboxes))
    Chaotic Dynamics
      Strange Attractors 3D["Strange Attractors 3D<br/>(Aizawa, Clifford, Lorenz, Thomas)"]
      Bifurcation Chaos["Bifurcation Chaos<br/>(Logistic Map & Feigenbaum Constant)"]
    Unconventional Computing
      Befunge-93 VM["Befunge-93 2D VM<br/>(Self-modifying spatial grid)"]
      Rule 110 Automata["Rule 110 Automata<br/>(Turing Universality & Glider Ether)"]
    Non-Euclidean & Quantum
      Poincaré Hyperbolic["Poincaré Hyperbolic Disk<br/>(Möbius Transforms & {p,q} Tilings)"]
      Quantum Walk["Quantum Walk & Superposition<br/>(Hadamard coin & Collapse Detector)"]
    Generative Form
      L-System Flora["L-System Flora<br/>(Lindenmayer Botany & Fibonacci Chimes)"]
```

### 1. `strange-attractors-3d` (Kaotik Faz Uzayı Çekicileri)
- **Math / Physics**: Continuous differential systems ($\dot{x}, \dot{y}, \dot{z}$) for Aizawa, Clifford, Thomas, Lorenz, and Rössler attractors.
- **Visuals & Audio**: Real-time 3D projected point-cloud with rotatable orbital camera, phosphor trail accumulation, and phase-velocity audio sonification ($\sqrt{\dot{x}^2+\dot{y}^2+\dot{z}^2} \to \text{frequency}$).

### 2. `befunge-vm` (2D Mekânsal Kendi Kodunu Değiştiren VM)
- **Architecture**: 80×25 toroidal character grid with instruction pointer moving in 4 cardinal directions (`>`, `<`, `^`, `v`), dynamic LIFO stack, and self-modification (`g`/`p` instructions).
- **Interactions**: Interactive cell editor/painter, step/run debugger, speed regulator, stack gauge, and preloaded programs (Prime Sieve, Quine, Factorial, Random Walker).

### 3. `poincare-hyperbolic` (Poincaré Hiperbolik Disk Mozaikleri)
- **Geometry**: Hyperbolic plane $H^2$ in the Poincaré conformal disk model with Möbius automorphisms $z \mapsto \frac{az+b}{\bar{b}z+\bar{a}}$.
- **Interactions**: Drag-to-warp hyperbolic navigation, regular $\{p, q\}$ Schläfli tiling generator ($1/p + 1/q < 1/2$), geodesic laser beam bounce simulator.

### 4. `quantum-walk` (Kuantum Rastgele Yürüyüş & Dalga Fonksiyonu Çökmesi)
- **Quantum Mechanics**: 1D/2D discrete-time quantum walk with Hadamard coin operator ($\hat{H}$), complex amplitudes $\psi(x) = (\alpha_x, \beta_x)^T$, and quadratic speedup ($O(t)$ spread).
- **Interactions**: Barrier placing, phase-shifters ($e^{i\theta}$), constructive/destructive interference visualizer, click-to-measure wavefunction collapse with Geiger sound clicks.

### 5. `lsystem-flora` (Lindenmayer Fraktal Bitki & Rüzgâr Sentezleyici)
- **Linguistics**: Formal rewriting grammar engine ($V, \Sigma, \omega, P$) rendering fractal algae, Dragon curve, Hilbert curve, and stochastic trees.
- **Interactions**: Live grammar editor, angle/depth sliders, dynamic wind oscillation physics, and harmonic Fibonacci wind-chime WebAudio synthesis.

### 6. `rule110-automata` (Wolfram 1D Hücresel Otomata & Glider Çarpıştırıcı)
- **Automata**: Stephen Wolfram's 256 elementary cellular automata (Rule 110 Turing completeness, Rule 30 chaos, Rule 90 Sierpinski).
- **Interactions**: Temporal waterfall canvas, background ether filter isolating emergent gliders/particles, rule bitmask editor, step/seed editor.

### 7. `bifurcation-chaos` (Feigenbaum Çatallanma Ağacı & Kaos Yakınlaştırma)
- **Chaos Theory**: The Logistic map $x_{n+1} = r x_n (1 - x_n)$ exhibiting period-doubling cascade to deterministic chaos ($\delta \approx 4.6692$).
- **Interactions**: $10^{14}\times$ deep zoom into chaotic fractal bands, Lyapunov exponent indicator, and real-time orbit frequency sonification.

---

## 3. Implementation Roadmap

1. **Components** (`src/components/sandboxes/`):
   - Create 7 zero-jank, self-contained interactive `.astro` components.
2. **Data & Learning Hub** (`src/data/sandboxResources.ts` & `src/i18n/sandboxResources.ts`):
   - Add deep academic references, math formulas, historical context, and guided experiment prompts for all 7 sandboxes in both Turkish and English.
3. **Dual-Language Pages** (`src/pages/sandboxes/` & `src/pages/en/sandboxes/`):
   - Create 14 new static routes (`7 TR + 7 EN`).
   - Update `sandboxes/index.astro` and `en/sandboxes/index.astro` catalogs.
4. **Terminal VFS Integration** (`src/utils/terminal/vfs.ts`):
   - Register `/home/fusuy/sandboxes/*.run` files with descriptions and execution targets.
5. **Automated Verification** (`tests/verify-build.mjs`):
   - Assert all 31 sandboxes (78 total pages) build with exit code 0 and dual-language parity.

---

## 4. Machine-Verifiable DoD (Definition of Done)
- Run `node tests/verify-build.mjs`:
  - 78 HTML pages generated.
  - 31 TR sandbox routes return 200/valid HTML.
  - 31 EN sandbox routes return 200/valid HTML.
  - All 7 new VFS `.run` files registered in terminal.
  - Exit code 0 with zero build warnings.
