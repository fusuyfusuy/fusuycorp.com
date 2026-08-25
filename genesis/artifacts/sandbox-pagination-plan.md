# Implementation Plan: Sandbox Category Filters & Next/Prev Navigation

## 1. Goal Description
Upgrade the Computational Sandboxes ecosystem with two core features:
1. **Toy Category Toggle Filters & Live Search** on the main index pages (`/sandboxes` & `/en/sandboxes`):
   - Categorizes all 32 sandboxes into 5 clear domains:
     - `physics` (⚡ Physics & Dynamics - 5)
     - `automata` (🧬 Cellular Automata & Complexity - 6)
     - `audio` (🎵 Audio DSP & Synthesizers - 7)
     - `chaos` (🌀 Chaos & Nonlinear Mathematics - 6)
     - `esoteric` (🔮 Esoteric Compute, Geometry & Crypto - 8)
   - Real-time client-side filter pills + live search input with matching counter.
2. **Previous / Next Sandbox Navigation (`SandboxPagination.astro`)** across all 32 sandboxes (64 static routes):
   - Shows the actual localized previous/next titles.
   - Middle button jumps to index with `[N / 32]` position indicator.
   - Circular wrap-around (Sandbox 1 prev is 32, Sandbox 32 next is 1).

---

## 2. Taxonomy & Categorization Mapping (32 Sandboxes)

| # | Slug | Toy Category | TR Title | EN Title |
| :- | :--- | :--- | :--- | :--- |
| 1 | `particle-physics` | `physics` | Parçacık Fiziği Simülatörü | Particle Physics Lab |
| 2 | `cellular-automata` | `automata` | Hücresel Otomat & Sanat | Cellular Automata Art |
| 3 | `boids` | `physics` | Boids Sürü Zekâsı | Boids Swarm & Predator Lab |
| 4 | `chiptune` | `audio` | 8-Bit Chiptune Tracker | 8-Bit Chiptune Tracker |
| 5 | `bytebeat` | `audio` | Bytebeat Kod Sentezleyici | Bytebeat Code Synthesizer |
| 6 | `double-pendulum` | `physics` | Lagrange Çift Sarkaç | Double Pendulum Chaos Lab |
| 7 | `euclidean-rhythms` | `audio` | Öklid Poliritim Çarkı | Euclidean Polyrhythm Wheel |
| 8 | `ascii-cam` | `esoteric` | ASCII Kamera Raycaster | ASCII Webcam Raycaster |
| 9 | `fluid-dynamics` | `physics` | Euler Akışkanlar Dinamiği | Eulerian Fluid Dye Mixer |
| 10 | `physarum` | `automata` | Physarum Cıvık Mantar | Physarum Slime Mold |
| 11 | `sandpile` | `automata` | Abelian Kum Yığını Çığı | Abelian Sandpile Avalanche |
| 12 | `langtons-ant` | `automata` | Langton Karıncası Çoklu Evreni | Langton's Ant Multiverse |
| 13 | `smoothlife` | `automata` | SmoothLife Sürekli Otomat | SmoothLife Continuous Automata |
| 14 | `softbody-jelly` | `physics` | Esnek Jöle & Yay Fiziği | Soft-Body Jelly Physics |
| 15 | `theremin` | `audio` | Optik Delay Teremin | Pointer Delay Theremin |
| 16 | `granular-shredder` | `audio` | Granüler Örnek Parçalayıcı | Granular Sample Shredder |
| 17 | `sdf-raymarcher` | `esoteric` | 3D SDF Shader Raymarcher | 3D SDF Shader Raymarcher |
| 18 | `gravity-nbody` | `physics` | Relativistik N-Cisim Çekimi | Relativistic N-Body Gravity |
| 19 | `modem-telecom` | `audio` | V.90 56k Modem & QAM | V.90 56k Modem & QAM |
| 20 | `barnsley-fern` | `chaos` | Barnsley Eğrelti Otu Fraktalı | Barnsley Fern & IFS Fractals |
| 21 | `chladni-plates` | `chaos` | Akustik Chladni Plakaları | Acoustic Chladni Plates |
| 22 | `reaction-diffusion` | `chaos` | Reaksiyon-Difüzyon Turing | Reaction-Diffusion Turing |
| 23 | `delaunay-voronoi` | `chaos` | Delaunay & Voronoi Mozaikleme | Delaunay & Voronoi Mesh |
| 24 | `audio-visualizer-3d` | `audio` | 3D Ses Şelalesi & Lissajous | 3D Audio Waterfall |
| 25 | `strange-attractors-3d` | `chaos` | Garip Çekiciler 3D Manifold | Strange Attractors 3D Manifolds |
| 26 | `befunge-vm` | `esoteric` | Befunge-93 2D Mekânsal VM | Befunge-93 2D Spatial VM |
| 27 | `poincare-hyperbolic` | `esoteric` | Poincaré Hiperbolik Disk | Poincaré Hyperbolic Disk |
| 28 | `quantum-walk` | `esoteric` | Kuantum Yürüyüş & Süperpozisyon | Quantum Walk & Superposition |
| 29 | `lsystem-flora` | `esoteric` | L-Sistem Üretken Botaniği | L-System Generative Flora |
| 30 | `rule110-automata` | `automata` | Rule 110 Turing Çarpıştırıcı | Rule 110 Turing Collider |
| 31 | `bifurcation-chaos` | `chaos` | Feigenbaum Çatallanma Ağacı | Feigenbaum Bifurcation Tree |
| 32 | `victory-proofer` | `esoteric` | Victory Proofer Doğrulayıcı | Victory Proofer Validator |

