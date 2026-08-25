# 🧪 Sandbox Ideas & Creative Computation Experiments

A curated catalog of eccentric, tactile, zero-jank interactive toy concepts designed for **yusufakcakaya.com**. Every concept is engineered to run at 60–120 FPS in pure Canvas, WebAudio, WebGL, or CSS transforms with **zero external NPM bloat**.

---

## 🌌 Category 1: Generative Physics & Chaos Toys

### 01. Double Pendulum Phase-Portrait Chaos Lab
- **The Concept**: A classic chaotic pendulum system where users can attach 1 to 5 linked arms with varying masses and lengths.
- **The Interaction**:
  - Drag to release pendulums with high velocity.
  - Long neon phosphorescent motion trails leave a hypnotic phase-space tapestry on a pitch-black canvas.
  - Multi-pendulum divergence mode: Spawn 100 pendulums separated by 0.0001 radians to visualize the butterfly effect unfolding live.
- **Tech Stack**: Pure Canvas 2D, Runge-Kutta 4th Order (RK4) integration, `#ffe600` / `#00f0ff` glow shaders.

### 02. Interactive Eulerian Fluid Dye Simulator (Navier-Stokes)
- **The Concept**: Real-time fluid velocity grid simulator where cursor movements inject colored dye and turbulent vorticity into the browser window.
- **The Interaction**:
  - Click & drag to paint swirling fluid currents with high-viscosity or low-viscosity presets (Water, Honey, Superfluid).
  - Obstacle mode: Drop circular and rectangular brutalist geometric obstacles into the flow to observe von Kármán vortex shedding.
  - Color paletting: Neo-brutalist acid neon, cyberpunk thermal, monochrome ink diffusion.
- **Tech Stack**: 2D Grid Navier-Stokes solver (Jos Stam method) or WebGL fragment shader, zero dependencies.

### 03. Soft-Body Jelly Mesh Sandbox
- **The Concept**: A physics sandbox with squishy, deformable elastic soft bodies and ragdoll meshes (Jelly Cubes, Wobbling Hexagons, Soft Letters that spell `FUSUY`).
- **The Interaction**:
  - Grab nodes, stretch them with elastic tension, and fling them against heavy brick walls and moving gears.
  - Slime fusion mode: Colliding jellies can merge or split apart based on strain stress limits.
  - Gravity knob, air resistance toggle, and bouncy floor dynamics.
- **Tech Stack**: Hooke's Law spring-mass lattice with Verlet integration in Canvas 2D.

### 04. Relativistic N-Body Gravity Sandbox
- **The Concept**: Orbital gravitational simulator allowing users to spawn stars, black holes, rogue planets, and asteroid belts.
- **The Interaction**:
  - Slingshot launch: Click and pull backward like an angry bird to sling orbital bodies into precise Lagrange points.
  - Black hole accretion disk simulation with gravitational lensing light distortion.
  - Time-lapse hyper-speed scrubber (1x to 10,000x) with collision fragmentation explosion particles.
- **Tech Stack**: Barnes-Hut quadtree algorithm or direct N² Verlet orbital mechanics.

---

## 🎹 Category 2: Zero-Jank Audio & Algorithmic Synthesis

### 05. Bytebeat Algorithmic Code Music Synth
- **The Concept**: A one-line algorithmic music generator where mathematical byte formulas (e.g. `((t*(t>>12|t>>8))&63&t>>4)`) produce intricate 8-bit chiptune melodies, techno beats, and ambient soundscapes.
- **The Interaction**:
  - Live interactive code editor with syntax highlighting and instant audio re-evaluation.
  - Real-time oscilloscope visualizer + spectrogram FFT waterfall display.
  - Curated library of famous Bytebeat classics (Kraken, 42-melody, Glitch Rave, 8-bit Bach).
- **Tech Stack**: WebAudio `AudioWorkletNode` or `ScriptProcessor` generating 8kHz/44.1kHz raw PCM streams.

### 06. Euclidean Polyrhythm Wheel & Drum Sequencer
- **The Concept**: An interactive geometric polyrhythm machine using Bjorklund’s Euclidean rhythm algorithm to distribute beats symmetrically across concentric rings.
- **The Interaction**:
  - Rotate nested circular rings (e.g. 3 against 4 against 7 against 11) with customized Kick, Snare, Hi-hat, FM Cowbell, and Acid Bass synth voices.
  - Visual spinning laser playhead with neon particle sparks whenever rings trigger simultaneous pulse hits.
  - Pitch & BPM quantizer, MIDI clock export, and Euclidean preset vault (African Bell, Cuban Tresillo, Balkan 7/8).
- **Tech Stack**: WebAudio API with scheduled high-precision clock oscillators, Canvas polar coordinate renderer.

