# Next-Gen Zero-Jank Sandbox Roadmap

**Target Stack:** Raw HTML5 Canvas2D / WebGL2, WebAudio API, TypedArrays (`Float32Array`), zero external physics/engine dependencies, 60 FPS guaranteed.

---

## 1. ⚛️ Quantum Wave Packet Tunneling (`quantum-tunneling`)
- **Concept:** Visualizing quantum mechanical wave-particle duality and barrier penetration in real time.
- **Mathematical Model:** 
  - Time-dependent 1D/2D Schrödinger equation: $i\hbar \frac{\partial \psi}{\partial t} = -\frac{\hbar^2}{2m} \nabla^2 \psi + V(x, y) \psi$
  - Numerical solver: **Crank-Nicolson unitary finite-difference method** using tridiagonal matrix inversion (Thomas algorithm) to ensure probability density conservation $\int |\psi|^2 dx = 1$ without numerical dissipation.
- **Interactions:**
  - Draw custom potential barriers $V(x)$ with mouse/touch (single barrier, double well, periodic crystal lattice).
  - Fire Gaussian wave packets with tunable momentum $k_0$ and width $\sigma$.
  - Color-mapped phase angle $\arg(\psi)$ and brightness mapped to $|\psi|^2$.
  - WebAudio sound synthesis mapping probability flux transmission to resonant bell harmonics.

---

## 2. 💨 Lattice Boltzmann Aerodynamic Wind Tunnel (`aerodynamics-lbm`)
- **Concept:** Computational fluid dynamics (CFD) visualizing airflow, lift, drag, and von Kármán vortex streets.
- **Mathematical Model:**
  - **D2Q9 Lattice Boltzmann Model (LBM)** with Bhatnagar-Gross-Krook (BGK) single-relaxation-time collision operator:
    $$f_i(\mathbf{x} + \mathbf{e}_i \Delta t, t + \Delta t) = f_i(\mathbf{x}, t) - \frac{1}{\tau} [f_i(\mathbf{x}, t) - f_i^{eq}(\mathbf{x}, t)]$$
  - Bounce-back boundary conditions for arbitrary immersed solids.
- **Interactions:**
  - Place NACA airfoils, rotating cylinders (Magnus effect), or hand-drawn obstacles.
  - Toggle velocity vector streamlines, pressure gradient heatmaps, and curl/vorticity fields.
  - Dynamic Reynolds number slider with laminar-to-turbulent transition.

---

## 3. 🌿 Parametric 3D L-System Fractal Forest (`fractal-forest`)
- **Concept:** Procedural botany and recursive biological growth using formal grammar rewritings.
- **Mathematical Model:**
  - Context-free and stochastic Lindenmayer grammars (L-Systems):
    - Axiom: $X \to F[+X][-X]FX$, $F \to FF$ with branching angle $\theta \approx 25.7^\circ$
  - Euler-angle turtle graphics projected to 2D isometric/perspective with harmonic wind vector perturbation $\Delta \theta = A \sin(\omega t + \phi)$.
- **Interactions:**
  - Interactive mutation slider (stochastic tree, Barnsley fern, Sierpinski canopy, weeping willow).
  - Wind generator: blow into microphone or drag mouse to induce tree swaying with acoustic rustle audio.
  - Day/night cycle with seasonal leaf color shedding and cellular automata ground decay.

---

## 4. 💥 Voronoi Rigid-Body Shatter & Fracture Physics (`voronoi-fracture`)
- **Concept:** Destruction physics sandbox where 2D rigid geometry dynamically shatters into realistic glass/stone shards upon high-velocity impact.
- **Mathematical Model:**
  - Dynamic Fortune's Voronoi sweep-line algorithm or Delaunay triangulation centroid duals.
  - Separating Axis Theorem (SAT) for convex polygon-to-polygon collision detection.
  - Sequential impulse manifold resolution for friction, restitution, and rotational inertia tensor calculations.
- **Interactions:**
  - Throw wrecking balls, laser slicing rays, and gravity vortex bombs into glass towers.
  - Breakable glass sheets, concrete pillars, and gelatinous soft-fracture structures.
  - Mechanical fracture audio generated using FM synthesis and impulse noise bursts.
