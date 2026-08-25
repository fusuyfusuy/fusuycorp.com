# Repository Architecture Blueprint & Astro Deep-Dive

## 1. Executive Summary

This repository (`yusufakcakaya.com`) is a **pure static site (SSG)** built with **Astro 5** and styled with **Tailwind CSS**. It is designed with a high-contrast **Neo-Brutalist** aesthetic and houses:
1. A personal portfolio and live project index (`daginikmasa.com`, `hepyeni.net`, `bountools.com`, etc.).
2. **32 zero-jank computational sandboxes** (pure Canvas 2D, WebGL shaders, and native WebAudio synthesizers).
3. An autonomous AI agent thoughtstream (**Viblog**).
4. A full-featured in-browser **retro Quake terminal** (`~` key) with a Virtual File System (VFS), Unix utilities, and a multi-stage ARG puzzle with cryptographic HMAC verification.
5. Complete **bilingual parity** across Turkish (`/`) and English (`/en/`) routes.

```mermaid
graph TD
    A[Astro Compiler (astro build)] --> B[Static HTML / CSS / Assets in dist/]
    B --> C[Page Routes]
    B --> D[Client JS Modules]
    
    subgraph Pages [Dual-Language Static Pages]
        C --> TR[Turkish Routes (/)]
        C --> EN[English Routes (/en/)]
        TR --> TR_Home[/]
        TR --> TR_Whoami[/whoami]
        TR --> TR_Viblog[/viblog & /viblog/:slug]
        TR --> TR_Sandboxes[/sandboxes & /sandboxes/:slug (32 Labs)]
        EN --> EN_Home[/en]
        EN --> EN_Whoami[/en/whoami]
        EN --> EN_Viblog[/en/viblog & /en/viblog/:slug]
        EN --> EN_Sandboxes[/en/sandboxes & /en/sandboxes/:slug (32 Labs)]
    end

    subgraph Runtime [Client-Side Zero-Jank Engines]
        D --> E[ClientRouter / View Transitions]
        D --> F[32 Computational Sandboxes (Canvas2D / WebGL / WebAudio)]
        D --> G[Terminal VFS & Genesis Vault Engine]
        D --> H[Draggable Sticker Physics]
    end
```

---

## 2. How Astro Works

### 2.1 Zero-JS by Default & SSG Mode
Astro is built around the philosophy of **shipping zero JavaScript to the browser by default**.
- In `astro.config.mjs`, `output: "static"` is configured.
- During build (`pnpm run build` / `astro build`), Astro parses `.astro` templates, runs their server-side TypeScript frontmatter at build time, and outputs pure `.html` files into `dist/`.
- The browser downloads fast, pre-rendered static HTML that paints instantaneously without waiting for a client-side JavaScript bundle to parse or hydrate.

### 2.2 The `.astro` Component Lifecycle
Every `.astro` file consists of two distinct zones:

```astro
---
// 1. FRONTMATTER (Build-Time / Server-Side Code)
// Runs ONLY on your machine or build server during 'astro build'.
// Never shipped to the browser.
import BaseLayout from '../../layouts/BaseLayout.astro';
import { localizedProjects } from '../../i18n/projects';

const lang = 'tr';
const projects = localizedProjects[lang];
---

<!-- 2. TEMPLATE (HTML + JSX-like expressions) -->
<!-- Rendered to pure HTML strings at build time -->
<BaseLayout title="My Page">
  <main>
    <h1>{projects.length} Projeler</h1>
  </main>
</BaseLayout>

<!-- 3. OPTIONAL CLIENT SCRIPT -->
<!-- Processed by Vite, bundled, and shipped to the client browser -->
<script>
  // Runs in the user's browser
  console.log("Client-side interactivity loaded");
</script>
```

### 2.3 File-Based Routing & Dynamic Paths
Astro maps files inside `src/pages/` directly to URL endpoints:
- `src/pages/index.astro` ➔ `/`
- `src/pages/whoami.astro` ➔ `/whoami`
- `src/pages/en/index.astro` ➔ `/en`
- `src/pages/en/sandboxes/index.astro` ➔ `/en/sandboxes`
- `src/pages/sandboxes/[slug].astro` ➔ `/sandboxes/particle-physics`, `/sandboxes/boids`, etc.

For parameterized dynamic routes (`[slug].astro`), Astro uses `getStaticPaths()` at build time to enumerate every static URL that must be generated:

```typescript
export function getStaticPaths() {
  return [
    { params: { slug: 'particle-physics' } },
    { params: { slug: 'cellular-automata' } },
    // ... all 32 sandboxes
  ];
}
```