### 07. Pointer-Velocity Theremin with Generative Delay
- **The Concept**: An ethereal microtonal synthesizer played purely through mouse/touch position and movement speed across the canvas.
- **The Interaction**:
  - X-Axis controls Pitch (continuous or scale-quantized: Japanese Hirajoshi, Minor Pentatonic, Cyber Synthwave).
  - Y-Axis controls Volume and Filter Cutoff Resonance.
  - Pointer Velocity controls Feedback Tape Delay and Reverb space.
  - Phosphorescent ripple ripples radiate outward from the pointer with glowing waveform ripples.
- **Tech Stack**: WebAudio `OscillatorNode` + `BiquadFilterNode` + `ConvolverNode` / Ping-Pong feedback delay loop.

### 08. Granular Audio Sample Shredder
- **The Concept**: An audio deconstruction tool that chops short sound clips into tiny micro-grains (10ms to 200ms) and scatters them in 2D space.
- **The Interaction**:
  - Drag cursor through a visual waveform to scan grains; pointer position controls grain position and pitch spray.
  - Built-in soundbank: Vintage modem screech, 808 sub bass, retro mechanical keyboard clack, vocal sample.
  - Time-stretch without pitch change and infinite ambient cloud drone generator.
- **Tech Stack**: WebAudio buffer slicing with overlapping Hanning window envelopes.

---

## 🧬 Category 3: Complex Systems & Cellular Worlds

### 09. Physarum Polycephalum (Slime Mold Colony)
- **The Concept**: Agent-based emergence model simulating the intelligent foraging behavior of biological slime mold (*Physarum*).
- **The Interaction**:
  - 100,000 microscopic agents navigate sensory fields, deposit chemo-attractant trails, and organically solve mazes.
  - Click to drop nutrient food pellets; watch the colony rapidly construct hyper-efficient biological transport networks between them.
  - Trail decay rate, sensor angle, and turn-speed knobs.
- **Tech Stack**: WebGL GPGPU fragment shader or high-performance typed array Canvas particle engine.

### 10. SmoothLife (Continuous 2D Cellular Automata)
- **The Concept**: A generalization of Conway's Game of Life to continuous space, continuous time, and continuous state values.
- **The Interaction**:
  - Instead of pixelated blocks, cells form organic, amoeba-like membranes that wiggle, pulsate, divide, and glide like living microorganisms.
  - Interactive brush tool to inject fluid perturbations and observe spontaneous self-organization.
  - Multiple mathematical kernel modes: Gliders, pulsating hearts, fluid spirals.
- **Tech Stack**: WebGL 2D Fast Fourier Transform (FFT) convolution or multi-pass fragment shader.

### 11. Abelian Sandpile Avalanche Simulation
- **The Concept**: A mathematical self-organized criticality model where grains of sand are dropped onto a 2D grid. When a cell exceeds 4 grains, it topples onto its 4 neighbors, triggering fractal avalanche cascades.
- **The Interaction**:
  - Drop continuous streams of sand in the center or anywhere on the board.
  - Color-coded grain states generate striking, intricate Apollonian gasket fractal patterns.
  - Avalanche magnitude histogram counter charting power-law $1/f$ distribution in real-time.
- **Tech Stack**: 2D Uint8Array state buffer with double-buffered step solver and direct ImageData pixel blitting.

### 12. Langton's Ant Multiverse
- **The Concept**: A 2D Turing machine automaton where multiple colorful "ants" navigate a grid, flipping cell states and turning 90 degrees based on deterministic rules.
- **The Interaction**:
  - Multi-state generalized rule builder (e.g. `LRRL`, `LLRRRLRLR`, `RLR`) yielding wild symmetric spirals, highway builders, and chaotic city structures.
  - Multi-ant collisions where different ant species interact and battle for grid dominance.
  - Zoom & pan camera with heat-map trail intensity.
- **Tech Stack**: Canvas 2D bitmap blitter, customizable state string compiler.

---

## 🔮 Category 4: Weird Web & Visual Raycasting Toys

### 13. Real-Time ASCII Webcam & Video Raycaster
- **The Concept**: An instant, high-contrast matrix and neo-brutalist ASCII converter that turns your camera feed or video into live ASCII/Braille characters.
- **The Interaction**:
  - Character sets: Classic 70-character density gradient, Braille unicode high-density dots, retro green-phosphor CRT terminal, or neo-brutalist glyphs.
  - Brightness, contrast, edge-detection Sobel filters, and audio-reactive color jitter.
  - Snapshot export: Save ASCII art as plain text (`.txt`) or vector SVG sticker.
- **Tech Stack**: `getUserMedia` video capture + Canvas 2D pixel luminance mapping with monospace font rendering.

