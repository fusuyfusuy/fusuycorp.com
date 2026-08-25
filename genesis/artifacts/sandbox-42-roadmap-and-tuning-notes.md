# 🌌 Roadmap to 42 Sandboxes & Manual Tuning Notes

> **"The Answer to the Ultimate Question of Life, the Universe, and Everything is 42."**  
> — Douglas Adams, *The Hitchhiker's Guide to the Galaxy*

---

## 🛠️ 1. Manual Sandbox Tuning & Verification Checklist

To ensure every one of the current 32 computational sandboxes feels tactile, responsive, and zero-jank across both desktop and mobile viewports:

| # | Sandbox Slug | Key Verification Checks & Tuning Knobs |
|---|---|---|
| 1 | `particle-physics` | Verify gravitational pull exponent, collision elasticy, cursor vortex force on touchscreens. |
| 2 | `cellular-automata` | Check grid density, random seed generation speed, step-time throttle on mobile. |
| 3 | `boids` | Check predator hawk speed, separation vs cohesion weighting, boundary wrap smoothness. |
| 4 | `chiptune` | Test WebAudio polyphony limit, audio gain ramping (prevent clipping), octave switching. |
| 5 | `bytebeat` | Check formula parse safety, sample rate buffer underrun prevention, oscilloscope clarity. |
| 6 | `double-pendulum` | Check Runge-Kutta 4th-order step size (prevent runaway energy), trail fading rate. |
| 7 | `euclidean-rhythms` | Verify Bjorklund distribution math, WebAudio drum synth attack/decay envelopes. |
| 8 | `ascii-cam` | Test fallback stream when webcam permission denied, character contrast palette. |
| 9 | `fluid-dynamics` | Tune Jacobi pressure solver iterations (10-20), dye dissipation rate, velocity drag. |
| 10 | `physarum` | Tune sensor angle (22.5° - 45°), trail deposition amount, decay rate (0.9 - 0.98). |
| 11 | `sandpile` | Check toppling threshold (4 grains), color palette contrast for heights 0-3. |
| 12 | `langtons-ant` | Test custom rule compilation (e.g. LLRR), step multiplier button speed. |
| 13 | `smoothlife` | Tune kernel inner/outer radius, birth/survival sigmoid transition smoothness. |
| 14 | `softbody-jelly` | Tune spring stiffness ($k$), damping factor ($\gamma$), mouse drag grab radius. |
| 15 | `theremin` | Verify logarithmic frequency mapping ($50\text{ Hz} - 2500\text{ Hz}$), delay feedback loop gain. |
| 16 | `granular-shredder` | Tune grain duration ($30\text{ms} - 300\text{ms}$), random jitter envelope, overlap density. |
| 17 | `sdf-raymarcher` | Verify camera orbit touch controls, marching step count ($64 - 128$), shadow softness. |
| 18 | `gravity-nbody` | Verify gravitational softening ($\epsilon = 0.05$), velocity Verlet integrator stability. |
| 19 | `modem-telecom` | Check FSK / QAM constellation diagram rendering, baud audio carrier tone filtering. |
| 20 | `barnsley-fern` | Check affine transformation probabilities, chaos game point accumulation rate. |
| 21 | `chladni-plates` | Tune modal frequencies ($m, n$), particle vibration damping, nodal line accumulation. |
| 22 | `reaction-diffusion` | Tune Gray-Scott feed ($F$) and kill ($k$) presets (solitons, spots, labyrinth). |
| 23 | `delaunay-voronoi` | Check Bowyer-Watson triangulation performance with $200+$ moving points. |
| 24 | `audio-visualizer-3d` | Test microphone access prompt, procedural synth fallback audio stream, waterfall pitch. |
| 25 | `strange-attractors-3d` | Verify Lorenz, Rossler, Aizawa, and Thomas attractor parameters with 3D rotation. |
| 26 | `befunge-vm` | Test 2D code grid execution speed, stack display, string mode and bridge operators. |
| 27 | `poincare-hyperbolic` | Check hyperbolic distance calculations, Möbius transformation pan & zoom. |
| 28 | `quantum-walk` | Verify Hadamard coin operator, unitary evolution matrix, wavefunction probability collapse. |
| 29 | `lsystem-flora` | Test stochastic branching rule evaluation, turtle graphics depth recursion limit. |
| 30 | `rule110-automata` | Test glider collision detection, Rule 30/110/90 switching, cyclic tag system lore. |
| 31 | `bifurcation-chaos` | Verify logistic map parameter sweeping ($r \in [2.4, 4.0]$), Lyapunov exponent curve. |
| 32 | `victory-proofer` | Test WebAudio chord triumph synth, HMAC-SHA256 token validation engine. |

---

## 🧬 2. Research Blueprint: 10 Experiments to Hit 42

Expanding from **32 to 42 sandboxes** reaches the canonical number **42**. Below are the proposed 10 computational experiments:

