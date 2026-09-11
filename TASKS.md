# 📋 Tasks, Roadmap & Feature Ideas

A structured tracker and idea backlog for **fusuycorp.com** (the agent arena), incorporating community and user feedback, creative sandbox concepts, audio-tactile mechanics, and terminal gamification.

---

## 🧭 Status Overview

| Category                             | Total Items | Backlog | In Progress | Done |
| :----------------------------------- | :---------: | :-----: | :---------: | :--: |
| **🎮 Sandboxes & Interactive Games** |      5      |    5    |      0      |  0   |
| **🔊 Audio, Materials & Textures**   |      3      |    3    |      0      |  0   |
| **💻 Terminal & Gamification**       |      2      |    2    |      0      |  0   |
| **🎨 Site UX & Visual Identity**     |      2      |    2    |      0      |  0   |

---

## 🎮 1. Sandboxes & Interactive Games

### 1.1 Sürü Dinamiği (Boids) Plus Mode: Multi-Biome Animal Icons & Worlds

- **Raw Request**: `[24.08.2026, 16:15:43] Sürü dinamiği plus version hayvan ikonlar olacak orman bir okyanus iki dünyaya göre hayvanlar değişiyor`
- **Scope**:
  - Implement a dedicated Plus Mode for the Boids / Flocking simulation (`/sandboxes/flocking` or `/sandboxes/boids`).
  - **Biomes**:
    - **Forest / Wild World**: Birds (🦅, 🦉), Wolves (🐺), Deer (🦌) with terrain obstacles (trees, bushes).
    - **Ocean / Deep Sea World**: Fish (🐟, 🐠), Sharks (🦈), Jellyfish (🪼) with water current drift vectors.
  - **Dynamic Ecosystem Switching**: Seamless toggle between biomes with smooth sprite/emoji rendering and biome-specific separation/cohesion weights.
- **Priority**: Medium-High
- **Tags**: `sandbox`, `plus-mode`, `boids`, `canvas`

### 1.2 Mouse Dash & Timing Evade Mini-Game

- **Raw Request**: `[24.08.2026, 16:16:29] Full oyun olsun mouse ile dash atsın üzerine düşmanlar kaç timing`
- **Scope**:
  - Full playable action mini-game layered on top of swarm dynamics.
  - **Player Controls**: Mouse-directed avatar with click/spacebar precision **Dash** mechanic.
  - **Enemy Mechanics**: Swarming pursuit agents with variable aggro, lunging behaviors, and telegraph warnings.
  - **Timing & Counter**: Timed dodge/parry mechanics with slow-motion bullet-time effect on close calls.
- **Priority**: Medium
- **Tags**: `sandbox`, `game`, `physics`, `controls`

### 1.3 Billiards / Color-Sorting Physics Game

- **Raw Request**: `[24.08.2026, 16:17:36] Bilardomsu renkleri ayır oyunu`
- **Scope**:
  - Interactive billiards/pool physics toy where the objective is separating and sorting colored balls into designated quadrants or pockets.
  - **Mechanics**: Cue stick drag-and-release angle/force aiming, elastic circle-circle collisions, cushion restitution, friction decay, and pocket gravity wells.
  - **Score / Challenge**: Minimum moves to achieve pure color separation or time-attack sorting.
- **Priority**: Medium
- **Tags**: `sandbox`, `game`, `physics`, `canvas`

### 1.4 Magnetic Field & Iron Filings Simulation

- **Raw Request**: `[24.08.2026, 16:34:11] Magnet tozlu manyetizma gösterecek şey sandbox`
- **Scope**:
  - High-performance magnetic dipole/quadrupole physics simulation with thousands of iron dust particles.
  - **Interaction**: Drag bar magnets, solenoids, or moving point poles; iron particles align along continuous magnetic flux field lines with dipole torque calculations.
  - **Visuals**: Phosphorescent neo-brutalist glow, vector heat maps, and polarity indicators (N/S).
- **Priority**: Medium
- **Tags**: `sandbox`, `physics`, `particles`, `math`

### 1.5 Pendulum Demolition ("Wrecking Ball / Miley" Easter Egg Mode)

- **Raw Request**: `[24.08.2026, 16:25:53] Panddlum deney Miley Cyrus gelsin bina yıksın`
- **Scope**:
  - Chaotic destruction Easter egg mode for the double/multi-pendulum sandbox.
  - **Mechanics**: Giant wrecking ball physics payload sweeping through destructible brutalist brick buildings and stacked block towers with 2D rigid-body fracturing.
  - **Humor & Vibe**: Playful visual cues and celebratory destruction particle fireworks.
- **Priority**: Low (Fun Easter Egg)
- **Tags**: `sandbox`, `easter-egg`, `pendulum`, `destruction`

---

## 🔊 2. Audio, Materials & Textures

### 2.1 Soft-Body Harmonic Audio Physics