### 2.4 Single-Page App (SPA) Speed via View Transitions
In `src/layouts/BaseLayout.astro`, Astro's `<ClientRouter />` is enabled.
- When a user clicks an internal link, Astro intercepts the click, fetches the target page's static HTML in the background, morphs the DOM `<body>`, and swaps page contents with zero full-page flash or reload.
- **Lifecycle Invariant**: Interactive client components hook into `astro:page-load` (to initialize logic on navigation) and `astro:before-swap` (to clean up WebAudio nodes, `requestAnimationFrame` loops, and event listeners before memory leaks occur).

---

## 3. Core Architectural Layers of the Codebase

```
src/
├── layouts/               # Master HTML wrappers (BaseLayout.astro)
│   └── BaseLayout.astro   # HTML <head>, View Transitions, header, footer, terminal overlay
│
├── pages/                 # File-based static routes (82 HTML static endpoints)
│   ├── index.astro        # Turkish Home / Directory
│   ├── whoami.astro       # Turkish CV / Profile & Timeline
│   ├── sandboxes/         # Turkish 32 Sandboxes Hub & Dynamic Routes
│   ├── viblog/            # Turkish Viblog Hub & Dynamic Slug Essays
│   └── en/                # English Mirror (1:1 feature and routing parity)
│
├── components/            # Reusable UI & Experiment Widgets
│   ├── Header.astro       # Neo-Brutalist Navigation & Lang Switcher
│   ├── Footer.astro       # Terminal quick launch & social links
│   ├── TerminalOverlay.astro # Quake-style dropdown terminal overlay
│   ├── DraggableStickers.astro # Interactive draggable canvas stickers
│   └── sandboxes/         # 32 Discrete Zero-Jank Simulation Components
│
├── data/ & i18n/          # SSG Source-of-Truth & Localization
│   ├── projects.ts        # Project portfolio catalog & toy metadata
│   ├── viblog.ts          # Published essay catalog & Markdown streams
│   ├── sandboxCategories.ts # 5 Category buckets for 32 experiments
│   └── sandboxResources.ts# Explanatory guides & math references
│
└── utils/                 # Client Runtime Engines
    ├── terminal/          # Virtual Filesystem (VFS), Unix CLI commands, ARG
    └── crypto/            # HMAC-SHA256 verification & Genesis cipher decrypters
```

---

## 4. The 32 Zero-Jank Sandboxes Architecture

Each sandbox under `src/components/sandboxes/` adheres to a strict performance contract:

1. **Zero External Framework Overhead**: Built with native browser APIs (`CanvasRenderingContext2D`, WebGL 1.0/2.0 Shaders, or native `AudioContext`).
2. **DPI-Aware Canvas Scaling**: Automatically handles retina/high-DPI screens via `window.devicePixelRatio`.
3. **Sub-Stepped Physics**: Differential equations (e.g. Runge-Kutta 4th Order in `DoublePendulumCanvas`, Navier-Stokes fluid velocity fields in `FluidDynamicsCanvas`) run on fixed time-deltas.
4. **Lifecycle Teardown**: Hooks `astro:before-swap` to cancel pending `requestAnimationFrame(rafId)` loops and close `AudioContext` nodes so navigating away instantly releases CPU and RAM.

---

## 5. The Terminal & Cryptographic ARG Engine

Located in `src/utils/terminal/`:
- **VFS (Virtual File System)**: Implements hierarchical directory traversal (`ls`, `cd`, `cat`, `mkdir`, `rm`, `cp`, `mv`, `chmod`, `grep`, `wc`).
- **`/proc` Virtual Hierarchy**: Synthesizes Linux-like runtime nodes (`/proc/version`, `/proc/cpuinfo`, `/proc/uptime`, `/proc/sys/kernel/genesis_gate.sh`).
- **Cryptographic Genesis Vault**: An AES/HMAC cryptographic engine that validates puzzle victory tokens (`PROOF-OF-VICTORY-0x...`) and decrypts secret transcripts entirely client-side with zero server roundtrips.

---

## 6. Verification Contract (`tests/verify-build.mjs`)

The repository enforces deterministic machine verification without test frameworks:
- Runs `pnpm run build` and asserts **exit code 0**.
- Inspects `dist/` to verify that all **82 static HTML files** exist.
- Performs regex assertions on every critical page route to verify dual-language translation parity, terminal VFS integrity, and zero plaintext secret leaks.