### 14. Raymarched Signed Distance Function (SDF) 3D Shader Playground
- **The Concept**: Pure mathematical 3D rendering in a single fragment shader without 3D models or polygons.
- **The Interaction**:
  - Morphing Mandelbulb fractals, infinite repetition geometry, glowing wireframe cyber-toruses, and soft shadows.
  - Rotate scene via mouse drag; mouse wheel controls focal length and spatial distortion.
  - Real-time parameter sliders: Iteration depth, ambient occlusion, specular glow color, raymarching step count.
- **Tech Stack**: WebGL 1/2 single quad fragment shader, zero Three.js/Babylon bloat.

### 15. 3D Neo-Brutalist Physics Toybox Room
- **The Concept**: An isometric or perspective 3D physics playroom made of thick neo-brutalist geometric blocks, bouncing spheres, and wooden dominoes.
- **The Interaction**:
  - Throw balls into stacks of boxes, trigger chain-reaction Rube Goldberg machines.
  - Low-gravity mode, magnetic attractor ball, and explosion detonator button.
  - Rendered with bold black wireframe borders, neon yellow/cyan/pink faces, and drop shadows.
- **Tech Stack**: Lightweight micro-3D math engine or pure Canvas perspective projection.

### 16. Dial-up Modem FSK Audio-Visual Handshake Decoder
- **The Concept**: An interactive retro-telecom simulator replicating the iconic V.90 56k dial-up connection handshake sound and constellation constellation diagram.
- **The Interaction**:
  - Type text into a terminal; listen to the modem synthesize the dual-tone multi-frequency (DTMF) tones, frequency-shift keying (FSK), and QAM constellations.
  - Visual constellation scatter plot (I/Q phase plane) rendering data packet constellations in real time.
- **Tech Stack**: WebAudio multi-oscillator synthesis + FFT constellation canvas.

---

## 🎮 Category 5: Tactile Mini-Games & Cryptic Toys

### 17. Core Wars In-Browser Bytecode Arena (Redcode)
- **The Concept**: A programming battle arena where two simple assembler programs (warriors like *Imp*, *Dwarf*, *Gemini*) run in a shared circular memory space, trying to crash each other.
- **The Interaction**:
  - Visual memory map (64x64 grid of instructions) showing colored memory read/write pointers marching across RAM.
  - Load pre-built warriors or write your own 5-line Redcode virus in a live editor.
  - Step-by-step debugger with execution speed slider.
- **Tech Stack**: Pure TypeScript Redcode virtual machine interpreter + Canvas memory visualizer.

### 18. Chrono-Sokoban with Rewind Time-Travel Clone Parado
- **The Concept**: A retro grid puzzle where you play alongside ghost recordings of your past self to hold pressure plates and push heavy power cells.
- **The Interaction**:
  - Record your moves for 10 seconds, then hit Rewind; a neon holographic clone repeats your path while you solve the second half of the puzzle!
  - 10 handcrafted mini puzzle chambers with upbeat chiptune feedback.
- **Tech Stack**: Vanilla 2D tile grid engine, array action timeline recorder.

### 19. Optical Laser & Mirror Ray Reflection Puzzle
- **The Concept**: A physics puzzle where you rotate laser emitters, prisms, beam-splitters, and color filters to light up target sensors across a cybernetic circuit board.
- **The Interaction**:
  - Drag and rotate mirrors; watch laser beams bounce at exact angles with Snell's law refraction through glass lenses.
  - Color mixing: Combine Red, Green, and Blue laser beams to produce White laser activation keys.
- **Tech Stack**: 2D ray-segment intersection math in Canvas.

### 20. Conway's Game of Life Roguelike Dungeon Crawler
- **The Concept**: A turn-based grid mini-game where the dungeon walls and enemies are governed by active Game of Life cellular automata patterns.
- **The Interaction**:
  - Every step you take advances the Life grid by 1 generation.
  - Glider cannons act as turret traps; pulsar cells act as rotating laser shields.
  - Place blocks (`gliders`, `blinkers`) from your inventory to manipulate the dungeon landscape!
- **Tech Stack**: 2D tile matrix with Conway step resolver.

---

## 🚀 Recommended Next Sandboxes to Build

| Priority | Sandbox Concept | Core Vibe | Complexity | Tech |
| :--- | :--- | :--- | :--- | :--- |
| **P1** | **Bytebeat Code Synthesizer** | 8-bit algorithmic live-coding music | Low | WebAudio Worklet + Canvas FFT |
| **P2** | **Double Pendulum Phase Portrait** | Hypnotic chaotic physics trails | Low-Med | RK4 Integrator + Canvas 2D |
| **P3** | **Euclidean Polyrhythm Machine** | Tactile geometric drum circles | Medium | WebAudio Scheduler + Canvas Polar |
| **P4** | **ASCII Video / Image Raycaster** | Real-time neo-brutalist camera filter | Low | WebRTC + 2D Pixel Mapper |
| **P5** | **Navier-Stokes Fluid Dye Mixer** | Swirling colorful fluid dynamics | Med-High | WebGL Shader or Grid Solver |