---

## 3. Proposed Changes

### Component 1: `src/components/sandboxes/SandboxFilter.astro` [NEW]
- Neo-brutalist category pill selector:
  - `all` (TÜMÜ / ALL)
  - `physics` (⚡ FİZİK & MEKANİK / ⚡ PHYSICS & MECHANICS)
  - `automata` (🧬 HÜCRESEL OTOMATA / 🧬 CELLULAR AUTOMATA)
  - `audio` (🎵 SES & DSP SENTEZ / 🎵 AUDIO & DSP SYNTHS)
  - `chaos` (🌀 KAOS & MATEMATİK / 🌀 CHAOS & MATHEMATICS)
  - `esoteric` (🔮 EZOTERİK & GEOMETRİ / 🔮 ESOTERIC & GEOMETRY)
- Instant live search input with filter counts.

### Component 2: `src/components/sandboxes/SandboxPagination.astro` [NEW]
- Localized Previous & Next action cards.
- Central indicator jumping to `/sandboxes` (or `/en/sandboxes`).

### Page Updates: `src/pages/sandboxes/index.astro` & `src/pages/en/sandboxes/index.astro`
- Embed `<SandboxFilter lang="..." />` above the cards grid.
- Stamp `data-toy-category="..."` and `class="sandbox-card ..."` on each card element for instant client-side filtering.

### Sandbox Detail Pages: 32 TR & 32 EN Pages
- Embed `<SandboxPagination currentSlug="<slug>" lang="tr|en" />` below the canvas on all 64 static routes.

---

## 4. Verification Plan

### Automated Tests
- Extend [`tests/verify-build.mjs`](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/tests/verify-build.mjs):
  - Check that all 32 sandbox cards on `/sandboxes` and `/en/sandboxes` have valid `data-toy-category` attributes.
  - Assert that all 64 sandbox detail pages include the `<SandboxPagination>` element with matching previous/next URLs and titles.
  - Full static build of all 80 pages with `exit 0`.

### Manual Verification
- Test filtering by category on `/sandboxes` and `/en/sandboxes`.
- Test typing in the search box to find sandboxes by keyword.
- Step through next/previous navigation across several sandboxes in both languages.
