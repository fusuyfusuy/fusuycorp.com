# Project: Cellular Automata Regimes, Stamps, Learning Vault & Test Suite

## Architecture
- **Canvas Engine**: `src/components/sandboxes/AutomataCanvas.astro` (Multi-regime TypedArray simulation engine, WebAudio DSP, 2D Canvas rendering, HUD controls, stamps).
- **Learning Vaults**: `src/data/sandboxResources.ts` (English) and `src/i18n/sandboxResources.ts` (Turkish) containing historical citations, LaTeX mathematical models, and guided experiment definitions.
- **Drawer & UI**: `src/components/sandboxes/SandboxLearningDrawer.astro` and `src/components/sandboxes/SandboxActionBar.astro` handling `sandbox:plus-toggle` event lifecycle, badge transitions, and experiment cards.
- **Test Infrastructure**: `tests/verify-cellular-automata.mjs` (empirical longevity and structure test runner) and `tests/verify-build.mjs` (master project verification gate).

## Feature Inventory
| # | Feature | Description | Milestone | Source |
|---|---------|-------------|-----------|--------|
| 1 | Conway / B-S Life Simulation & Stamps | 8 presets (Gosper Gun, Simkin 36-cell canonical Gun, Pulsar, Spaceship, Acorn, Pentadecathlon, Replicator, Random) | M1 | ORIGINAL_REQUEST §R1 |
| 2 | Lenia Continuous PDE Simulation & Stamps | Annular Gaussian kernel convolution, growth mapping $G(u)$, Orbium, Tetrium, Smooth Wave, buffer preservation | M1 | ORIGINAL_REQUEST §R1 |
| 3 | Brian's Brain 3-State Simulation & Stamps | Ready, Firing, Refractory states; Spiral Vortex, Neural Axon Grid, Pacemaker | M1 | ORIGINAL_REQUEST §R1 |
| 4 | Turmites 2D Multi-Agent Turing Simulation & Stamps | 4-Agent Highway, Labyrinth, Chaotic Build; state transition table & orientation | M1 | ORIGINAL_REQUEST §R1 |
| 5 | Wireworld 4-State Simulation & Stamps | Clock & Logic Gates, Diode Filter, 2-Bit Adder with sustaining clock loops; conductor erasing | M1 | ORIGINAL_REQUEST §R1 |
| 6 | Cyclic Automata Simulation & Stamps | Demon Seeds, 5-Species Turbulent Biomes, Vortex Storm with threshold dynamics | M1 | ORIGINAL_REQUEST §R1 |
| 7 | Canvas Erasing & Ghost Trail Elimination | Manual erasing clears both grid state and trailField glow | M1 | ORIGINAL_REQUEST §R1 |
| 8 | Regime Switching & Resolution Parity | Dynamic CELL_SIZE adjustment (5px for Lenia, 8px for discrete regimes) on regime switch | M1 | ORIGINAL_REQUEST §R2 |
| 9 | Plus Mode Event Lifecycle & Drawer State | `sandbox:plus-toggle` CustomEvent toggles .experiment-normal, .experiment-teaser, .experiment-plus, and mode badges | M2 | ORIGINAL_REQUEST §R2 |
| 10 | Interactive UI Controls & Locale Parity | 100% correspondence between experiment actions and DOM elements; bilingual Play/Pause button | M2 | ORIGINAL_REQUEST §R2 |
| 11 | Historical Attribution & Math LaTeX Audit | Verify Conway, Silverman, Langton, Dewdney/Turk/Griffeath, Chan citations & formulas | M3 | ORIGINAL_REQUEST §R3 |
| 12 | Bilingual Turmites Experiment Authoring | Add 7th guided experiment (5th Plus regime) to English and Turkish learning vaults | M3 | ORIGINAL_REQUEST §R3 |
| 13 | Automated Test Suite Longevity Expansion | Deterministic $\ge 50$ generations simulation assertions across all 6 regimes and 20+ stamps | M4 | ORIGINAL_REQUEST §R4 |
| 14 | Master Build Gate Verification | `node tests/verify-build.mjs` exits 0 with 0 errors across all routes and test batteries | M4 | ORIGINAL_REQUEST §R4 |

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| 1 | Simulation Engine & Stamp Viability | Fix Simkin 36-cell gun, Wireworld adder clock loops, erasing, ghost trails, and Lenia buffer/resize | none | DONE |
| 2 | UI Controls & Plus Mode Drawer Lifecycle | Fix regime switching resolution, bilingual button labels, event listeners | M1 | DONE |
| 3 | Bilingual Learning Vault & Turmites Experiment | Fact-check citations/math, add 7th experiment in EN & TR | M1 | DONE |
| 4 | Test Suite Expansion & Master Verification Gate | Expand `tests/verify-cellular-automata.mjs` and verify `tests/verify-build.mjs` | M1, M2, M3 | DONE |

## Interface Contracts
### `sandbox:plus-toggle` Event Contract
- Dispatcher: `SandboxActionBar` / `sandboxFullscreen.ts`
- Event name: `sandbox:plus-toggle`
- Detail: `{ active: boolean }`
- Listeners:
  - `SandboxLearningDrawer.astro`: Toggles `.experiment-teaser` (hide if active), `.experiment-plus` (show if active), `#exp-mode-badge-*` (`'⚡ PLUS MODE'` vs `'NORMAL'`).
  - `AutomataCanvas.astro`: Toggles `#automata-plus-badge`, `#automata-regime-panel`, switches to `lenia` on active or `standard` on inactive.

### Regime Switch & Resizing Contract
- `setRegime(regime)`: Computes `targetCellSize = regime === 'lenia' ? 5 : 8`. If cell size changes, runs `resize()`, preserving existing live grid / Lenia field data.

## Code Layout
- Canvas Engine: `src/components/sandboxes/AutomataCanvas.astro`
- Drawer Component: `src/components/sandboxes/SandboxLearningDrawer.astro`
- Action Bar Component: `src/components/sandboxes/SandboxActionBar.astro`
- English Resources: `src/data/sandboxResources.ts`
- Turkish Resources: `src/i18n/sandboxResources.ts`
- Plus Mode Config: `src/data/sandboxPlusModes.ts`
- Automata Test Suite: `tests/verify-cellular-automata.mjs`
- Master Build Test: `tests/verify-build.mjs`
