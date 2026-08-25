# 🛠️ Sandbox Grand Overhaul & Plus Mode Playbook
> Standard Operating Procedure (SOP) for engineering, upgrading, and auditing interactive computational sandboxes on `yusufakcakaya.com`.

---

## 1. Core Architectural Invariants (Zero-Jank Standard)

Every computational sandbox must operate with zero external physics/game engine dependencies, relying purely on raw browser APIs, TypedArrays, and strict lifecycle management.

### A. Memory & Performance
- **Zero Object Allocations in Hot Loops**:
  - Never instantiate objects, arrays, or anonymous closures inside `requestAnimationFrame`, `step()`, or `render()`.
  - Use preallocated TypedArrays:
    - `Float32Array` for continuous coordinate vectors, velocity components, potential fields, and PDEs.
    - `Uint8Array` for discrete state matrices, bitmasks, and double-buffered frame swapping.
    - `Uint16Array` or `Int32Array` for cell generational age tracking or particle indices.
- **Toroidal / Edge Wrapping**:
  - Implement fast toroidal modulo helpers with positive wrapping:
    ```typescript
    function getIndex(c: number, r: number): number {
      const wrappedC = (c + cols) % cols;
      const wrappedR = (r + rows) % rows;
      return wrappedR * cols + wrappedC;
    }
    ```

### B. WebAudio DSP & Sound Synthesis
- **Zero-Dependency Sound**:
  - Synthesize dynamic procedural audio directly via native WebAudio API (`OscillatorNode`, `GainNode`, `BiquadFilterNode`, `StereoPannerNode`).
  - Use pentatonic harmonic scales (`[261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99, 880.00, 1046.50] Hz`) for pleasant, non-dissonant generative harmony.
- **Polyphony Cap & Gain Envelopes**:
  - Limit active voices (`activeVoices < MAX_VOICES`, typically 5–8) to avoid CPU audio clipping.
  - Always apply exponential gain decay ramps (`exponentialRampToValueAtTime`) to eliminate pops/clicks.
- **Default State**:
  - Audio must initialize as **muted by default** (`audioMuted = true`, button displays `🔇`).
  - Sound only plays after explicit user opt-in click.

### C. Strict Lifecycle Teardown Protocol
- **Astro View Transitions Teardown**:
  - Every component must register an `astro:before-swap` listener that guarantees zero memory leaks when navigating between pages:
    ```typescript
    const teardown = () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (animTimer !== null) clearTimeout(animTimer);
      window.removeEventListener('resize', resize);
      window.removeEventListener('keydown', onKeyDown);
      container.removeEventListener('sandbox:plus-toggle', onPlusToggle);
      if (audioCtx) {
        try {
          audioCtx.close().catch(() => {});
        } catch {}
        audioCtx = null;
      }
    };
    document.addEventListener('astro:before-swap', teardown, { once: true });
    ```

---

## 2. Collapsible Brutalist HUD Architecture

The floating control panel must match the site-wide **Creative Brutalist Design System** (`border-2 border-black`, `shadow-[4px_4px_0px_0px_#000]`, backdrop blur) and feature collapsible ergonomics.

### A. HUD Layout Blueprint

```html
<!-- Brutalist Floating Control Bar -->
<div id="<slug>-hud" class="absolute top-4 left-4 z-20 brutal-box p-3 sm:p-4 max-w-[calc(100%-2rem)] sm:max-w-sm max-h-[92%] overflow-y-auto no-scrollbar bg-white/95 dark:bg-[#12141a]/95 backdrop-blur text-xs font-mono shadow-[4px_4px_0px_0px_#000] border-2 border-black transition-all">
  
  <!-- Header (Always visible & clickable) -->
  <div id="<slug>-hud-header" class="flex items-center justify-between border-b-2 border-black pb-2 mb-2.5 cursor-pointer select-none">
    <div class="font-black text-sm uppercase flex items-center space-x-1.5 truncate">
      <span class="w-2.5 h-2.5 bg-[#00f0ff] inline-block border border-black flex-shrink-0 animate-pulse"></span>
      <span class="truncate text-black dark:text-white">{labels.title}</span>
      <span id="<slug>-plus-badge" class="hidden px-1.5 py-0.5 bg-[#ff2a85] text-white font-black text-[9px] uppercase border border-black animate-pulse flex-shrink-0">⚡ PLUS</span>
    </div>
    <div class="flex items-center space-x-1.5 flex-shrink-0 ml-2">
      <button id="btn-audio-toggle" type="button" class="px-1.5 py-0.5 bg-[#ff2a85] text-white font-bold text-[10px] border border-black hover:bg-[#ffe600] hover:text-black cursor-pointer" title={labels.audioToggle}>
        🔇
      </button>
      <span class="px-1.5 py-0.5 bg-black text-[#00f0ff] font-bold text-[10px]" id="metric-counter">60 FPS</span>
      <button 
        type="button" 
        id="btn-toggle-hud" 
        class="brutal-btn px-1.5 py-0.5 text-[10px] font-black bg-[#ffe600] text-black hover:bg-black hover:text-[#ffe600]"
        title="Toggle HUD (Tab / H)"
        aria-label="Toggle HUD"
      >
        [ − ]
      </button>
    </div>
  </div>

  <!-- Collapsible Controls Body -->
  <div id="<slug>-hud-body" class="space-y-3">
    <!-- 1. Live Stats Ticker -->
    <!-- 2. Plus Mode Regime Panel (Hidden unless Plus Mode Active) -->
    <!-- 3. Primary Mode / Rule Selectors -->
    <!-- 4. Interactive Sliders & Heatmap Toggles -->
    <!-- 5. Stamp / Preset Grid -->
    <!-- 6. Play / Step / Reset Action Buttons -->
  </div>
</div>
```