```mermaid
graph TD
    Current[Current Catalog: 32 Sandboxes] --> Target[Target Milestone: 42 Sandboxes]
    Target --> P1["33. Ising Model (Ferromagnetism & Phase Transitions)"]
    Target --> P2["34. Fourier Epicycles (Phasor Path Drawing)"]
    Target --> P3["35. DLA Fractals (Brownian Dendrite Aggregation)"]
    Target --> P4["36. Perlin Flow Fields (Simplex Vector Streamlines)"]
    Target --> P5["37. 2D Wave Equation (Membrane Ripple Interference)"]
    Target --> P6["38. Karplus-Strong (Physical String Acoustic Synthesis)"]
    Target --> P7["39. Mandelbrot Orbit Traps (Fractal Distance Estimation)"]
    Target --> P8["40. Bloch Sphere Quantum Gates (Qubit Rotations)"]
    Target --> P9["41. Universal 1D Turing Machine (Busy Beaver)"]
    Target --> P10["42. Neural Cellular Automata (Self-Repairing Textures)"]
```

### Proposed Experiment Details

1. **`ising-model` (Metropolis-Hastings 2D Lattice)**
   - **Domain**: Statistical Mechanics & Thermodynamics.
   - **Concept**: A $128 \times 128$ grid of magnetic dipole spins ($\pm 1$). Users adjust the temperature $T$. Below the Curie temperature $T_c \approx 2.269$, magnetic domains spontaneously magnetize; above $T_c$, thermal entropy destroys order.
   - **Audio**: Micro-clicks on spin flips with pitch correlated to magnetization energy.

2. **`fourier-epicycles` (Discrete Fourier Transform Orbitals)**
   - **Domain**: Signal Processing & Harmonic Analysis.
   - **Concept**: Users draw any closed curve on the canvas. The engine computes the DFT coefficients and renders a chain of rotating epicycles whose terminal pen precisely traces the drawn contour.
   - **Controls**: Harmonic count slider ($N \in [1, 200]$), speed, phasor trail toggle.

3. **`dla-fractal` (Diffusion-Limited Aggregation)**
   - **Domain**: Fractal Geometry & Crystal Growth.
   - **Concept**: Thousands of Brownian particles wander randomly until they collide with a central seed, adhering to form intricate dendritic coral/snowflake structures.
   - **Lore**: Models mineral electrodeposition, dielectric breakdown, and lightning discharge.

4. **`perlin-flow-fields` (Vector Field Particle Currents)**
   - **Domain**: Generative Art & Vector Calculus.
   - **Concept**: Multi-octave Perlin/Simplex noise defines a continuous 2D vector field ($\theta = \text{noise}(x, y, t) \cdot 4\pi$). 20,000 luminous particles ride the currents leaving glowing color-cycled phosphor trails.

5. **`wave-equation-2d` (Hyperbolic PDE Membrane Ripples)**
   - **Domain**: Continuum Mechanics & Wave Dynamics.
   - **Concept**: Finite-difference time-domain (FDTD) solver for the 2D wave equation:
     $$\frac{\partial^2 u}{\partial t^2} = c^2 \left( \frac{\partial^2 u}{\partial x^2} + \frac{\partial^2 u}{\partial y^2} \right) - \gamma \frac{\partial u}{\partial t}$$
   - **Interaction**: Click/drag to disturb water surface; add reflective obstacles or double slits to observe wave interference.

6. **`karplus-strong` (Physical String Modeling Synthesis)**
   - **Domain**: Digital Signal Processing & Physical Acoustic Modeling.
   - **Concept**: Simulates acoustic guitar, harp, and cello strings using short bursts of white noise fed through an interpolated delay line with a low-pass loss filter ($y[n] = \alpha \frac{x[n] + x[n-1]}{2}$).
   - **Interaction**: Multi-string interactive fretboard plucked via mouse drag or keyboard.

7. **`mandelbrot-orbit-traps` (Fractal Escape-Time & Distance Estimation)**
   - **Domain**: Complex Analysis & Dynamical Systems.
   - **Concept**: High-speed Mandelbrot and Julia set generator using continuous potential smooth shading, orbit trap geometric coloring (cross, circle, point traps), and interactive pan/zoom.

8. **`bloch-sphere-quantum` (Single-Qubit Gate Simulator)**
   - **Domain**: Quantum Computing & Linear Algebra.
   - **Concept**: Interactive 3D Bloch sphere representation of a pure quantum state $|\psi\rangle = \cos(\theta/2)|0\rangle + e^{i\phi}\sin(\theta/2)|1\rangle$. Apply Hadamard ($H$), Pauli ($X, Y, Z$), and Phase ($S, T$) gates with animated spherical trajectory and measurement projection.

9. **`turing-tape-vm` (1D Universal Turing Machine & Busy Beaver)**
   - **Domain**: Theoretical Computer Science & Computability.
   - **Concept**: Physical tape visualizer with animated read/write head, state table editor, and preloaded historical programs (Binary Incrementer, Palindrome Checker, 3-state and 4-state Busy Beaver champions).

10. **`neural-cellular-automata` (Morphogenetic Self-Repairing Automata)**
    - **Domain**: Artificial Life & Differentiable Computing.
    - **Concept**: A cellular automaton parametrized by small convolutional filters trained to grow, stabilize, and regenerate target images (like emojis or gecko sprites) when damaged by user erasure.
    - **Lore**: Demonstrates biological morphogenesis, self-healing materials, and distributed decentralized intelligence.

---

## 🚀 Execution Steps When Ready

1. Complete manual tuning & parameter sweet-spot testing for the current 32 sandboxes.
2. Draft architecture specs and verify WebAudio/Canvas2D performance budget for the 10 candidate experiments.
3. Incrementally synthesize components, localized lore resources, static routes, and VFS `.run` scripts in batches to achieve the **Target 42** milestone.
