import { TURING_LEARNING_EN } from "../sandboxes/labs/turing-tape-vm/meta.ts";

export interface SandboxResourceItem {
  title: string;
  type: "paper" | "rfc" | "book" | "article" | "tool";
  url: string;
  authorOrSource: string;
  description: string;
}

export interface SandboxExperimentPrompt {
  label: string;
  instruction: string;
  expectedResult: string;
  isPlus?: boolean;
}

export interface SandboxLearningData {
  id: string;
  title: string;
  tagline: string;
  historicalContext: string;
  mathFormula?: string;
  algorithmSummary: string;
  experiments: SandboxExperimentPrompt[];
  resources: SandboxResourceItem[];
}

export const sandboxResources: Record<string, SandboxLearningData> = {
  "particle-physics": {
    id: "particle-physics",
    title: "Particle Physics & Vector Kinetics",
    tagline:
      "Newtonian kinematics, Euler integration, and radial inverse-square gravity wells.",
    historicalContext:
      "Formulated in Isaac Newton's 'Philosophiae Naturalis Principia Mathematica' (1687), classical particle mechanics models discrete point masses subjected to net external force vectors.",
    mathFormula: "F = m · a = G · (m₁ · m₂) / r² - γ · v",
    algorithmSummary:
      "Simulates up to 10,000 discrete mass points with explicit Euler numerical integration. Forces include inverse-square gravity wells, rotational vortex cross-products, linear damping drag (γ is the per-frame drag coefficient in F = m·a = G·m₁·m₂/r² − γ·v), and 5 distinct relativistic/quantum/plasma regimes.",
    experiments: [
      {
        label: "Orbit Vortex Balance",
        instruction:
          "Select '🌀 VORTEX' mode, click the 'COSMOS' preset, and hold down your mouse near the canvas center.",
        expectedResult:
          "Particles gain angular momentum and lock into a stable galactic accretion disk.",
      },
      {
        label: "Kinetic Supernova Dispersal",
        instruction:
          "Select '💥 REPULSOR', set gravity strength to 3.5x, and click the 'SUPERNOVA' preset.",
        expectedResult:
          "Observe high-velocity outward particle shockwaves reflecting and dampening off the canvas boundary walls.",
      },
      {
        label: "Relativistic Kerr Polar Jets",
        instruction:
          "In '⚡ PLUS' mode, select '🌌 KERR JETS', and click the '⚡ PULSAR' preset.",
        expectedResult:
          "Observe particles entering the ergosphere get frame-dragged and violently re-erupted along perpendicular polar jet axes at 0.99c.",
        isPlus: true,
      },
      {
        label: "Quantum Corral Eigenstates",
        instruction:
          "In '⚡ PLUS' mode, switch to '🌊 PILOT WAVE', and select '⭕ CORRAL'.",
        expectedResult:
          "Watch bouncing droplet walkers surfing the 2D surface wave field self-organize into quantized Bessel-like rings inside the circular corral.",
        isPlus: true,
      },
      {
        label: "Tokamak Magnetic Pinch & Fusion",
        instruction:
          "In '⚡ PLUS' mode, switch to '⚡ TOKAMAK', and click the '💥 FUSION' preset.",
        expectedResult:
          "Observe dual-species ions and electrons gyrating in helical Lorentz orbits, emitting micro-fusion radiant flashes upon collision.",
        isPlus: true,
      },
      {
        label: "3-Body Galaxy Merger & Tidal Tails",
        instruction:
          "In '⚡ PLUS' mode, switch to '🌀 MERGER', and select '🌌 ANTENNAE' or '🎯 CARTWHEEL'.",
        expectedResult:
          "Watch three supermassive galactic cores gravitationally sling past each other, drawing 10,000 stellar particles into sweeping tidal bridges.",
        isPlus: true,
      },
    ],
    resources: [
      {
        title: "The Nature of Code: Particle Systems",
        type: "book",
        authorOrSource: "Daniel Shiffman",
        url: "https://natureofcode.com/particles/",
        description:
          "Foundational guide on programming force-driven particle systems and kinetic behaviors.",
      },
      {
        title: "Integration Basics (Verlet vs Euler)",
        type: "article",
        authorOrSource: "Glenn Fiedler (Gaffer on Games)",
        url: "https://gafferongames.com/post/integration_basics/",
        description:
          "Deep dive on numerical stability and symplectic time integration in game physics.",
      },
    ],
  },
  "cellular-automata": {
    id: "cellular-automata",
    title: "Cellular Automata & Generative Emergence",
    tagline:
      "Conway's Game of Life, HighLife, Seeds, and discrete 2D toroidal lattice state transitions.",
    historicalContext:
      "Devised by British mathematician John Horton Conway in 1970 and popularized by Martin Gardner in Scientific American, proving that universal computation (Turing completeness) can emerge from just 4 local rules.",
    mathFormula:
      "S_{t+1}(x, y) = f\\left(\\sum_{i,j \\in \\text{Moore}} S_t(x+i, y+j)\\right)",
    algorithmSummary:
      "Evaluates the 8-neighbor Moore neighborhood over a toroidal 2D grid using double-buffered Uint8Array memory, with support for multiple discrete rule spaces and 5 exotic morphological and continuous regimes.",
    experiments: [
      {
        label: "Gosper Glider Gun Stamp",
        instruction:
          "Select '🚀 GOSPER GUN' from the stamp library and press Play.",
        expectedResult:
          "Watch a stream of self-replicating gliders march infinitely across the toroidal canvas.",
      },
      {
        label: "HighLife Replicator Rule",
        instruction:
          "Switch algorithm rule to 'HighLife (B36/S23)', click '🧬 REPLICATOR (HIGHLIFE)', and press Play.",
        expectedResult:
          "Observe the 12-cell diamond replicator duplicate into 2 identical copies at generation 12, then 4 copies at generation 24.",
      },
      {
        label: "Lenia Continuous Orbium Soliton",
        instruction:
          "In '⚡ PLUS' mode, select '🌌 LENIA' and click the '🪐 ORBIUM' preset.",
        expectedResult:
          "Observe a continuous, self-organizing amoebic soliton organism smoothly crawling across the canvas using concentric Gaussian kernel growth fields.",
        isPlus: true,
      },
      {
        label: "Brian's Brain Neural Spiral Vortex",
        instruction:
          "In '⚡ PLUS' mode, select '🧠 BRIAN'S BRAIN' and click '🌀 SPIRAL VORTEX'.",
        expectedResult:
          "Watch 3-state firing/refractory waves self-assemble into rotating Belousov-Zhabotinsky spiral cores reminiscent of cardiac arrhythmia.",
        isPlus: true,
      },
      {
        label: "Wireworld Digital Clock & Logic Gates",
        instruction:
          "In '⚡ PLUS' mode, select '⚡ WIREWORLD' and click '⏱ CLOCK & GATES'.",
        expectedResult:
          "Observe electron heads and tails pulsing through copper conductor wires, demonstrating pure hardware logic and clock oscillations.",
        isPlus: true,
      },
      {
        label: "5-Species Cyclic Ecological Turbulence",
        instruction:
          "In '⚡ PLUS' mode, select '🌀 CYCLIC' and click '🌋 DEMON SEEDS'.",
        expectedResult:
          "Watch 5 competing species engage in cyclic predator-prey dominance waves, generating spinning crystal vortexes and fluid territorial boundaries.",
        isPlus: true,
      },
      {
        label: "Langton Turmite 4-Agent Highway",
        instruction:
          "In '⚡ PLUS' mode, select '🐜 TURMITES' and click '🛣 4-AGENT HIGHWAY'.",
        expectedResult:
          "Watch 4 autonomous internal-state Turing agents cooperatively construct rhythmic spiral highways and self-organizing grid barriers on the 2D lattice.",
        isPlus: true,
      },
    ],
    resources: [
      {
        title: "Conway's Game of Life (article)",
        type: "article",
        authorOrSource:
          "Wikipedia contributors (after Martin Gardner, Scientific American, 1970)",
        url: "https://en.wikipedia.org/wiki/Conway%27s_Game_of_Life",
        description:
          "Encyclopedic account of the rules, patterns, and history Gardner introduced to the world in 1970.",
      },
      {
        title: "Lenia: Biology of Artificial Life to Artificial Chemistry",
        type: "paper",
        authorOrSource: "Bert Wang-Chak Chan (Complex Systems, 2019)",
        url: "https://arxiv.org/abs/1812.05433",
        description:
          "Foundational paper formalizing continuous cellular automata, smooth growth functions, and soliton creatures.",
      },
      {
        title: "LifeWiki: Complete Pattern & Automata Catalog",
        type: "tool",
        authorOrSource: "ConwayLife Community",
        url: "https://conwaylife.com/wiki/",
        description:
          "Extensive encyclopedia of oscillators, spaceships, guns, and Turing machines in Life.",
      },
    ],
  },
  boids: {
    id: "boids",
    title: "Craig Reynolds Boids Swarm Intelligence & Topological Ecology",
    tagline:
      "Autonomous steering behaviors, topological starling murmurations, 3-species predator-prey dynamics, and atmospheric updrafts.",
    historicalContext:
      "Introduced by computer graphics pioneer Craig Reynolds at ACM SIGGRAPH 1987 in 'Flocks, Herds, and Schools: A Distributed Behavioral Model'. Later refined by Andrea Cavagna's STARFLAG project (PNAS 2010), proving that starlings interact topographically with their 7 nearest neighbors rather than within a metric radius.",
    mathFormula:
      "\\vec{F}_{net} = w_s \\vec{F}_{sep} + w_a \\vec{F}_{ali} + w_c \\vec{F}_{coh} + w_w \\vec{F}_{wind} + \\vec{F}_{target}",
    algorithmSummary:
      "Each autonomous boid computes separation (repulsion from close neighbors), alignment (steer towards average heading), and cohesion (steer towards center of mass). Accelerated by a spatial hash grid with support for 5 exotic ecological and aerodynamic regimes.",
    experiments: [
      {
        label: "Predator Hawk Panic Scattering",
        instruction:
          "Set Cursor Mode to '🦅 PREDATOR HAWK' and move mouse into the center of the dense flock.",
        expectedResult:
          "Observe the flock fracture into panicked micro-clusters performing rapid evasive flash expansion to escape the predator's kill radius.",
      },
      {
        label: "Murmuration Schooling Ribbon",
        instruction:
          "Select '🕊 MURMURATION' preset and observe autonomous ribbon turns.",
        expectedResult:
          "Boids form a synchronized fluid ribbon resembling a school of fish or starling cloud with high spatial coherence.",
      },
      {
        label: "Topological Starling Vortex (k=7 Neighbors)",
        instruction:
          "In '⚡ PLUS' mode, select '🕊️ STARLINGS' and click '🌪️ STARLING VORTEX'.",
        expectedResult:
          "Watch 600+ starlings interact topographically with exactly 7 nearest neighbors, producing dense 3D pseudo-depth banking and hypnotic ribbon vortices.",
        isPlus: true,
      },
      {
        label: "3-Species Apex Hawk War & Shield Escort",
        instruction:
          "In '⚡ PLUS' mode, select '🦅 HAWK HUNT' and click '⚔️ 3-SPECIES WAR'.",
        expectedResult:
          "Observe apex hawks dive-bombing prey clusters while guardian falcons intercept threats and form escort shields around vulnerable swifts.",
        isPlus: true,
      },
      {
        label: "Abyssal Bioluminescent Bloom",
        instruction:
          "In '⚡ PLUS' mode, select '✨ ABYSSAL' and click '🌊 ABYSSAL BLOOM'.",
        expectedResult:
          "Watch deep-sea marine organisms swim through viscous fluid, leaving phosphorescent trails and emitting bright luminescent flares during sudden angular turns.",
        isPlus: true,
      },
      {
        label: "Thermal Atmospheric Updraft Soaring",
        instruction:
          "In '⚡ PLUS' mode, select '🌪️ THERMAL' and click '🌀 GLIDER SPIRAL'.",
        expectedResult:
          "Observe soaring gliders navigate continuous Perlin wind turbulence vector fields and circle upward inside convective thermal updraft chimneys.",
        isPlus: true,
      },
    ],
    resources: [
      {
        title: "Flocks, Herds, and Schools: A Distributed Behavioral Model",
        type: "paper",
        authorOrSource: "Craig W. Reynolds (ACM SIGGRAPH 1987)",
        url: "https://www.red3d.com/cwr/boids/",
        description:
          "The original seminal paper that established artificial life flocking algorithms.",
      },
      {
        title: "Scale-free correlations in starling flocks",
        type: "paper",
        authorOrSource: "Andrea Cavagna et al. (PNAS 2010 / STARFLAG)",
        url: "https://www.pnas.org/doi/full/10.1073/pnas.1005766107",
        description:
          "Groundbreaking empirical physics study proving starling flocks interact topographically with k=7 neighbors.",
      },
      {
        title: "Collective Memory and Self-Organization in Large Groups",
        type: "paper",
        authorOrSource:
          "Iain D. Couzin et al. (Journal of Theoretical Biology 2002)",
        url: "https://doi.org/10.1006/jtbi.2002.3065",
        description:
          "Pioneering mathematical model of collective animal behavior and swarm intelligence regimes.",
      },
    ],
  },
  chiptune: {
    id: "chiptune",
    title: "WebAudio DSP, Sound Chip Emulation & 8-Bit Tracker",
    tagline:
      "Band-limited oscillator synthesis, pulse width modulation, SID resonant lowpass filter, and 2-operator FM synthesis.",
    historicalContext:
      "Emulates the iconic hardware sound chips of the 1980s and 90s: Bob Yannes' MOS Technology 6581 SID (Commodore 64, 1981), the Ricoh 2A03 APU (Nintendo Famicom/NES, 1983), the Sharp LR35902 (Game Boy DMG-01, 1989), the Yamaha YM2612 OPN2 (Sega Genesis, 1988), and Karsten Obarski's revolutionary 4-channel Ultimate Soundtracker on the Commodore Amiga (1987).",
    mathFormula:
      "s(t) = \\text{sign}\\big(\\sin(2\\pi f t) - (2D - 1)\\big), \\quad y_{\\text{FM}}(t) = A \\sin\\big(2\\pi f_c t + I \\sin(2\\pi f_m t)\\big), \\quad P(x) = x^{15} + x^{14} + 1",
    algorithmSummary:
      "Constructs 16/32-step polyphonic sequences with discrete band-limited oscillators. Implements variable duty cycle square waves ($D \\in \\{12.5\\%, 25\\%, 50\\%, 75\\%\\}$), 15-bit Galois LFSR pseudo-random shift registers for noise, resonant lowpass filter with adjustable $Q$, phase-modulated 2-operator FM pairs, and 60Hz arpeggiator chord multiplexing.",
    experiments: [
      {
        label: "CYBERPUNK Arpeggios",
        instruction:
          "Load the 'CYBERPUNK' preset, set Tempo to 140 BPM, and press play.",
        expectedResult:
          "Hear classic rapid square-wave arpeggios bouncing across octave intervals over a driving bassline.",
      },
      {
        label: "ARCADE BOSS Groove",
        instruction:
          "Load 'ARCADE BOSS', set Tempo to 160 BPM, and press play.",
        expectedResult:
          "Experience punchy syncopated combat grooves from the 16-step pattern matrix.",
      },
      {
        label: "SID 6581 Resonant Filter Sweep",
        instruction:
          "Switch to C64 SID chip, select the 'DUNGEON' preset, and sweep the Cutoff slider from 300Hz to 4000Hz with Resonance Q=12.",
        expectedResult:
          "Observe the iconic analog 12dB/octave lowpass filter resonance peak shaping the harmonic overtone series.",
        isPlus: true,
      },
      {
        label: "YM2612 FM Metallic Overtones",
        instruction:
          "Switch to SEGA FM chip, select the 'SPACE FM' preset, and compose a 32-step melody.",
        expectedResult:
          "Hear rich metallic bell spectra and glassy FM harmonics produced by phase-modulated carrier-modulator operators.",
        isPlus: true,
      },
      {
        label: "Amiga Paula Tracker & Bitcrusher",
        instruction:
          "Switch to AMIGA chip, select the 'CASTLEVANIA' preset, and lower the Bitcrusher slider to 4 bits.",
        expectedResult:
          "Hear crunchy low-resolution 8-bit quantization noise over the four-channel tracker pattern.",
        isPlus: true,
      },
      {
        label: "Game Boy Pulse Duty Timbres",
        instruction:
          "Switch to GAME BOY chip, select the 'MEGA MAN' preset, and try the 12% and 75% Duty buttons.",
        expectedResult:
          "Explore variable pulse duty-cycle timbres beyond standard square waves.",
        isPlus: true,
      },
    ],
    resources: [
      {
        title: "MOS 6581 Sound Interface Device (SID) Datasheet",
        type: "paper",
        authorOrSource: "Bob Yannes (MOS Technology, 1981)",
        url: "https://archive.6502.org/datasheets/mos_6581_sid.pdf",
        description:
          "Original engineering hardware specification for the Commodore 64 analog-digital hybrid synthesizer chip.",
      },
      {
        title: "Nintendo NES 2A03 Audio Processing Unit Reference",
        type: "rfc",
        authorOrSource: "NESdev Community",
        url: "https://www.nesdev.org/wiki/APU",
        description:
          "Exhaustive hardware technical documentation on pulse duty timers, triangle stepped DAC, and LFSR noise.",
      },
      {
        title:
          "The Synthesis of Complex Audio Spectra by Means of Frequency Modulation",
        type: "paper",
        authorOrSource: "John M. Chowning (Stanford CCRMA / JAES 1973)",
        url: "https://www.aes.org/e-lib/browse.cfm?elib=1954",
        description:
          "The seminal foundational paper introducing FM digital sound synthesis.",
      },
      {
        title: "W3C Web Audio API Specification",
        type: "rfc",
        authorOrSource: "W3C Audio Working Group",
        url: "https://www.w3.org/TR/webaudio/",
        description:
          "Official specification for hardware-accelerated DSP audio processing in the browser.",
      },
    ],
  },
  bytebeat: {
    id: "bytebeat",
    title: "Algorithmic Bytebeat Synthesizer",
    tagline:
      "One-line formula procedural byte-stream audio generation in C and JavaScript.",
    historicalContext:
      "Discovered by Finnish demoscene hacker Ville-Matias Heikkilä (viznut) in 2011, proving complex 8-bit compositions could be generated from single arithmetic formulas.",
    mathFormula:
      "x(t) = ((t \\times 5 \\;\\&\\; t >> 7) \\mid (t \\times 3 \\;\\&\\; t >> 10)) \\pmod{256}",
    algorithmSummary:
      "Evaluates an integer clock variable `t` at sample rates (8,000Hz to 44,100Hz), wrapping the resulting 8-bit integer to normalized float ranges for real-time DAC playback.",
    experiments: [
      {
        label: "Viznut DNB Rhythms",
        instruction:
          "Select 'Viznut DNB Beat' preset and lower sample rate to 8,000 Hz.",
        expectedResult:
          "Hear a crunching drum and bass breakbeat generated entirely from bitwise logic.",
      },
    ],
    resources: [
      {
        title: "Algorithmic Symphonies From One Line of C Code",
        type: "paper",
        authorOrSource: "Ville-Matias Heikkilä (viznut, 2011)",
        url: "https://canonical.org/~kragen/bytebeat/",
        description:
          "The original post that launched the worldwide bytebeat demoscene movement.",
      },
    ],
  },
  "double-pendulum": {
    id: "double-pendulum",
    title: "Lagrangian Double Pendulum & Chaos Theory",
    tagline:
      "Lagrange's equations of motion, Runge-Kutta 4th Order sub-stepping, and the butterfly effect.",
    historicalContext:
      "A quintessential model in nonlinear dynamics and deterministic chaos, demonstrating extreme sensitivity to initial conditions (Lyapunov exponent).",
    mathFormula:
      "\\frac{d}{dt}\\left(\\frac{\\partial L}{\\partial \\dot{\\theta}_i}\\right) - \\frac{\\partial L}{\\partial \\theta_i} = 0",
    algorithmSummary:
      "Solves coupled nonlinear second-order differential equations via 4th-Order Runge-Kutta (RK4) integration with 10 sub-steps per frame.",
    experiments: [
      {
        label: "100-Swarm Lyapunov Divergence Ribbon",
        instruction:
          "Switch to 100-LYAPUNOV regime and observe the ethereal glowing ribbon.",
        expectedResult:
          "100 coupled pendulums differing by only 0.00002 radians stretch exponentially into an organic phase-space ribbon.",
      },
      {
        label: "Real-Time Phase Space Poincaré Portrait",
        instruction:
          "Observe the bottom-right phase canvas plotting (θ₁, ω₁) in cyan and (θ₂, ω₂) in pink.",
        expectedResult:
          "Complex toroidal attractors and stroboscopic trajectory loops reveal deterministic chaos geometry.",
      },
      {
        label: "Fractal Flip-Time Basin Explorer",
        instruction:
          "Open the FRACTAL BASIN regime and click any coordinate on the 80x80 initial condition map.",
        expectedResult:
          "The pendulum launches instantly into the corresponding phase trajectory with matching flip time.",
      },
      {
        label: "⚡ 100-Pendulum Lyapunov Divergence Ribbon",
        instruction:
          "Unlock Plus Mode and select '100-Pendulum Lyapunov Ribbon' in the Plus Chaos Regime selector.",
        expectedResult:
          "Watch 100 coupled pendulums separated by $\\Delta\\theta_0 = 2\\times 10^{-5}$ rad stay synchronized briefly before tearing apart exponentially into a neon phase ribbon.",
        isPlus: true,
      },
      {
        label: "⚡ Harmonic Chaos Sonification",
        instruction:
          "Switch the Plus Chaos Regime to 'Harmonic Chaos Sonification' and enable HUD Audio.",
        expectedResult:
          "Angular velocities $(\\omega_1, \\omega_2)$ and sudden arm flips modulate dual WebAudio oscillators, turning deterministic chaos into reactive polyphonic timbre.",
        isPlus: true,
      },
    ],
    resources: [
      {
        title: "Classical Mechanics: Lagrangian Formulation",
        type: "book",
        authorOrSource: "Herbert Goldstein",
        url: "https://en.wikipedia.org/wiki/Double_pendulum",
        description:
          "Standard derivation of generalized coordinates and kinetic/potential Lagrangian mechanics.",
      },
    ],
  },
  "euclidean-rhythms": {
    id: "euclidean-rhythms",
    title: "Bjorklund's Euclidean Polyrhythms",
    tagline:
      "Nuclear physics timing algorithms generating world traditional musical rhythms.",
    historicalContext:
      "E. Bjorklund developed the algorithm in 2003 for neutron spallation timing at nuclear reactors. Godfried Toussaint discovered in 2005 that it generated almost all traditional world rhythms.",
    mathFormula:
      "E(k, n) = \\text{Bjorklund}(k \\text{ pulses}, n \\text{ steps})",
    algorithmSummary:
      "Evenly distributes `k` pulses over `n` time slots using repeated Euclidean remainder division.",
    experiments: [
      {
        label: "Cuban Tresillo vs Bossa Nova",
        instruction:
          "Set KICK to E(3, 8) (3 Hits / 8 Steps) and SNARE to E(5, 16).",
        expectedResult:
          "Hear the polyrhythmic syncopation of Afro-Cuban and Brazilian samba grooves.",
      },
    ],
    resources: [
      {
        title: "The Euclidean Algorithm Generates Traditional Musical Rhythms",
        type: "paper",
        authorOrSource: "Godfried Toussaint (McGill University, 2005)",
        url: "https://cgm.cs.mcgill.ca/~godfried/publications/banff.pdf",
        description:
          "The seminal ethnomusicological paper connecting Euclid's algorithm to world music.",
      },
    ],
  },
  "ascii-cam": {
    id: "ascii-cam",
    title: "ASCII Webcam Raycaster & Glyph Luminance",
    tagline:
      "Perceptual luminance weightings and monospace Braille glyph rasterization.",
    historicalContext:
      "Pioneered in the 1960s on teletype machines and line printers, ASCII art maps photometric brightness values to character typographical densities.",
    mathFormula: "Y = 0.299 R + 0.587 G + 0.114 B",
    algorithmSummary:
      "Downsamples real-time WebRTC camera streams and maps BT.601 perceptual luminance to density glyph arrays.",
    experiments: [
      {
        label: "Braille High-Definition Matrix",
        instruction:
          "Switch Character Palette to 'Unicode Braille' and turn on Invert.",
        expectedResult:
          "Experience ultra-crisp tactile terminal portraits with inverted phosphor contrast.",
      },
    ],
    resources: [
      {
        title: "ITU-R BT.601 Studio Encoding Parameters",
        type: "rfc",
        authorOrSource: "International Telecommunication Union",
        url: "https://www.itu.int/rec/R-REC-BT.601/",
        description:
          "Global standard for digital television color luminance coefficient weights.",
      },
    ],
  },
  "fluid-dynamics": {
    id: "fluid-dynamics",
    title: "Eulerian Fluid Dynamics & Jos Stam Solver",
    tagline:
      "Incompressible Navier-Stokes momentum equations and Stable Fluids semi-Lagrangian advection.",
    historicalContext:
      "Published by Jos Stam at ACM SIGGRAPH 1999, 'Stable Fluids' revolutionized real-time computer graphics by introducing unconditionally stable semi-Lagrangian advection.",
    mathFormula:
      "\\frac{\\partial \\mathbf{u}}{\\partial t} = -(\\mathbf{u} \\cdot \\nabla)\\mathbf{u} + \\nu \\nabla^2 \\mathbf{u} - \\frac{1}{\\rho}\\nabla p + \\mathbf{f}, \\quad \\nabla \\cdot \\mathbf{u} = 0",
    algorithmSummary:
      "Solves velocity diffusion, semi-Lagrangian back-tracing advection, and Gauss-Seidel pressure Poisson projection on a 72x72 Eulerian grid.",
    experiments: [
      {
        label: "Vortex Karman Street",
        instruction:
          "Set Viscosity low and drag continuous fast circular strokes in the center.",
        expectedResult:
          "Watch turbulent counter-rotating vortex eddies swirl and mix colored dye plumes.",
      },
      {
        label: "Plus-Mode Dye Fountain Storm",
        instruction:
          "In '⚡ PLUS' mode, let the 4-corner rotating dye fountains run and drag slow spirals through the center.",
        expectedResult:
          "Four autonomous pigment nozzles orbit dye into the tank while your strokes fold it into long-lived vortex filaments.",
        isPlus: true,
      },
    ],
    resources: [
      {
        title: "Stable Fluids",
        type: "paper",
        authorOrSource: "Jos Stam (ACM SIGGRAPH 1999)",
        url: "https://www.dgp.toronto.edu/public_user/stam/reality/Research/pdf/ns.pdf",
        description:
          "The landmark paper that made real-time fluid simulation stable at any time step.",
      },
      {
        title: "Real-Time Fluid Dynamics for Games",
        type: "article",
        authorOrSource: "Jos Stam (GDC 2003)",
        url: "https://www.dgp.toronto.edu/public_user/stam/reality/Research/pdf/GDC03.pdf",
        description:
          "Practical implementation guide with C code for grid-based fluid solvers.",
      },
    ],
  },
  physarum: {
    id: "physarum",
    title: "Physarum Polycephalum Slime Mold Colony",
    tagline:
      "Agent-based biological transport network emergence and chemotaxis computation.",
    historicalContext:
      "Modeled on the single-cell amoeboid organism *Physarum polycephalum*, which famously replicated the Tokyo rail network in a 2010 Science paper.",
    mathFormula:
      "\\text{Steer}(\\theta) = \\arg\\max_{\\phi \\in \\{-\\alpha, 0, \\alpha\\}} \\left( T(\\vec{x} + d \\cdot \\hat{u}_{\\theta + \\phi}) \\right)",
    algorithmSummary:
      "30,000 sensory agents sample 3 forward sensors in a chemical trail map, deposit chemo-attractants, and diffuse trails via 3x3 convolution.",
    experiments: [
      {
        label: "Steiner Tree Rail Network",
        instruction: "Drop 4 food pellets in a square around the colony.",
        expectedResult:
          "Watch the agents dissolve chaotic trails and construct the shortest optimal Steiner highway network between all 4 food sources.",
      },
    ],
    resources: [
      {
        title: "Rules for Biologically Inspired Adaptive Network Design",
        type: "paper",
        authorOrSource: "Atsushi Tero, Seiji Takagi, et al. (Science, 2010)",
        url: "https://www.science.org/doi/10.1126/science.1177894",
        description:
          "How slime mold designs transport networks with efficiency equal to human engineers.",
      },
      {
        title: "Characteristics of Pattern Formation in Physarum Model",
        type: "paper",
        authorOrSource: "Jeff Jones (Artificial Life, 2010)",
        url: "https://uwe-repository.worktribe.com/output/980579",
        description:
          "The foundational multi-agent algorithmic model for simulating slime mold emergence.",
      },
    ],
  },
  sandpile: {
    id: "sandpile",
    title: "Bak-Tang-Wiesenfeld Abelian Sandpile",
    tagline:
      "Self-organized criticality, 1/f power-law avalanches, and Apollonian fractal gaskets.",
    historicalContext:
      "Introduced by physicists Per Bak, Chao Tang, and Kurt Wiesenfeld in 1987 as the foundational model of Self-Organized Criticality (SOC).",
    mathFormula:
      "z(x, y) \\ge 4 \\implies z(x,y) \\leftarrow z(x,y) - 4, \\quad z(\\text{neighbors}) \\leftarrow z(\\text{neighbors}) + 1",
    algorithmSummary:
      "Iteratively relaxes grid cells with 4 or more grains by distributing to 4 orthogonal neighbors until the lattice reaches a sub-critical equilibrium.",
    experiments: [
      {
        label: "Apollonian Circle Emergence",
        instruction:
          "Select '⏳ DROP AT CENTER' and click '💥 +10K GRAINS' to observe toppling cascades.",
        expectedResult:
          "Observe the spontaneous formation of self-similar fractal circular patterns and Sierpinski triangles.",
      },
    ],
    resources: [
      {
        title: "Self-Organized Criticality: An Explanation of 1/f Noise",
        type: "paper",
        authorOrSource:
          "Per Bak, Chao Tang, Kurt Wiesenfeld (Physical Review Letters, 1987)",
        url: "https://journals.aps.org/prl/abstract/10.1103/PhysRevLett.59.381",
        description:
          "The landmark paper introducing self-organized criticality in statistical physics.",
      },
    ],
  },
  "langtons-ant": {
    id: "langtons-ant",
    title: "Langton's Ant & Generalized 2D Turing Machines",
    tagline:
      "Deterministic cellular automata, the 10,000-step highway transition, and Turing universality.",
    historicalContext:
      "Invented by artificial life pioneer Chris Langton in 1986. In 2000, Gajardo et al. proved that Langton's Ant is Turing complete.",
    mathFormula:
      "\\text{State}_{t+1} = (\\text{State}_t + 1) \\bmod N, \\quad \\theta_{t+1} = \\theta_t \\pm 90^\\circ",
    algorithmSummary:
      "Executes state transition lookups based on arbitrary user-provided rule strings (e.g. `RL`, `LLRR`, `LRRL`), rotating ant direction and advancing cell states.",
    experiments: [
      {
        label: "10k Step Highway Transition",
        instruction:
          "Set rule to 'RL', speed to 250x, and watch step count reach 10,000.",
        expectedResult:
          "After 10,000 steps of pure chaos, the ant suddenly builds an infinite repeating 104-step diagonal highway.",
      },
    ],
    resources: [
      {
        title: "Studying Artificial Life with Cellular Automata",
        type: "paper",
        authorOrSource:
          "Chris G. Langton (Physica D: Nonlinear Phenomena, 1986)",
        url: "https://www.sciencedirect.com/science/article/pii/016727898690237X",
        description: "The original paper introducing Langton's Ant.",
      },
    ],
  },
  smoothlife: {
    id: "smoothlife",
    title: "Stephan Rafler's SmoothLife",
    tagline:
      "Continuous space, continuous time, and continuous state generalization of Conway's Life.",
    historicalContext:
      "Formulated by German physicist Stephan Rafler in 2011, replacing discrete cellular grids with continuous circular spatial integrals and sigmoid transition functions.",
    mathFormula:
      "S(n, m) = \\sigma_2(n, \\sigma_1(m, 0.5, \\alpha_m)(b_1 - d_1) + d_1, \\dots, \\alpha_n)",
    algorithmSummary:
      "Calculates inner and outer concentric ring integrals at each pixel, computing differential state derivatives via smooth logistic functions.",
    experiments: [
      {
        label: "Self-Repairing Glider Organism",
        instruction:
          "Select 'Smooth Glider' and right-click (or Alt+drag) a small hole through its center.",
        expectedResult:
          "Watch the elastic outer membrane dynamically heal itself and resume swimming forward.",
      },
    ],
    resources: [
      {
        title: "SmoothLife: A Continuous Cellular Automaton",
        type: "paper",
        authorOrSource: "Stephan Rafler (ArXiv:1111.1567, 2011)",
        url: "https://arxiv.org/abs/1111.1567",
        description:
          "The original mathematical paper formulating continuous cellular automata.",
      },
    ],
  },
  "softbody-jelly": {
    id: "softbody-jelly",
    title: "Verlet Integration & Hooke's Elastic Lattice",
    tagline:
      "Deformable soft-body mesh physics, spring networks, and collision response.",
    historicalContext:
      "Loup Verlet introduced Verlet integration in 1967 for molecular dynamics. Thomas Jakobsen popularized it for video game ragdoll and soft-body physics in 2001.",
    mathFormula:
      "\\vec{x}_{t+\\Delta t} = 2\\vec{x}_t - \\vec{x}_{t-\\Delta t} + \\vec{a}\\Delta t^2, \\quad \\vec{F} = -k (\\|\\vec{x}_1 - \\vec{x}_2\\| - L_0) \\hat{u}",
    algorithmSummary:
      "Updates particle positions implicitly from velocity differences without explicit acceleration storage, relaxing spring distance constraints through multiple relaxation iterations.",
    experiments: [
      {
        label: "FUSUY Jelly Trampoline",
        instruction:
          "Spawn 'FUSUY Letters', grab the top of the 'U', drag upward and release.",
        expectedResult:
          "Watch elastic oscillations propagate through the spring mesh with damping reflections off the floor.",
      },
      {
        label: "Stiffness vs Damping Shootout",
        instruction:
          "Spawn 'Soft Wheel', set stiffness to FIRM with damping at 0.999, then hit FLING BURST. Repeat with SOFT stiffness and 0.950 damping.",
        expectedResult:
          "The firm wheel rings with long oscillation tails while the soft one slumps and settles almost immediately.",
      },
    ],
    resources: [
      {
        title: "Advanced Character Physics (Verlet Ragdolls)",
        type: "paper",
        authorOrSource: "Thomas Jakobsen (GDC 2001)",
        url: "https://web.archive.org/web/20070106173003/http://www.teknikus.dk/tj/gdc2001.htm",
        description:
          "The seminal game developer paper on position-based Verlet physics constraints.",
      },
    ],
  },
  theremin: {
    id: "theremin",
    title: "Optical Delay Theremin & Microtonal Synthesis",
    tagline:
      "Continuous pitch heterodyning, low-pass filter resonance, and velocity tape delay.",
    historicalContext:
      "Leon Theremin invented the electronic theremin in 1920 as the world's first gestural electronic instrument played without physical contact.",
    mathFormula:
      "f(x) = f_{min} \\cdot \\left(\\frac{f_{max}}{f_{min}}\\right)^x, \\quad y(t) = x(t) + g \\cdot y(t - \\tau)",
    algorithmSummary:
      "Maps 2D pointer coordinates exponentially to oscillator frequencies and biquad filter cutoffs with WebAudio feedback delay lines.",
    experiments: [
      {
        label: "Hirajoshi Tape Echo",
        instruction:
          "Select 'Hirajoshi (Japan)', set Delay to 75%, and move pointer in rapid circles.",
        expectedResult:
          "Generate haunting, evolving pentatonic ambient soundscapes with analog-style delay trails.",
      },
      {
        label: "⚡ Choir Vowel Formant Sweep",
        instruction:
          "Activate Plus Mode, choose 'Choir Vowel Formant' in Plus DSP Regime, and sweep vertically while holding a pitch.",
        expectedResult:
          "Dual resonant bandpass filters morph smoothly across A-E-I-O-U vocal formants along the Y axis.",
        isPlus: true,
      },
      {
        label: "⚡ Cyber FM Lead & Vibrato Modulation",
        instruction:
          "Select 'Cyber FM Lead' in Plus DSP Regime and raise the Plus Vibrato rate above 12 Hz.",
        expectedResult:
          "Carrier-modulator phase modulation paired with high-rate LFO vibrato produces metallic sci-fi leads and glassy sidebands.",
        isPlus: true,
      },
    ],
    resources: [
      {
        title: "The Design of the Theremin",
        type: "article",
        authorOrSource: "Robert Moog (Keyboard Magazine)",
        url: "https://en.wikipedia.org/wiki/Theremin",
        description:
          "Historical engineering analysis of LC oscillator beat-frequency heterodyning.",
      },
    ],
  },
  "granular-shredder": {
    id: "granular-shredder",
    title: "Granular Synthesis & Micro-Acoustics",
    tagline:
      "Hanning window envelopes, stochastic pitch spray, and buffer time-stretching.",
    historicalContext:
      "Pioneered in acoustic music by composer Iannis Xenakis (1971) and computer music pioneer Curtis Roads (1978).",
    mathFormula:
      "w(t) = \\frac{1}{2} \\left(1 - \\cos\\left(\\frac{2\\pi t}{D}\\right)\\right)",
    algorithmSummary:
      "Extracts short overlapping PCM audio grains (15ms to 250ms), applies raised-cosine windowing, and plays grains with randomized stereo pan and pitch rates.",
    experiments: [
      {
        label: "Ambient Shimmer Cloud",
        instruction:
          "Load 'Crystal Bells', set Grain Duration to 180ms, Density to 60/sec, and Pitch Spray to 0.8.",
        expectedResult:
          "Deconstruct crisp bell strikes into an ethereal, shimmering ambient cloud.",
      },
    ],
    resources: [
      {
        title: "Microsound",
        type: "book",
        authorOrSource: "Curtis Roads (MIT Press, 2001)",
        url: "https://mitpress.mit.edu/9780262681544/microsound/",
        description:
          "The definitive textbook on granular synthesis, pulsar synthesis, and time-scale modification.",
      },
    ],
  },
  "sdf-raymarcher": {
    id: "sdf-raymarcher",
    title: "3D Signed Distance Functions & Sphere Tracing",
    tagline:
      "Volumetric raymarching, procedural CSG boolean operations, and GPU fragment shaders.",
    historicalContext:
      "John C. Hart introduced Sphere Tracing in 1989. Inigo Quilez popularized Signed Distance Functions for the demoscene and Shadertoy.",
    mathFormula:
      "t_{k+1} = t_k + d(\\vec{p}_0 + t_k \\vec{d}), \\quad \\vec{n} = \\text{normalize}(\\nabla d(\\vec{p}))",
    algorithmSummary:
      "Executes a single fullscreen fragment shader in WebGL, marching rays through 3D mathematical fields until distance to surface boundary < 0.001.",
    experiments: [
      {
        label: "Infinite Brutalist Pillars",
        instruction:
          "Select 'Infinite Pillars' and drag mouse to tilt camera down the corridor.",
        expectedResult:
          "Fly through an infinite procedural architectural hall generated with modular spatial domain repetition.",
      },
    ],
    resources: [
      {
        title:
          "Sphere Tracing: A Geometric Method for the Visualization of Implicit Surfaces",
        type: "paper",
        authorOrSource: "John C. Hart (IEEE Visualization 1989)",
        url: "https://grail.cs.washington.edu/projects/implicit-surfaces/hart.pdf",
        description:
          "The seminal paper establishing raymarching with signed distance bounding spheres.",
      },
      {
        title: "Distance Functions & 3D Modeling",
        type: "article",
        authorOrSource: "Inigo Quilez (Shadertoy Creator)",
        url: "https://iquilezles.org/articles/distfunctions/",
        description:
          "Comprehensive mathematical library of primitives, operations, and lighting techniques.",
      },
    ],
  },
  "gravity-nbody": {
    id: "gravity-nbody",
    title: "Relativistic N-Body Gravity & Orbital Mechanics",
    tagline:
      "Pairwise gravitational summation, stable figure-8 choreography, and black hole accretion.",
    historicalContext:
      "Poincaré proved in 1887 that the general 3-body problem has no closed-form analytical solution, founding modern chaos theory. In 2000, Chenciner & Montgomery discovered the stable Figure-8 orbit.",
    mathFormula:
      "\\vec{a}_i = \\sum_{j \\ne i} \\frac{G m_j (\\vec{r}_j - \\vec{r}_i)}{(\\|\\vec{r}_j - \\vec{r}_i\\|^2 + \\epsilon^2)^{3/2}}",
    algorithmSummary:
      "Computes pairwise gravitational force vectors with Plummer softening ($\\epsilon$), tracking velocity vectors across sub-stepped leapfrog Euler timeframes.",
    experiments: [
      {
        label: "Figure-8 Chaos Perturbation",
        instruction:
          "Load 'Figure-8 3-Body' and click with mouse to inject a small 4th asteroid.",
        expectedResult:
          "Watch the delicately balanced 3-body loop suddenly undergo chaotic resonance and eject celestial bodies into deep space.",
      },
      {
        label: "Black-Hole Slingshot Assist",
        instruction:
          "Load the black-hole preset, then drag a slingshot vector from far away so it grazes the event horizon and release.",
        expectedResult:
          "The probe whips around the black hole on a hyperbolic bend, stealing orbital energy for a gravity assist.",
      },
    ],
    resources: [
      {
        title:
          "A Remarkable Periodic Solution of the Three-Body Problem in the Case of Equal Masses",
        type: "paper",
        authorOrSource:
          "Alain Chenciner & Richard Montgomery (Annals of Mathematics, 2000)",
        url: "https://arxiv.org/abs/math/0011268",
        description:
          "The mathematical proof and discovery of the stable zero-angular-momentum figure-8 choreography.",
      },
    ],
  },
  "modem-telecom": {
    id: "modem-telecom",
    title: "V.90 56k Modem DSP & QAM Constellations",
    tagline:
      "Quadrature Amplitude Modulation, Bell 202 Frequency Shift Keying, and ITU-T handshakes.",
    historicalContext:
      "The ITU-T V.90 recommendation (1998) enabled asymmetric 56 kbps digital downstream transmission over analog twisted-pair copper telephone lines.",
    mathFormula: "s(t) = I(t) \\cos(2\\pi f_c t) - Q(t) \\sin(2\\pi f_c t)",
    algorithmSummary:
      "Synthesizes dual-tone DTMF, 2100Hz V.8 answer tone, V.32bis phase reversals, and scrambler equalizing noise via native WebAudio oscillators.",
    experiments: [
      {
        label: "Bell 202 Text Transmission (slowed demo)",
        instruction:
          "Type 'HELLO WORLD' in the FSK input box and click '📡 TRANSMIT DATA (MODULATE)'.",
        expectedResult:
          "Hear the high-frequency chirp tones (1200Hz/2200Hz) as each 8-bit ASCII character is modulated in real-time at a slowed demo rate.",
      },
    ],
    resources: [
      {
        title: "ITU-T Recommendation V.90: 56,000 bit/s modems",
        type: "rfc",
        authorOrSource: "International Telecommunication Union (1998)",
        url: "https://www.itu.int/rec/T-REC-V.90/",
        description:
          "Official telecom specification for PCM and analog hybrid modems.",
      },
    ],
  },
  "barnsley-fern": {
    id: "barnsley-fern",
    title: "Barnsley Fern & Chaos Game Fractals",
    tagline:
      "Iterated Function Systems (IFS), affine matrices, and biological self-similarity.",
    historicalContext:
      "Michael Barnsley described the fern in his 1988 book 'Fractals Everywhere', proving that complex biological flora can be encoded into just 4 affine probability matrices.",
    mathFormula:
      "f_i(x, y) = \\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix} \\begin{bmatrix} x \\\\ y \\end{bmatrix} + \\begin{bmatrix} e \\\\ f \\end{bmatrix}",
    algorithmSummary:
      "Iteratively applies 1 of 4 affine 2D transformation matrices chosen according to probability distribution weights at 300,000 points per second.",
    experiments: [
      {
        label: "Cyclosorus Mutation",
        instruction:
          "Select 'Cyclosorus' preset, set 'Stem Mutation Bend' slider to 0.15 and 'Points/Frame' to 15,000.",
        expectedResult:
          "Watch the fronds curl into wind-swept spiral flora with realistic botanical curvature.",
      },
    ],
    resources: [
      {
        title: "Fractals Everywhere",
        type: "book",
        authorOrSource: "Michael Barnsley (Academic Press, 1988)",
        url: "https://en.wikipedia.org/wiki/Barnsley_fern",
        description:
          "The foundational textbook on Iterated Function Systems and fractal compression.",
      },
    ],
  },
  "chladni-plates": {
    id: "chladni-plates",
    title: "Acoustic Chladni Plates Standing Waves",
    tagline:
      "Resonant 2D vibration eigenmodes, acoustic nodal lines, and sand migration.",
    historicalContext:
      "German physicist Ernst Chladni published 'Entdeckungen über die Theorie des Klanges' in 1787, founding modern acoustic science by bowing violin strings against sand-dusted metal plates.",
    mathFormula:
      "w(x, y) = a \\sin\\left(\\frac{n \\pi x}{L}\\right) \\sin\\left(\\frac{m \\pi y}{L}\\right) + b \\sin\\left(\\frac{m \\pi x}{L}\\right) \\sin\\left(\\frac{n \\pi y}{L}\\right)",
    algorithmSummary:
      "Computes 2D acoustic standing wave nodal displacement fields, steering 10,000 sand grains down vibration gradients toward stationary zero-amplitude nodal lines.",
    experiments: [
      {
        label: "Harmonic Rose N=3, M=5",
        instruction:
          "Load preset 'N=3, M=5', turn on Audio, and click 'Scatter Sand'.",
        expectedResult:
          "Watch chaotic grains migrate into crisp symmetric 4-petal floral nodal rings while matching the synthesizer pitch.",
      },
    ],
    resources: [
      {
        title: "Discoveries in the Theory of Sound",
        type: "book",
        authorOrSource: "Ernst Chladni (1787)",
        url: "https://en.wikipedia.org/wiki/Ernst_Chladni",
        description:
          "Historical foundational treatise establishing cymatics and acoustic wave nodal lines.",
      },
    ],
  },
  "reaction-diffusion": {
    id: "reaction-diffusion",
    title: "Gray-Scott Chemical Morphogenesis",
    tagline:
      "Turing pattern formation, autocatalysis, and biological spot/stripe emergence.",
    historicalContext:
      "Alan Turing published 'The Chemical Basis of Morphogenesis' in 1952, proposing that reaction and diffusion of two chemical morphogens explains animal coat patterns and organism development.",
    mathFormula:
      "\\frac{\\partial u}{\\partial t} = D_u \\nabla^2 u - u v^2 + F(1 - u), \\quad \\frac{\\partial v}{\\partial t} = D_v \\nabla^2 v + u v^2 - (F + k) v",
    algorithmSummary:
      "Computes discrete 2D 5-point Laplacian spatial convolutions and nonlinear cubic reaction kinetics ($u v^2$) across contiguous typed arrays.",
    experiments: [
      {
        label: "Mitosis Cell Division",
        instruction:
          "Select 'Mitosis Division' preset and drag across the canvas.",
        expectedResult:
          "Watch individual chemical spots grow, elongate, pinch in the middle, and divide into daughter cells.",
      },
      {
        label: "⚡ Spiral Waves with 3D Sobel Relief",
        instruction:
          "Unlock Plus Mode, select '⚡ SPIRALS', switch palette to '⚡ Live Prismatic Spectrum', and enable '⚡ 3D SOBEL RELIEF'.",
        expectedResult:
          "Rotating Belousov-Zhabotinsky-like chemical spirals emerge with real-time normal-mapped surface relief and shifting prismatic color bands.",
        isPlus: true,
      },
      {
        label: "⚡ Auto-Mutating Morphogenesis Drift",
        instruction:
          "Enable '⚡ AUTO-MUTATE (F, k)' and set Mutation Speed near 1.2 while seeding '⚡ CRYSTAL' clusters.",
        expectedResult:
          "Continuous traversal across the Gray-Scott $(F, k)$ phase diagram smoothly morphs labyrinths into dividing spots, solitons, and crystalline networks.",
        isPlus: true,
      },
    ],
    resources: [
      {
        title: "The Chemical Basis of Morphogenesis",
        type: "paper",
        authorOrSource:
          "Alan M. Turing (Philosophical Transactions of the Royal Society, 1952)",
        url: "https://royalsocietypublishing.org/doi/10.1098/rstb.1952.0012",
        description:
          "Alan Turing's seminal paper introducing reaction-diffusion systems in biology.",
      },
      {
        title: "Complex Patterns in a Simple System (Gray-Scott)",
        type: "paper",
        authorOrSource: "John E. Pearson (Science, 1993)",
        url: "https://www.science.org/doi/10.1126/science.261.5118.189",
        description:
          "Comprehensive classification of spot, stripe, and spiral chaos phase spaces.",
      },
    ],
  },
  "delaunay-voronoi": {
    id: "delaunay-voronoi",
    title: "Delaunay Triangulation & Voronoi Duals",
    tagline:
      "Computational geometry, Bowyer-Watson empty circumcircles, and Dirichlet partitions.",
    historicalContext:
      "Boris Delaunay defined the triangulation in 1934 (maximizing minimum angles), while Georgy Voronoy formalized the dual nearest-neighbor spatial tessellation in 1908.",
    mathFormula:
      "(x - x_c)^2 + (y - y_c)^2 < R^2 \\implies \\text{In Circumcircle}",
    algorithmSummary:
      "Implements the Bowyer-Watson incremental insertion algorithm with circumcircle tests, computing dual Voronoi edges by connecting triangle circumcenters.",
    experiments: [
      {
        label: "Lloyd Centroid Relaxation",
        instruction: "Add 20 sites and repeatedly click 'Lloyd Step'.",
        expectedResult:
          "Watch irregularly shaped polygons smooth out into an optimal hexagonal honeycomb lattice.",
      },
    ],
    resources: [
      {
        title: "Sur la sphère vide (On the Empty Sphere)",
        type: "paper",
        authorOrSource:
          "Boris Delaunay (Bulletin de l'Académie des Sciences de l'URSS, 1934)",
        url: "https://en.wikipedia.org/wiki/Delaunay_triangulation",
        description:
          "The original mathematical paper defining the empty circumcircle property.",
      },
    ],
  },
  "audio-visualizer-3d": {
    id: "audio-visualizer-3d",
    title: "3D WebAudio Waterfall & Lissajous Scope",
    tagline:
      "Fast Fourier Transform (FFT) waterfall spectrum terrain and X/Y phase correlation.",
    historicalContext:
      "FFT was popularized by Cooley and Tukey in 1965. Jules Antoine Lissajous demonstrated harmonic curve intersections using mirrors in 1857.",
    mathFormula:
      "X_k = \\sum_{n=0}^{N-1} x_n \\cdot e^{-i 2\\pi k n / N}, \\quad x(t) = A \\sin(a t + \\delta), \\; y(t) = B \\sin(b t)",
    algorithmSummary:
      "Extracts real-time 128-bin FFT frequency spectrum slices and time-domain oscilloscope buffers, projecting historical slices onto a 3D isometric scrolling terrain.",
    experiments: [
      {
        label: "Lissajous Phase Ring",
        instruction: "Switch mode to 'Lissajous' and select 'Synthwave Arp'.",
        expectedResult:
          "Observe continuous geometric Lissajous phase loops breathing with the synth's stereo separation.",
      },
    ],
    resources: [
      {
        title:
          "An Algorithm for the Machine Calculation of Complex Fourier Series",
        type: "paper",
        authorOrSource: "James W. Cooley & John W. Tukey (1965)",
        url: "https://www.ams.org/journals/mcom/1965-19-090/S0025-5718-1965-0178586-1/",
        description:
          "The seminal paper establishing the Fast Fourier Transform (FFT) algorithm.",
      },
    ],
  },
  "strange-attractors-3d": {
    id: "strange-attractors-3d",
    title: "Strange Attractors & Chaotic Phase Manifolds",
    tagline:
      "Deterministic chaos, continuous differential flow, and Lyapunov sonification in 3D phase space.",
    historicalContext:
      "Edward Lorenz discovered the butterfly attractor in 1963 while modeling atmospheric convection. Masaya Aizawa, René Thomas, and Otto Rössler expanded the catalog of bounded chaotic topological manifolds.",
    mathFormula:
      "\\dot{x} = (z-b)x - dy, \\quad \\dot{y} = dx + (z-b)y, \\quad \\dot{z} = c + az - \\frac{z^3}{3} - (x^2+y^2)(1+ez) + fz x^3",
    algorithmSummary:
      "Integrates continuous non-linear differential equations using 2nd-order Runge-Kutta (Midpoint method). Rotates in 3D orbital space and maps phase velocities directly into polyphonic WebAudio frequency modulation.",
    experiments: [
      {
        label: "Aizawa Torus Collapse",
        instruction:
          "Select Aizawa Torus, set Speed to 2.0x, and rotate camera directly down the Z-axis.",
        expectedResult:
          "Observe particles funneling through the central quantum singularity before erupting into the outer toroidal shell.",
      },
    ],
    resources: [
      {
        title: "Deterministic Nonperiodic Flow",
        type: "paper",
        authorOrSource: "Edward N. Lorenz (1963)",
        url: "https://journals.ametsoc.org/view/journals/atsc/20/2/1520-0469_1963_020_0130_dnf_2_0_co_2.xml",
        description:
          "The foundational paper on the butterfly attractor and sensitive dependence on initial conditions.",
      },
    ],
  },
  "befunge-vm": {
    id: "befunge-vm",
    title: "Befunge-93 2D Self-Modifying Grid Virtual Machine",
    tagline:
      "Toroidal 2D spatial instruction matrix, self-modifying 'p'/'g' memory, and esoteric computation.",
    historicalContext:
      "Invented by Chris Pressey in 1993 with the explicit goal of creating a language as difficult to compile as possible by introducing a 2-dimensional instruction pointer and self-modifying code.",
    mathFormula:
      "\\text{IP}_{t+1} = (\\text{IP}_t + \\vec{v}) \\bmod (80, 25), \\quad \\text{Memory}(y, x) \\leftarrow v \\; \\text{via} \\; 'p'",
    algorithmSummary:
      "An 80x25 toroidal grid where the instruction pointer navigates four cardinal directions, pushing and popping from a LIFO stack, while using 'g' (get) and 'p' (put) to dynamically rewrite its own byte grid during execution.",
    experiments: [
      {
        label: "Self-Replicating Quine",
        instruction: "Select '02. Quine' and press '▶ RUN' at 300 Hz.",
        expectedResult:
          "Watch the instruction pointer read its own grid coordinates using 'g' and echo its exact source code into the STDOUT tape.",
      },
    ],
    resources: [
      {
        title: "Befunge-93 Language Specification",
        type: "paper",
        authorOrSource: "Chris Pressey (Cat's Eye Technologies, 1993)",
        url: "https://catseye.tc/view/befunge-93/doc/Befunge-93.markdown",
        description:
          "Original specification and instruction set architecture for the 2D Befunge virtual machine.",
      },
    ],
  },
  "poincare-hyperbolic": {
    id: "poincare-hyperbolic",
    title: "Poincaré Hyperbolic Disk & Non-Euclidean Tessellations",
    tagline:
      "Infinite hyperbolic geometry H², Möbius automorphisms, and regular {p, q} Schläfli tilings.",
    historicalContext:
      "Henri Poincaré introduced the conformal disk model in 1882. Geometers and artists like M.C. Escher (Circle Limit I–IV) used hyperbolic geometry to depict infinity within finite circular boundaries.",
    mathFormula:
      "d(z_1, z_2) = 2 \\operatorname{artanh} \\left| \\frac{z_1 - z_2}{1 - z_1 \\bar{z}_2} \\right|, \\quad z \\mapsto \\frac{z - w}{1 - \\bar{w} z}, \\quad \\frac{1}{p} + \\frac{1}{q} < \\frac{1}{2}",
    algorithmSummary:
      "Generates regular {p, q} hyperbolic polygons by constructing orthogonal Euclidean circle arcs (geodesics) and translates the infinite plane in real time via complex Möbius transformations.",
    experiments: [
      {
        label: "Möbius Warp & Recenter",
        instruction:
          "Click and drag near the disk boundary to pull infinitely small polygons into the center.",
        expectedResult:
          "Notice how shapes expand naturally into full Euclidean proportions at the origin without angle distortion (conformal property).",
      },
    ],
    resources: [
      {
        title: "Theory of Fuchsian Groups",
        type: "paper",
        authorOrSource: "Henri Poincaré (1882)",
        url: "https://mathshistory.st-andrews.ac.uk/Biographies/Poincare/",
        description:
          "Poincaré's breakthrough work establishing conformal representations of non-Euclidean hyperbolic space.",
      },
    ],
  },
  "quantum-walk": {
    id: "quantum-walk",
    title: "Quantum Random Walk & Wavefunction Superposition",
    tagline:
      "Hadamard coin operator, quantum interference peaks, and click-to-measure wavefunction collapse.",
    historicalContext:
      "Introduced by Aharonov, Davidovich, and Zagury in 1993, quantum walks demonstrate quadratic speedup over classical random walks and form the foundation for quantum search algorithms.",
    mathFormula:
      "\\hat{H} = \\frac{1}{\\sqrt{2}}\\begin{pmatrix}1 & 1 \\\\ 1 & -1\\end{pmatrix}, \\quad \\psi(x, t) = \\begin{pmatrix}\\alpha_x \\\\ \\beta_x\\end{pmatrix}, \\quad P(x) = |\\alpha_x|^2 + |\\beta_x|^2, \\quad \\sigma \\sim O(t)",
    algorithmSummary:
      "Maintains complex probability amplitudes for Left and Right chiral spins across a 201-site lattice. Applies unitary coin operations and spatial shift operators, producing constructive interference wavefronts.",
    experiments: [
      {
        label: "Quantum Wavefront Observation",
        instruction:
          "Let the quantum walk evolve to t=40, then click anywhere on the canvas.",
        expectedResult:
          "The multi-peaked interference wave collapses instantly into a single classical particle position with a Geiger counter click.",
      },
    ],
    resources: [
      {
        title: "Quantum Random Walks",
        type: "paper",
        authorOrSource:
          "Y. Aharonov, L. Davidovich, & N. Zagury (Phys. Rev. A, 1993)",
        url: "https://journals.aps.org/pra/abstract/10.1103/PhysRevA.48.1687",
        description:
          "The seminal paper introducing discrete-time quantum random walks in quantum optics.",
      },
    ],
  },
  "lsystem-flora": {
    id: "lsystem-flora",
    title: "Lindenmayer Botany & Generative Grammar",
    tagline:
      "Formal rewriting string grammars, recursive fractal botany, and harmonic Fibonacci wind chimes.",
    historicalContext:
      "Developed in 1968 by Hungarian theoretical biologist Aristid Lindenmayer to model the growth processes of plant cells, algae, and branching botanical architectures.",
    mathFormula:
      "G = (V, \\Sigma, \\omega, P), \\quad \\omega = X, \\quad P = \\{ X \\to F+[[X]-X]-F[-FX]+X, \\; F \\to FF \\}",
    algorithmSummary:
      "Recursively evaluates deterministic and stochastic parallel rewriting rules on string axioms. Interprets output strings using Turtle graphics with branch state stacks, coupled with trigonometric wind oscillations and WebAudio pentatonic chimes.",
    experiments: [
      {
        label: "Wind Resonance Burst",
        instruction:
          "Select '01. Organic Plant', set Wind Intensity to 3.5, and increase Iterations to 6.",
        expectedResult:
          "The plant branches bend and sway with chaotic harmonic oscillations, triggering cascading pentatonic chimes at wind peaks.",
      },
    ],
    resources: [
      {
        title: "The Algorithmic Beauty of Plants",
        type: "book",
        authorOrSource: "Przemyslaw Prusinkiewicz & Aristid Lindenmayer (1990)",
        url: "https://algorithmicbotany.org/papers/abop/abop.pdf",
        description:
          "The definitive open-access treatise on computational botany and generative L-systems.",
      },
    ],
  },
  "rule110-automata": {
    id: "rule110-automata",
    title: "Rule 110 Turing Collider & Elementary Cellular Automata",
    tagline:
      "Wolfram 1D universal computation, glider collisions, and background ether filtering.",
    historicalContext:
      "In 2004, Matthew Cook proved Stephen Wolfram's 1985 conjecture that Rule 110 is Turing-complete, capable of universal computation via glider particle interactions.",
    mathFormula:
      "x_i^{t+1} = f(x_{i-1}^t, x_i^t, x_{i+1}^t) = (\\text{Rule} \\gg (4 x_{i-1} + 2 x_i + x_{i+1})) \\land 1",
    algorithmSummary:
      "Simulates 1D elementary cellular automata by shifting an 8-bit rule bitmask over 3-cell neighborhoods. Renders descending temporal history waterfall and provides an ether-filtering mode to isolate emergent computing gliders.",
    experiments: [
      {
        label: "Glider Isolation via Ether Filter",
        instruction:
          "Select '01. Rule 110', click '✨ ETHER FILTER: ON', and watch gliders collide.",
        expectedResult:
          "The periodic 14-cell repeating background is visually cancelled out, illuminating only the mobile gliders and logical collisions.",
      },
    ],
    resources: [
      {
        title: "Universality in Elementary Cellular Automata",
        type: "paper",
        authorOrSource: "Matthew Cook (Complex Systems, 2004)",
        url: "https://www.complex-systems.com/abstracts/v15_i01_a01/",
        description:
          "The mathematical proof demonstrating Turing completeness in 1D Rule 110.",
      },
    ],
  },
  "bifurcation-chaos": {
    id: "bifurcation-chaos",
    title: "Feigenbaum Bifurcation Tree & Logistic Chaos",
    tagline:
      "Period-doubling cascade, universal constant δ ≈ 4.6692, and Lyapunov exponent sonification.",
    historicalContext:
      "Mitchell Feigenbaum discovered in 1975 that the ratio of period-doubling bifurcations approaches a universal mathematical constant δ ≈ 4.6692016 in all non-linear systems.",
    mathFormula:
      "x_{n+1} = r x_n (1 - x_n), \\quad \\delta = \\lim_{n\\to\\infty} \\frac{r_n - r_{n-1}}{r_{n+1} - r_n} \\approx 4.6692016, \\quad \\lambda = \\lim_{n\\to\\infty} \\frac{1}{n} \\sum_{i=0}^{n-1} \\ln |r(1 - 2x_i)|",
    algorithmSummary:
      "Iterates the Logistic map over a continuous parameter sweep r in [2.8, 4.0], filtering transient states and plotting attractor orbits with real-time Lyapunov exponent analysis and polyphonic chord sonification.",
    experiments: [
      {
        label: "Period-3 Island of Stability",
        instruction:
          "Select '03. Period-3 Island' (r ≈ 3.8284) and drag a zoom box over the 3 distinct white branches.",
        expectedResult:
          "Notice an exact miniature copy of the entire bifurcation diagram embedded inside the chaotic sea ('Period three implies chaos').",
      },
    ],
    resources: [
      {
        title:
          "Quantitative Universality for a Class of Nonlinear Transformations",
        type: "paper",
        authorOrSource: "Mitchell J. Feigenbaum (J. Stat. Phys, 1978)",
        url: "https://link.springer.com/article/10.1007/BF01020332",
        description:
          "The discovery of universal scaling constants governing the transition from order to chaos.",
      },
    ],
  },
  "victory-proofer": {
    id: "victory-proofer",
    title: "HMAC Token Checker (Self-Reported)",
    tagline:
      "Keyed-Hash Message Authentication Code (HMAC), nonces, and local checksum verification.",
    historicalContext:
      "Introduced by Bellare, Canetti, and Krawczyk in 1996 (RFC 2104), HMAC proves a message was authenticated by a holder of the shared secret key. That guarantee holds only while the key stays secret — here it is delivered inside the client bundle, so this deployment cannot authenticate anyone and the token is a self-reported keepsake.",
    mathFormula:
      "\\text{HMAC}(K, m) = H((K' \\oplus opad) \\mathbin{\\Vert} H((K' \\oplus ipad) \\mathbin{\\Vert} m))",
    algorithmSummary:
      "Parses structured victory tokens (RABBITHOLE-<TS_HEX>-<NONCE_HEX>-<SIG_HEX>), evaluates the 32-bit timestamp, and re-computes the HMAC-SHA256 checksum locally with zero server roundtrips. It validates structure and integrity against bit-flips — not authorship.",
    experiments: [
      {
        label: "Token Format + Checksum Check",
        instruction:
          "Paste the token minted by the terminal easter egg — or hand-craft one, since the signing key ships in the page bundle.",
        expectedResult:
          "Instant breakdown showing the declared timestamp, UTC time, entropy nonce, and particle celebration. This is a self-reported keepsake, not an authorship proof.",
      },
      {
        label: "Bit-Flip Detection",
        instruction: "Modify a single character of a token and click Verify.",
        expectedResult:
          "Immediate checksum rejection, demonstrating the avalanche property of hash functions. This catches accidental corruption — not deliberate forgery, which the leaked key makes trivial.",
      },
    ],
    resources: [
      {
        title: "RFC 2104: HMAC - Keyed-Hashing for Message Authentication",
        type: "rfc",
        authorOrSource: "H. Krawczyk, M. Bellare, R. Canetti (IETF, 1997)",
        url: "https://datatracker.ietf.org/doc/html/rfc2104",
        description:
          "The authoritative Internet standard specifying the design and security proofs of HMAC.",
      },
      {
        title: "A Cypherpunk's Manifesto",
        type: "article",
        authorOrSource: "Eric Hughes (1993)",
        url: "https://www.activism.net/cypherpunk/manifesto.html",
        description:
          "Foundational essay on cryptography, open software, and mathematical privacy.",
      },
    ],
  },
  "turing-tape-vm": TURING_LEARNING_EN,
};