### B. Title Naming Convention
- **TR**: `[EXPERIMENT NAME] HUD` (e.g. `PARÇACIK FİZİĞİ HUD`, `HÜCRESEL OTOMATA HUD`, `BOIDS SÜRÜ DİNAMİĞİ HUD`)
- **EN**: `[EXPERIMENT NAME] HUD` (e.g. `PARTICLE PHYSICS HUD`, `CELLULAR AUTOMATA HUD`, `BOIDS FLOCKING DYNAMICS HUD`)

### C. Collapsing Logic & Keyboard Listener
```typescript
let isHudCollapsed = false;
const hudHeader = document.getElementById('<slug>-hud-header');
const hudBody = document.getElementById('<slug>-hud-body');
const btnToggleHud = document.getElementById('btn-toggle-hud');

function toggleHud(forceState?: boolean) {
  isHudCollapsed = forceState !== undefined ? forceState : !isHudCollapsed;
  if (hudBody) hudBody.classList.toggle('hidden', isHudCollapsed);
  if (btnToggleHud) btnToggleHud.textContent = isHudCollapsed ? '[ ＋ ]' : '[ − ]';
  if (hudHeader) {
    hudHeader.classList.toggle('mb-2.5', !isHudCollapsed);
    hudHeader.classList.toggle('pb-2', !isHudCollapsed);
    hudHeader.classList.toggle('border-b-2', !isHudCollapsed);
  }
}

btnToggleHud?.addEventListener('click', (e) => {
  e.stopPropagation();
  toggleHud();
});

hudHeader?.addEventListener('click', () => {
  toggleHud();
});

const onKeyDown = (e: KeyboardEvent) => {
  if (e.key === 'Tab' || e.key === 'h' || e.key === 'H' || e.key === '\\') {
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) return;
    if (e.key === 'Tab') e.preventDefault();
    toggleHud();
  }
};
window.addEventListener('keydown', onKeyDown);
```

---

## 3. Plus Mode & Progressive Disclosure Contract

Plus Mode is a **surprise reward** unlocked after genuine user engagement. It must never spoil its contents prior to unlock.

### A. Plus Mode Configuration (`src/data/sandboxPlusModes.ts`)
Register every Plus Mode with:
1. `slug`: exact matching route slug.
2. `hasPlus: true`.
3. `unlockThreshold`: interaction score needed (default: `1000`, fast toys: `300`).
4. `badge`: bilingual surprise header string (`SÜRPRİZ! BU DENEYİN BİR PLUS MODU VAR` / `SURPRISE! THIS EXPERIMENT HAS A PLUS MODE`).
5. `title`: high-impact uppercase title listing the exotic regimes.
6. `description`: comprehensive overview of the unlocked regimes.
7. `features`: exactly 3 curated headline features per language (`tr` and `en`).

### B. The Secrecy Invariant (Baseline vs Unlocked)
| Layer | Before Plus Mode Unlock | After Plus Mode Unlock |
| :--- | :--- | :--- |
| **Sandbox Action Bar** | Hidden (`display: none;`) | Pulses with confetti & celebratory toast |
| **HUD Header Badge** | Hidden (`display: none;`) | Pulsing `⚡ PLUS` badge visible |
| **HUD Regime Selector** | Hidden (`display: none;`) | 5-button exotic regime panel displayed |
| **Stamp Library** | Standard presets only | Exotic regime presets revealed per active tab |
| **Canvas Helper Tip** | General gameplay tips only (**NO** mention of Plus Mode) | General gameplay tips |
| **Learning Drawer** | Standard baseline historical context & math equations; prompts #1 & #2 visible; prompt #3+ replaced by `🔮 ??? [GİZEMLİ REJİM] // KEŞFEDİLMEYİ BEKLİYOR` teaser | Full exotic PDE formalisms and recipes for all 4 Plus experiments revealed |

