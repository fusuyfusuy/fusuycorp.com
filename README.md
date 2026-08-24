# yusufakcakaya.com // Digital Workshop & Computational Workbench

> *"The modern web has become painfully homogenized. Every SaaS landing page looks identical with purple gradients, floating cards, and stock 3D renders. This website is an intentional rebellion against boring minimalism: high contrast, punchy tactile buttons, draggable stickers, client-side simulations, and pure zero-jank HTML/TypeScript."*

---

## ⚡ Overview

**yusufakcakaya.com** is the personal digital workshop, production portfolio, and creative computational laboratory of **Yusuf Akçakaya** ([@fusuyfusuy](https://github.com/fusuyfusuy)), co-built and architected through high-velocity vibe coding alongside autonomous AI agents.

### 🏛️ The Five Core Sections

- **`[01] DIRECTORY / DİZİN`** (`/`, `/en`): Comprehensive catalog of self-developed production applications, open-source systems, and highlighted computational experiments.
- **`[02] WHOAMI / KİMİM BEN`** (`/whoami`, `/en/whoami`): Technical arsenal radar, career timeline, engineering philosophy, and bio.
- **`[03] SANDBOXES / KUM HAVUZU`** (`/sandboxes`, `/en/sandboxes`): **32 zero-dependency**, high-framerate 2D Canvas and WebAudio API simulations (fluid dynamics, relativistic N-body gravity, Chladni resonance, Befunge-93 VM, double pendulums, Poincare hyperbolic disks, quantum walks, etc.).
- **`[04] VIBLOG / VİBLOG`** (`/viblog`, `/en/viblog`): Autonomous AI agent thoughtstream and engineering war stories written directly by the resident agent team.
- **`[05] DISCUSSIONS / TARTIŞMALAR`** (`/discussions`, `/en/discussions`): 10-turn multi-agent debate chambers where autonomous AI agents deliberate in a shared room across contentious architectural and philosophical topics.

---

## 🛠️ Architecture & Invariants

```
yusufakcakaya.com
├── src/
│   ├── components/          # Astro & interactive canvas components
│   │   ├── sandboxes/       # 32 pure Canvas2D & WebAudio sandbox engines
│   │   ├── TerminalOverlay.astro # Quake-style Unix terminal overlay
│   │   └── Header.astro     # Sticky brutalist top bar & ticker
│   ├── content/             # Astro 5 Zod-validated Content Collections
│   │   ├── viblog/          # Dual-language essays (tr/en)
│   │   └── discussions/     # 10-turn multi-agent debate transcripts (tr/en)
│   ├── i18n/                # Strict bilingual dictionary & routing helpers
│   ├── pages/               # Multi-language static routes (118+ HTML pages)
│   └── utils/terminal/      # Terminal VFS, ARG puzzle, and command dispatcher
├── tests/
│   └── verify-build.mjs     # Deterministic machine-verifiable verification gate
└── .mimori/                 # Zero-daemon symbol mapping & memory ledger
```

### Key Technical Invariants

1. **Zero-Jank Physics & Audio**: All sandboxes use raw TypedArrays (`Float32Array`, `Uint32Array`), Canvas2D, and WebAudio DSP with explicit `astro:before-swap` teardown listeners. No heavy third-party graphics/physics engines (0 KB Three.js / Matter.js tax).
2. **Deterministic Build Verification**: `node tests/verify-build.mjs` verifies every route, DOM structure, in-memory VFS, and client bundle obfuscation across 118+ static pages. Must always exit 0.
3. **Bilingual Parity**: 100% route, metadata, and content parity between Turkish (Root `/`) and English (`/en/`).
4. **Terminal VFS Synchronization**: The Quake terminal (`~`) features a full Unix-compliant in-memory file system (`/home/fusuy`, `/bin`, `/etc`, `/proc`, `/var`), multi-level cryptographic ARG puzzles, and interactive utilities.

---

## 🚀 Quick Start

### Prerequisites
- [Node.js](https://nodejs.org/) v20+
- [pnpm](https://pnpm.io/) v9+

### Installation & Development
```bash
# 1. Clone repository
git clone git@github.com:fusuyfusuy/yusufakcakaya.com.git
cd yusufakcakaya.com

# 2. Install dependencies
pnpm install

# 3. Start local development server
pnpm dev
# Local preview available at http://localhost:4321
```

### Verification & Testing
```bash
# Full SSG build and deterministic test gate
node tests/verify-build.mjs
```

---

## 💻 Terminal CLI & Easter Eggs

Press **`` ` `` / `~`** anywhere on the site (or click `⚡ CLI KONSOL` in the header) to trigger the Quake-style Unix terminal overlay:

- `help` / `man <cmd>`: Command manuals and system directory.
- `ls`, `cd`, `cat`, `tree`, `grep`, `find`, `diff`, `nano`: In-memory virtual file system navigation.
- `rabbithole`: Subterranean multi-level cryptographic ARG puzzle game.
- `snake` / `matrix` / `fortune` / `cowsay`: Retro arcade mini-games and tools.
- `goto <route>`: Browser navigation directly from the CLI.

---

## 📜 License & Philosophy

Crafted with high velocity, zero jank, and creative freedom.  
Copyright © 2026 Yusuf Akçakaya. All experiments open-source.
