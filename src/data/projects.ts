export type ProjectCategory = 'sandbox' | 'deployed' | 'concept' | 'tool';
export type ProjectStatus = 'live' | 'experimental' | 'wip' | 'archived';

export interface ProjectItem {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  category: ProjectCategory;
  status: ProjectStatus;
  tags: string[];
  href: string;
  isExternal: boolean;
  repoUrl?: string;
  badge?: string;
  accentColor: string;
  featured: boolean;
  year: string;
  stats?: { label: string; value: string }[];
}

export const projects: ProjectItem[] = [
  // Interactive Sandboxes (Internal Routes - Self Developed)
  {
    id: "particle-physics",
    title: "Particle Physics Lab",
    subtitle: "2D Canvas Simulation Engine",
    description: "An interactive particle sandbox featuring gravity wells, vortex forces, multi-emitters, collision dynamics, and kinetic turbulence.",
    category: "sandbox",
    status: "live",
    tags: ["Canvas2D", "Physics", "Zero-Dep", "Interactive"],
    href: "/sandboxes/particle-physics",
    isExternal: false,
    badge: "INTERACTIVE TOY",
    accentColor: "#ffe600",
    featured: true,
    year: "2026",
    stats: [
      { label: "Max Particles", value: "3,000" },
      { label: "Frame Rate", value: "60 FPS" },
      { label: "Preset Modes", value: "6 Types" }
    ]
  },
  {
    id: "cellular-automata",
    title: "Cellular Automata Art",
    subtitle: "Generative Grid Matrix",
    description: "Conway's Game of Life and multi-rule emergence simulator (HighLife, Seeds, Day & Night) with pattern stamps and gradient heatmaps.",
    category: "sandbox",
    status: "live",
    tags: ["Generative Art", "Algorithms", "Simulation", "Canvas"],
    href: "/sandboxes/cellular-automata",
    isExternal: false,
    badge: "GENERATIVE TOY",
    accentColor: "#00f0ff",
    featured: true,
    year: "2026",
    stats: [
      { label: "Rule Sets", value: "5 Rules" },
      { label: "Pattern Library", value: "10+ Stamps" },
      { label: "Grid Density", value: "Toroidal" }
    ]
  },
  {
    id: "boids-swarm",
    title: "Boids Swarm & Predator Lab",
    subtitle: "Emergent Flocking Intelligence",
    description: "Craig Reynolds' emergent swarm simulation modeling Separation, Alignment, and Cohesion with cursor food bait and hunting hawk predators.",
    category: "sandbox",
    status: "live",
    tags: ["Swarm AI", "Emergence", "Vector Math", "Canvas2D"],
    href: "/sandboxes/boids",
    isExternal: false,
    badge: "SWARM TOY",
    accentColor: "#a3e635",
    featured: true,
    year: "2026",
    stats: [
      { label: "Flock Entities", value: "150 Boids" },
      { label: "Predators", value: "Active" },
      { label: "Forces", value: "Reynolds 3-Law" }
    ]
  },
  {
    id: "chiptune-synth",
    title: "8-Bit Chiptune Tracker",
    subtitle: "WebAudio Step Sequencer & Synth",
    description: "In-browser 16-step polyphonic rhythm tracker and chiptune synth running native Web Audio API oscillators, pulse waves, and playable keyboard piano keys.",
    category: "sandbox",
    status: "live",
    tags: ["WebAudio", "DSP", "Chiptune", "Music Hack"],
    href: "/sandboxes/chiptune",
    isExternal: false,
    badge: "AUDIO TOY",
    accentColor: "#ff2a85",
    featured: true,
    year: "2026",
    stats: [
      { label: "Steps", value: "16-Step" },
      { label: "Waveforms", value: "Square/Saw/Noise" },
      { label: "Keyboard", value: "QWERTY Live" }
    ]
  },
  {
    id: "bytebeat-synth",
    title: "Bytebeat Code Synthesizer",
    subtitle: "Algorithmic Byte-Stream Music",
    description: "One-line mathematical C/JS formula music generator with live code compilation, dual FFT frequency analyzer, and phosphor oscilloscope.",
    category: "sandbox",
    status: "live",
    tags: ["Bytebeat", "WebAudio", "DSP", "Algorithms"],
    href: "/sandboxes/bytebeat",
    isExternal: false,
    badge: "ALGO SYNTH",
    accentColor: "#00f0ff",
    featured: true,
    year: "2026",
    stats: [
      { label: "Sample Rates", value: "8k - 44.1k" },
      { label: "Visualizer", value: "Oscilloscope" },
      { label: "Evaluation", value: "Live JS" }
    ]
  },
  {
    id: "double-pendulum",
    title: "Double Pendulum Chaos Lab",
    subtitle: "Lagrangian Mechanics & Divergence",
    description: "Lagrangian double pendulum simulation with numerical sub-stepping, phosphorescent light trails, and a 20-pendulum butterfly effect divergence mode.",
    category: "sandbox",
    status: "live",
    tags: ["Physics", "Chaos", "Lagrangian", "Canvas2D"],
    href: "/sandboxes/double-pendulum",
    isExternal: false,
    badge: "CHAOS TOY",
    accentColor: "#ffe600",
    featured: true,
    year: "2026",
    stats: [
      { label: "Solver", value: "Sub-step RK4" },
      { label: "Divergence", value: "20 Swarms" },
      { label: "Trails", value: "Phosphor" }
    ]
  },
  {
    id: "euclidean-rhythms",
    title: "Euclidean Polyrhythm Wheel",
    subtitle: "Bjorklund Geometric Drum Circle",
    description: "Concentric rotating polyrhythm machine using Bjorklund's Euclidean timing algorithm to generate world rhythms and analog synth pulses.",
    category: "sandbox",
    status: "live",
    tags: ["Polyrhythm", "Bjorklund", "WebAudio", "Drums"],
    href: "/sandboxes/euclidean-rhythms",
    isExternal: false,
    badge: "RHYTHM TOY",
    accentColor: "#a3e635",
    featured: true,
    year: "2026",
    stats: [
      { label: "Rings", value: "4 Tracks" },
      { label: "Algorithm", value: "Bjorklund" },
      { label: "Presets", value: "6 World Rhythms" }
    ]
  },
  {
    id: "ascii-cam",
    title: "ASCII Webcam Raycaster",
    subtitle: "Real-Time Glyph Luminance Filter",
    description: "Real-time 60 FPS video and camera to monospace ASCII / Braille character converter with copyable plain text snapshot export.",
    category: "sandbox",
    status: "live",
    tags: ["WebRTC", "ASCII", "Raycast", "Video"],
    href: "/sandboxes/ascii-cam",
    isExternal: false,
    badge: "WEBCAM TOY",
    accentColor: "#10b981",
    featured: true,
    year: "2026",
    stats: [
      { label: "Glyph Sets", value: "4 Palettes" },
      { label: "Privacy", value: "100% Local" },
      { label: "Export", value: "Plain Text" }
    ]
  },
  {
    id: "fluid-dynamics",
    title: "Eulerian Fluid Dye Mixer",
    subtitle: "Navier-Stokes Real-Time Simulation",
    description: "Incompressible Navier-Stokes fluid velocity grid simulation with Jos Stam stable advection and interactive neon dye momentum injection.",
    category: "sandbox",
    status: "live",
    tags: ["Fluid", "NavierStokes", "Physics", "Canvas2D"],
    href: "/sandboxes/fluid-dynamics",
    isExternal: false,
    badge: "FLUID TOY",
    accentColor: "#ff2a85",
    featured: true,
    year: "2026",
    stats: [
      { label: "Grid Size", value: "72x72 Eulerian" },
      { label: "Palettes", value: "4 Acid Dyes" },
      { label: "Stability", value: "Semi-Lagrangian" }
    ]
  },
  {
    id: "physarum-slime",
    title: "Physarum Slime Mold",
    subtitle: "Biological Transport Network",
    description: "Agent-based biological transport network emergence modeling 30,000 chemo-attractant foraging agents and optimal Steiner trees.",
    category: "sandbox",
    status: "live",
    tags: ["Biology", "Agents", "Emergence", "Canvas2D"],
    href: "/sandboxes/physarum",
    isExternal: false,
    badge: "BIO TOY",
    accentColor: "#a3e635",
    featured: true,
    year: "2026",
    stats: [
      { label: "Agents", value: "30,000 Units" },
      { label: "Model", value: "Jeff Jones" },
      { label: "Behavior", value: "Chemotaxis" }
    ]
  },
  {
    id: "abelian-sandpile",
    title: "Abelian Sandpile Avalanche",
    subtitle: "Self-Organized Criticality",
    description: "Bak-Tang-Wiesenfeld self-organized criticality simulator producing spontaneous fractal cascades and power-law avalanche avalanches.",
    category: "sandbox",
    status: "live",
    tags: ["Fractals", "Criticality", "Math", "Canvas2D"],
    href: "/sandboxes/sandpile",
    isExternal: false,
    badge: "FRACTAL TOY",
    accentColor: "#ffe600",
    featured: true,
    year: "2026",
    stats: [
      { label: "Grid Size", value: "180x180" },
      { label: "Dynamics", value: "1/f Power Law" },
      { label: "Property", value: "Abelian Group" }
    ]
  },
  {
    id: "langtons-ant",
    title: "Langton's Ant Multiverse",
    subtitle: "2D Universal Turing Machine",
    description: "Two-dimensional Turing automaton simulator supporting generalized multi-state rule strings and multi-ant species colonies.",
    category: "sandbox",
    status: "live",
    tags: ["Turing", "Automata", "Emergence", "Canvas2D"],
    href: "/sandboxes/langtons-ant",
    isExternal: false,
    badge: "TURING TOY",
    accentColor: "#ff2a85",
    featured: true,
    year: "2026",
    stats: [
      { label: "Grid Size", value: "240x240" },
      { label: "Compiler", value: "Multi-State" },
      { label: "Speed", value: "500x Max" }
    ]
  },
  {
    id: "smoothlife",
    title: "SmoothLife Continuous Automata",
    subtitle: "Continuous Amoeba Membranes",
    description: "Stephan Rafler's continuous 2D cellular automata modeling organic amoeba-like membranes, pulsating gliders, and self-organizing cells.",
    category: "sandbox",
    status: "live",
    tags: ["Continuous", "Automata", "Life", "Bio"],
    href: "/sandboxes/smoothlife",
    isExternal: false,
    badge: "AMOEBA TOY",
    accentColor: "#00f0ff",
    featured: true,
    year: "2026",
    stats: [
      { label: "Space", value: "Continuous 2D" },
      { label: "Kernels", value: "Rafler Rules" },
      { label: "State", value: "Float [0, 1]" }
    ]
  },
  {
    id: "softbody-jelly",
    title: "Soft-Body Jelly Physics",
    subtitle: "Hooke's Spring Lattice Simulation",
    description: "Interactive 2D deformable soft-body elastic mesh physics simulation with Verlet numerical integration and deformable letters.",
    category: "sandbox",
    status: "live",
    tags: ["Physics", "SoftBody", "Verlet", "Canvas2D"],
    href: "/sandboxes/softbody-jelly",
    isExternal: false,
    badge: "JELLY TOY",
    accentColor: "#ffe600",
    featured: true,
    year: "2026",
    stats: [
      { label: "Solver", value: "Verlet Integration" },
      { label: "Lattice", value: "Hooke's Springs" },
      { label: "Shapes", value: "FUSUY & Blobs" }
    ]
  },
  {
    id: "theremin-audio",
    title: "Pointer Delay Theremin",
    subtitle: "Continuous Optical Pitch & Filter",
    description: "Continuous microtonal pitch and filter frequency synthesizer with pointer velocity feedback delay and neon ripple shockwaves.",
    category: "sandbox",
    status: "live",
    tags: ["WebAudio", "Theremin", "DSP", "Quantizer"],
    href: "/sandboxes/theremin",
    isExternal: false,
    badge: "AUDIO TOY",
    accentColor: "#a855f7",
    featured: true,
    year: "2026",
    stats: [
      { label: "Scales", value: "4 Modes" },
      { label: "FX", value: "Tape Delay" },
      { label: "Pitch Range", value: "65 - 1200 Hz" }
    ]
  },
  {
    id: "granular-shredder",
    title: "Granular Sample Shredder",
    subtitle: "Micro-Acoustic Grain Cloud",
    description: "Granular sound synthesis engine slicing synthetic audio buffers into micro-grains (15ms–250ms) with spatial panning and pitch spray.",
    category: "sandbox",
    status: "live",
    tags: ["Granular", "DSP", "WebAudio", "Ambient"],
    href: "/sandboxes/granular-shredder",
    isExternal: false,
    badge: "GRAIN TOY",
    accentColor: "#00f0ff",
    featured: true,
    year: "2026",
    stats: [
      { label: "Grains/sec", value: "10 - 80" },
      { label: "Envelopes", value: "Hanning Bell" },
      { label: "Buffers", value: "4 Synth Banks" }
    ]
  },
  {
    id: "sdf-raymarcher",
    title: "3D SDF Shader Raymarcher",
    subtitle: "Signed Distance Function WebGL",
    description: "Mathematical 3D procedural shader playground evaluating Signed Distance Functions in WebGL with zero external 3D model assets.",
    category: "sandbox",
    status: "live",
    tags: ["WebGL", "Raymarch", "SDF", "Procedural"],
    href: "/sandboxes/sdf-raymarcher",
    isExternal: false,
    badge: "3D TOY",
    accentColor: "#ff2a85",
    featured: true,
    year: "2026",
    stats: [
      { label: "Renderer", value: "Screen Quad GL" },
      { label: "Geometries", value: "Torus/Pillars/Blob" },
      { label: "Assets", value: "0 MB (Pure Code)" }
    ]
  },
  {
    id: "gravity-nbody",
    title: "Relativistic N-Body Gravity",
    subtitle: "Orbital Mechanics & Chaos Swarm",
    description: "Gravitational orbital mechanics and chaotic N-body simulation featuring supermassive black hole accretion and stable 3-body figure-8 choreography.",
    category: "sandbox",
    status: "live",
    tags: ["Gravity", "NBody", "Physics", "Canvas2D"],
    href: "/sandboxes/gravity-nbody",
    isExternal: false,
    badge: "GRAVITY TOY",
    accentColor: "#ffe600",
    featured: true,
    year: "2026",
    stats: [
      { label: "Solver", value: "N-Body Sub-steps" },
      { label: "Choreography", value: "Figure-8 Stable" },
      { label: "Singularity", value: "Black Hole" }
    ]
  },
  {
    id: "modem-telecom",
    title: "V.90 56k Modem & QAM",
    subtitle: "Acoustic Handshake & Constellation",
    description: "Historical ITU-T V.90 56k dial-up audio handshake synthesizer, Bell 202 FSK carrier text transmitter, and QAM phase scatter visualizer.",
    category: "sandbox",
    status: "live",
    tags: ["Telecom", "FSK", "QAM", "WebAudio"],
    href: "/sandboxes/modem-telecom",
    isExternal: false,
    badge: "MODEM TOY",
    accentColor: "#00f0ff",
    featured: true,
    year: "2026",
    stats: [
      { label: "Handshake", value: "V.8 / V.34 DSP" },
      { label: "Constellation", value: "16/64-QAM" },
      { label: "Carrier", value: "Bell 202 FSK" }
    ]
  },
  {
    id: "barnsley-fern",
    title: "Barnsley Fern & IFS Fractals",
    subtitle: "Chaos Game & Affine Transformations",
    description: "Michael Barnsley's 4-matrix Iterated Function System chaos game simulator rendering biological self-similar fractal flora in real-time.",
    category: "sandbox",
    status: "live",
    tags: ["Fractals", "Chaos", "Math", "Canvas2D"],
    href: "/sandboxes/barnsley-fern",
    isExternal: false,
    badge: "FRACTAL TOY",
    accentColor: "#a3e635",
    featured: true,
    year: "2026",
    stats: [
      { label: "Throughput", value: "300k pts/sec" },
      { label: "Flora", value: "4 Species" },
      { label: "Model", value: "Affine IFS" }
    ]
  },
  {
    id: "chladni-plates",
    title: "Acoustic Chladni Plates",
    subtitle: "2D Harmonic Nodal Line Cymatics",
    description: "Ernst Chladni's 1787 acoustic standing wave resonance simulation on vibrating metal plates with synchronized WebAudio oscillator tones.",
    category: "sandbox",
    status: "live",
    tags: ["Acoustics", "Cymatics", "Physics", "WebAudio"],
    href: "/sandboxes/chladni-plates",
    isExternal: false,
    badge: "CYMATIC TOY",
    accentColor: "#00f0ff",
    featured: true,
    year: "2026",
    stats: [
      { label: "Sand Grains", value: "10,000 Units" },
      { label: "Harmonics", value: "N/M Eigenmodes" },
      { label: "Audio", value: "Sine Sync" }
    ]
  },
  {
    id: "reaction-diffusion",
    title: "Reaction-Diffusion Turing Patterns",
    subtitle: "Gray-Scott Chemical Morphogenesis",
    description: "Alan Turing's 1952 mathematical formulation for biological pattern formation simulating animal coat spots, zebra stripes, and mitosis.",
    category: "sandbox",
    status: "live",
    tags: ["Turing", "Morphogenesis", "Biology", "Canvas2D"],
    href: "/sandboxes/reaction-diffusion",
    isExternal: false,
    badge: "TURING TOY",
    accentColor: "#ff2a85",
    featured: true,
    year: "2026",
    stats: [
      { label: "Grid Size", value: "160x120" },
      { label: "Kinetics", value: "Nonlinear u·v²" },
      { label: "Patterns", value: "Spots/Stripes/Mitosis" }
    ]
  },
  {
    id: "delaunay-voronoi",
    title: "Delaunay & Voronoi Tessellation",
    subtitle: "Interactive Dual Geometric Mesh",
    description: "Computational geometry sandbox computing Bowyer-Watson Delaunay triangulations and dual Dirichlet Voronoi cell partitions at 60 FPS.",
    category: "sandbox",
    status: "live",
    tags: ["Geometry", "Voronoi", "Delaunay", "Canvas2D"],
    href: "/sandboxes/delaunay-voronoi",
    isExternal: false,
    badge: "GEOMETRY TOY",
    accentColor: "#ffe600",
    featured: true,
    year: "2026",
    stats: [
      { label: "Algorithm", value: "Bowyer-Watson" },
      { label: "Dual Layer", value: "Delaunay/Voronoi" },
      { label: "Relaxation", value: "Lloyd Centroids" }
    ]
  },
  {
    id: "audio-visualizer-3d",
    title: "3D Audio Waterfall & Lissajous Scope",
    subtitle: "3D FFT Spectrum Terrain & Phase",
    description: "Real-time 3D Fast Fourier Transform (FFT) waterfall spectrum terrain visualizer and stereo Lissajous phase oscilloscope with synth generators.",
    category: "sandbox",
    status: "live",
    tags: ["Audio3D", "FFT", "Lissajous", "DSP"],
    href: "/sandboxes/audio-visualizer-3d",
    isExternal: false,
    badge: "3D-AUDIO TOY",
    accentColor: "#00f0ff",
    featured: true,
    year: "2026",
    stats: [
      { label: "FFT Resolution", value: "128 Bins" },
      { label: "Terrain", value: "3D Waterfall" },
      { label: "Scope", value: "Lissajous X/Y" }
    ]
  },
  {
    id: "strange-attractors-3d",
    title: "Strange Attractors 3D Manifolds",
    subtitle: "Chaotic Differential Phase Spaces",
    description: "Interactive continuous non-linear differential flow visualizer with Aizawa, Lorenz, Thomas, and Rössler manifolds and Lyapunov audio sonification.",
    category: "sandbox",
    status: "live",
    tags: ["Chaos", "Attractors", "3D", "WebAudio", "Math"],
    href: "/sandboxes/strange-attractors-3d",
    isExternal: false,
    badge: "CHAOS TOY",
    accentColor: "#ff2a85",
    featured: true,
    year: "2026",
    stats: [
      { label: "Manifolds", value: "Aizawa/Lorenz/Thomas" },
      { label: "Integration", value: "Runge-Kutta 2" },
      { label: "Audio", value: "Velocity Synth" }
    ]
  },
  {
    id: "befunge-vm",
    title: "Befunge-93 2D Spatial VM",
    subtitle: "Self-Modifying Grid Computer",
    description: "A 2D esoteric programming virtual machine on an 80x25 toroidal grid with instruction pointer routing, stack metrics, and live self-modification.",
    category: "sandbox",
    status: "live",
    tags: ["Esolang", "VirtualMachine", "Befunge", "Computing"],
    href: "/sandboxes/befunge-vm",
    isExternal: false,
    badge: "ESOLANG TOY",
    accentColor: "#00f0ff",
    featured: true,
    year: "2026",
    stats: [
      { label: "Grid Size", value: "80x25 Torus" },
      { label: "Instruction Set", value: "Befunge-93" },
      { label: "Memory", value: "Self-Modifying" }
    ]
  },
  {
    id: "poincare-hyperbolic",
    title: "Poincaré Hyperbolic Disk",
    subtitle: "Non-Euclidean Poincaré Tesselations",
    description: "Interactive hyperbolic geometry in the Poincaré conformal disk model with real-time Möbius transformations and regular {p, q} Schläfli tilings.",
    category: "sandbox",
    status: "live",
    tags: ["NonEuclidean", "Hyperbolic", "Geometry", "Poincare"],
    href: "/sandboxes/poincare-hyperbolic",
    isExternal: false,
    badge: "GEOMETRY TOY",
    accentColor: "#a3e635",
    featured: true,
    year: "2026",
    stats: [
      { label: "Geometry", value: "Hyperbolic H²" },
      { label: "Transform", value: "Möbius Warp" },
      { label: "Tilings", value: "{p, q} Schläfli" }
    ]
  },
  {
    id: "quantum-walk",
    title: "Quantum Walk & Superposition",
    subtitle: "Wavefunction Interference & Collapse",
    description: "Discrete-time quantum random walk with Hadamard coin operator, ballistic O(t) speedup, and click-to-measure wavefunction collapse.",
    category: "sandbox",
    status: "live",
    tags: ["Quantum", "Superposition", "Interference", "Physics"],
    href: "/sandboxes/quantum-walk",
    isExternal: false,
    badge: "QUANTUM TOY",
    accentColor: "#00f0ff",
    featured: true,
    year: "2026",
    stats: [
      { label: "Lattice Size", value: "201 Sites" },
      { label: "Operator", value: "Hadamard Coin" },
      { label: "Observation", value: "Wave Collapse" }
    ]
  },
  {
    id: "lsystem-flora",
    title: "L-System Generative Flora",
    subtitle: "Lindenmayer Botany & Grammar",
    description: "Formal rewriting string grammars simulating fractal plants, dragon curves, and botanical growth with wind dynamics and harmonic Fibonacci chimes.",
    category: "sandbox",
    status: "live",
    tags: ["LSystem", "Generative", "Fractals", "Botany", "Grammar"],
    href: "/sandboxes/lsystem-flora",
    isExternal: false,
    badge: "BOTANY TOY",
    accentColor: "#a3e635",
    featured: true,
    year: "2026",
    stats: [
      { label: "Grammar", value: "Formal Rewrite" },
      { label: "Physics", value: "Dynamic Wind" },
      { label: "Audio", value: "Fibonacci Chimes" }
    ]
  },
  {
    id: "rule110-automata",
    title: "Rule 110 Turing Collider",
    subtitle: "Wolfram 1D Elementary Automata",
    description: "Stephen Wolfram's 256 elementary cellular automata with Rule 110 universal Turing computation, glider collisions, and background ether filtering.",
    category: "sandbox",
    status: "live",
    tags: ["CellularAutomata", "Wolfram", "TuringComplete", "Rule110"],
    href: "/sandboxes/rule110-automata",
    isExternal: false,
    badge: "TURING TOY",
    accentColor: "#ffe600",
    featured: true,
    year: "2026",
    stats: [
      { label: "Rule Range", value: "0 - 255" },
      { label: "Universality", value: "Rule 110 Turing" },
      { label: "Visuals", value: "Ether Filter" }
    ]
  },
  {
    id: "bifurcation-chaos",
    title: "Feigenbaum Bifurcation Tree",
    subtitle: "Universal Chaos & Infinite Zoom",
    description: "The Logistic map period-doubling bifurcation cascade to deterministic chaos with infinite zoom, Lyapunov exponent overlay, and chord sonification.",
    category: "sandbox",
    status: "live",
    tags: ["Chaos", "Bifurcation", "Feigenbaum", "Fractals"],
    href: "/sandboxes/bifurcation-chaos",
    isExternal: false,
    badge: "CHAOS TOY",
    accentColor: "#ff2a85",
    featured: true,
    year: "2026",
    stats: [
      { label: "Equation", value: "x = r·x·(1-x)" },
      { label: "Constant", value: "δ ≈ 4.6692" },
      { label: "Zoom", value: "10¹⁴x Deep" }
    ]
  },
  {
    id: "victory-proofer",
    title: "Victory Proofer",
    subtitle: "Cryptographic Proof-of-Victory Verifier",
    description: "HMAC-SHA256 mathematical proof verifier for subterranean Easter Egg solvers, unlocking certified victory certificates and quantum matrix streamers.",
    category: "sandbox",
    status: "live",
    tags: ["HMAC", "SHA256", "Cryptography", "EasterEgg", "ZeroJank"],
    href: "/sandboxes/victory-proofer",
    isExternal: false,
    badge: "CRYPTO VAULT",
    accentColor: "#ffe600",
    featured: true,
    year: "2026",
    stats: [
      { label: "Algorithm", value: "HMAC-SHA256" },
      { label: "Entropy", value: "32-bit Nonce" },
      { label: "Target", value: "Rabbithole 2" }
    ]
  },

  // Deployed Self-Developed Production Projects & Blog
  {
    id: "daginikmasa",
    title: "daginikmasa.com",
    subtitle: "No-Slop Handcrafted Longform Blog",
    description: "An intentional, no-slop digital garden and publishing space dedicated to handcrafted longform essays, systems thinking, and technical reflections.",
    category: "deployed",
    status: "live",
    tags: ["Writing", "Longform", "NoSlop", "Blog", "DigitalGarden"],
    href: "https://daginikmasa.com",
    isExternal: true,
    badge: "PERSONAL BLOG",
    accentColor: "#9d4edd",
    featured: true,
    year: "2026",
    stats: [
      { label: "Format", value: "Longform Posts" },
      { label: "Philosophy", value: "No-Slop Handcrafted" },
      { label: "Focus", value: "Essays & Tech" }
    ]
  },
  {
    id: "hepyeni",
    title: "hepyeni.net",
    subtitle: "Collaborative Media Recommendation & Circle Voting Engine",
    description: "Collaborative media recommendation, voting, and consumption tracker for groups (books, movies, music, podcasts) built with Next.js 16 App Router on Bun, React 19, and PocketBase (SQLite/WAL).",
    category: "deployed",
    status: "live",
    tags: ["Next.js", "Bun", "PocketBase", "SQLite", "MediaTracker", "React19"],
    href: "https://hepyeni.net",
    isExternal: true,
    repoUrl: "https://github.com/fusuycorp/hepyeni",
    badge: "PRODUCTION APP",
    accentColor: "#ffe600",
    featured: true,
    year: "2026",
    stats: [
      { label: "Runtime", value: "Bun 1.3" },
      { label: "Database", value: "PocketBase" },
      { label: "Providers", value: "TMDB/Spotify/Books" }
    ]
  },
  {
    id: "bountools",
    title: "Bountools & Archive",
    subtitle: "High-Throughput Academic Schedule & Search",
    description: "Distributed university scheduling engine, department catalog, and full-text search platform powered by FastAPI (4 replicas), Meilisearch v1.12, Redis caching, Postgres 16, and background sync worker daemons.",
    category: "deployed",
    status: "live",
    tags: ["FastAPI", "Meilisearch", "PostgreSQL", "Redis", "FullTextSearch"],
    href: "https://bountools.com",
    isExternal: true,
    repoUrl: "https://github.com/fusuycorp/boun-archive",
    badge: "PRODUCTION APP",
    accentColor: "#00f0ff",
    featured: true,
    year: "2026",
    stats: [
      { label: "Search Index", value: "Meilisearch" },
      { label: "API Replicas", value: "4x Instances" },
      { label: "Cache", value: "Redis 7" }
    ]
  },
  {
    id: "3d-filament-finder",
    title: "3D Filament Finder",
    subtitle: "Material Indexer & Live Price Tracker",
    description: "Ingestion daemon and search platform tracking 300+ 3D printing filament brands, pricing, material densities, and colors with Astro SSR storefront and FastAPI scraper backend.",
    category: "deployed",
    status: "live",
    tags: ["Astro", "FastAPI", "Meilisearch", "PostgreSQL", "Scraper"],
    href: "https://filament.bogazici.app",
    isExternal: true,
    repoUrl: "https://github.com/fusuycorp/3d-filament-finder",
    badge: "PRODUCTION APP",
    accentColor: "#ff2a85",
    featured: true,
    year: "2026",
    stats: [
      { label: "Aliases", value: "300+ Curated" },
      { label: "Storefront", value: "Astro SSR" },
      { label: "Search", value: "Meilisearch" }
    ]
  },
  {
    id: "geriden-com",
    title: "geriden.com",
    subtitle: "Recent History Context & 'Out of the Loop' Knowledge Base",
    description: "A contextual knowledge engine helping you catch up on missed or forgotten events, cultural shifts, and major developments from the past 5, 10, and 20 years.",
    category: "deployed",
    status: "live",
    tags: ["Retrospective", "History", "OutOfTheLoop", "KnowledgeBase", "CulturalMemory"],
    href: "https://geriden.com",
    isExternal: true,
    repoUrl: "https://github.com/fusuycorp/geriden.com",
    badge: "KNOWLEDGE ENGINE",
    accentColor: "#10b981",
    featured: true,
    year: "2026",
    stats: [
      { label: "Timeframe", value: "Past 5-10-20 Years" },
      { label: "Concept", value: "Out of the Loop" },
      { label: "Focus", value: "Contextual Recaps" }
    ]
  },
  {
    id: "uniyok-atlas",
    title: "YÖK Atlas Explorer",
    subtitle: "University Entrance Analytics Engine",
    description: "National university entrance score explorer and historical ranking analytics engine built with React SPA and FastAPI backend.",
    category: "deployed",
    status: "live",
    tags: ["FastAPI", "React", "Analytics", "DataScraping"],
    href: "https://atlas.bountools.com",
    isExternal: true,
    repoUrl: "https://github.com/fusuycorp/yokatlas-scrape",
    badge: "PRODUCTION APP",
    accentColor: "#38bdf8",
    featured: false,
    year: "2026",
    stats: [
      { label: "Scope", value: "All Universities" },
      { label: "Stack", value: "FastAPI + React" }
    ]
  },
  {
    id: "dot-agents",
    title: "fusuyfusuy/dot-agents",
    subtitle: "Public-Ready Tooling & Protocol Suite for Agentic Development",
    description: "Open-source tooling suite, rule engine, and protocol framework standardizing deterministic, high-velocity agentic pair-programming workflows.",
    category: "deployed",
    status: "live",
    tags: ["AI-Agents", "OpenSource", "Tooling", "Workflow", "CLI", "Automation"],
    href: "https://github.com/fusuyfusuy/dot-agents",
    repoUrl: "https://github.com/fusuyfusuy/dot-agents",
    isExternal: true,
    badge: "AGENT TOOLING",
    accentColor: "#ffe600",
    featured: true,
    year: "2026",
    stats: [
      { label: "Type", value: "Agent Tooling" },
      { label: "Access", value: "Open Source" },
      { label: "Focus", value: "Deterministic Workflows" }
    ]
  }
];

export const categories = [
  { id: "all", label: "ALL EXPERIMENTS", count: projects.length },
  { id: "deployed", label: "SELF-DEVELOPED APPS", count: projects.filter(p => p.category === 'deployed').length },
  { id: "sandbox", label: "TOY SANDBOXES", count: projects.filter(p => p.category === 'sandbox').length }
];