### C. Preset Cleanliness Rule
When a user clicks any major pattern stamp or preset button, the canvas must **cleanly reset/clear prior debris** (`grid.fill(0)`, zero out residual trails) unless explicitly designed as an additive overlay brush.

---

## 4. Fact-Checking, Mathematical Rigor & Reproducibility

Every algorithm and experiment must be mathematically authentic and 100% reproducible.

### A. Scientific Attribution Checklist
- **Primary Authors & Dates**: Attribute original inventors (e.g. John Conway 1970, Craig Reynolds 1987, Brian Silverman 1984, Bert Wang-Chak Chan 2018).
- **Seminal Citations**: Provide exact paper titles, source journals, and arXiv / publication links in the Learning Vault `resources` array.

### B. Mathematical Formalisms
- Write exact LaTeX formulas in `mathFormula`:
  - Conway Life: $S_{t+1}(x,y) = f\left(\sum_{i,j \in \text{Moore}} S_t(x+i, y+j)\right)$
  - Continuous Lenia: $S_{t+\Delta t} = \text{clamp}(S_t + \Delta t \cdot G(K * S_t), 0, 1)$
  - Boids Flocking: $\vec{a}_i = w_s \vec{F}_{sep} + w_a \vec{F}_{align} + w_c \vec{F}_{cohesion}$

### C. Parameter Tuning & Stability Guardrails
- **Kernel & Differential Stability**:
  - Test convolution kernels in headless Node.js before shipping. Ensure growth mapping functions don't dissolve or explode ($G(u) \in [-1, 1]$).
  - For discrete automata, ensure thresholds match neighborhood densities (e.g. Cyclic threshold $T=1$ for fast 5-color spiral emergence).
  - For Wireworld, ensure closed clock loops are canonical 1-pixel rings without diagonal short-circuit corners.

---

## 5. Bilingual Parity & Localization Protocol

Every word, label, formula, and VFS entry must have perfect Turkish and English symmetry.

### A. File Checklist for Every Sandbox Upgrade
1. **Component**: `src/components/sandboxes/<Component>Canvas.astro` (all `labels.tr` and `labels.en` mapped).
2. **Plus Config**: `src/data/sandboxPlusModes.ts` (`SANDBOX_PLUS_MODES['<slug>']`).
3. **Learning Vault EN**: `src/data/sandboxResources.ts` (`sandboxResources['<slug>']` with 6 experiments).
4. **Learning Vault TR**: `src/i18n/sandboxResources.ts` (`trSandboxResources['<slug>']` matching 1:1).
5. **Terminal VFS**: `src/utils/terminal/vfs.ts` (`/sandboxes/<slug>.run` and `/en/sandboxes/<slug>.run` registered in `VirtualFileSystem`).
6. **Routes**: `src/pages/sandboxes/<slug>.astro` and `src/pages/en/sandboxes/<slug>.astro`.

---

## 6. Machine Verification Gate & Testing Protocol

Zero changes may be committed without machine-verifiable proof (`exit 0`).

### A. Dedicated Test Suite (`tests/verify-<slug>.mjs`)
Every overhauled sandbox must have an assert test asserting:
1. Plus Mode configuration (`hasPlus: true`, `unlockThreshold`).
2. Learning Vault data (bilingual historical context, equations, 6 experiments with 4 `isPlus: true`).
3. Component DOM structure (`#<slug>-hud-header`, `#<slug>-hud-body`, `#btn-toggle-hud`, `#btn-audio-toggle`, `astro:before-swap`).
4. Algorithmic unit tests verifying state transitions for each simulation regime.

### B. Master Build Verification (`tests/verify-build.mjs`)
1. Add `<slug>` to the Plus Mode sandbox list in `tests/verify-build.mjs`.
2. Run full verification:
   ```bash
   node tests/verify-<slug>.mjs && node tests/verify-build.mjs
   ```
3. Must output `🏆 ALL 118 STATIC ROUTES & ALL 5 CRUEL STERN TEST BATTERIES PASSED (EXIT 0)`.

### C. Milestone Logging with Mimori
```bash
mimori log \
  --action "enhance-<slug>" \
  --summary "Add 5-regime plus mode, collapsible HUD, WebAudio synth, and verified experiments" \
  --files "src/components/sandboxes/<Component>Canvas.astro,src/data/sandboxPlusModes.ts,src/data/sandboxResources.ts,src/i18n/sandboxResources.ts,tests/verify-<slug>.mjs"
```