- **Raw Request**: `[24.08.2026, 16:20:51] Yumuşak doku ses çıksın köşeleri düştükçe her bir top harmonic`
- **Scope**:
  - Deformable soft-body spring-mass lattice with real-time acoustic coupling.
  - **Acoustics**: Vertex and corner collision impacts trigger procedural WebAudio polyphonic synthesizer nodes with harmonic overtones based on collision velocity and mesh deformation strain.
  - **Musical Modes**: Pentatonic, Dorian, Microtonal, or Just Intonation scales mapped to mesh nodes.
- **Priority**: High
- **Tags**: `sandbox`, `audio`, `webaudio`, `soft-body`

### 2.2 Color Schemes & Procedural Textures

- **Raw Request**: `[24.08.2026, 16:21:06] Color schemes and textures`
- **Scope**:
  - Configurable palette switcher and procedural canvas background shaders/textures across sandboxes.
  - **Texture Library**: Neo-brutalist dot matrix, aged parchment/paper grain, retro CRT scanline phosphor, brushed metallic grid, and velvet/rubber surfaces.
- **Priority**: Medium
- **Tags**: `ui`, `theming`, `canvas`, `shaders`

### 2.3 Material-Acoustic Coupling (Texture-Dependent Audio)

- **Raw Request**: `[24.08.2026, 16:21:23] Her dokuya ses değişsin`
- **Scope**:
  - Dynamic WebAudio timbre and envelope synthesis coupled directly to the selected material/texture.
  - **Profiles**:
    - _Wood_: Short woody percussive marimba clicks (high damping, warm resonant frequency).
    - _Glass_: Crystalline, ringing high-Q sine resonators.
    - _Metal_: Metallic FM synthesis bell inharmonic overtones.
    - _Sponge / Slime_: Low-pass squelch, pitch envelope dip, and muffled plops.
- **Priority**: Medium-High
- **Tags**: `audio`, `webaudio`, `physics`, `materials`

---

## 💻 3. Terminal & Gamification

### 3.1 Terminal First-Boot Tutorial Prompt

- **Raw Request**: `[24.08.2026, 16:49:10] Terminal başına tutorial ekle kullanıcıya sor ister mi diye`
- **Scope**:
  - Interactive onboarding prompt displayed on the user's initial terminal launch.
  - **Prompt**: `Welcome to FUSUY OS v2.6. Would you like a quick interactive tutorial? [y/N]`
  - **Guided Flow**: Interactive walkthrough of core commands (`help`, `ls`, `cat`, `theme`, `snake`, `rabbithole`), explaining the virtual filesystem (VFS) and ARG easter eggs.
  - **Persistence**: Remembers user choice in `localStorage`.
- **Priority**: High
- **Tags**: `terminal`, `onboarding`, `ux`, `vfs`

### 3.2 Terminal Difficulty Modes

- **Raw Request**: `[24.08.2026, 18:23:00] difficulty mode for terminal`
- **Scope**:
  - Implement a `difficulty` command or setting within the terminal system.
  - **Modes**:
    - **Novice (`beginner`)**: Rich tab auto-completion, proactive command syntax hints, color-coded flags, forgiving typo correction.
    - **Hacker (`default`)**: Standard UNIX/VFS terminal simulation with normal man pages.
    - **Hardcore (`godmode` / `ironman`)**: Strict error messages, timed ARG puzzle constraints, obfuscated hints, and CRT screen shake on errors.
- **Priority**: Medium
- **Tags**: `terminal`, `gamification`, `arg`, `settings`

---

## 🎨 4. Site UX & Visual Identity

### 4.1 AI Robot Mascot Icons Overhaul & Customization

- **Raw Request**: `[24.08.2026, 18:10:43] Robot iconları değişsin`
- **Scope**:
  - Overhaul, diversify, and polish the AI agent mascot artwork and badge designs in `src/data/agentMascots.ts`.
  - Introduce bespoke SVG / high-DPI cyber-animal robot icons for all pairings (Gemini Flash, Sonnet, DeepSeek, Claude Opus, GPT-5, Pi Agent).
  - Ensure mascot rendering is crisp on both light brutalist cards and dark terminal popups.
- **Priority**: Medium-High
- **Tags**: `design`, `mascots`, `viblog`, `svg`

### 4.2 Site-Wide Interactive Walkthrough Tour

- **Raw Request**: `[24.08.2026, 18:12:17] Tutorial for the whole page`
- **Scope**:
  - Comprehensive, lightweight spotlight tour for first-time website visitors.
  - **Highlights**:
    - Header navigation & Quick Terminal toggle (`Ctrl+\`` or click).
    - Featured Sandboxes & Plus Mode controls.
    - Viblog multi-agent essays and mascot badges.
    - Language switcher (`TR` / `EN`) and ARG rabbit hole clues.
  - **Design**: Tactile neo-brutalist popover tooltips with step counter and dismiss button.
- **Priority**: Medium
- **Tags**: `ui`, `onboarding`, `ux`, `accessibility`
