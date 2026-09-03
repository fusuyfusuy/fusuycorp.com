# Cross-Boundary Seam & Interface Audit Report: Computational Experiments Subsystem

**Subsystem**: Computational Experiments Subsystem (Cross-Boundary Integration across all 32 Sandboxes)  
**Target Repository**: `yusufakcakaya.com`  
**Auditor**: Seam Auditor (Computational Experiments Subsystem)  
**Date**: September 2026  
**Composite Calibrated Score**: **8.8 / 10.0 (Minor Drift / High Structural Integrity)**  
**Standardized Band**: **8.5 – 9.4 (Minor)**  

---

## Executive Summary

A comprehensive architectural seam audit was executed across all integration boundaries linking the 32 computational sandboxes to the broader `yusufakcakaya.com` application ecosystem. The audit examined cross-boundary data catalogs (`src/data/sandboxCategories.ts`, `src/data/sandboxPlusModes.ts`, `src/data/sandboxResources.ts`, `src/i18n/sandboxResources.ts`, `src/i18n/projects.ts`), common UI wrappers (`src/components/sandboxes/SandboxActionBar.astro`, `src/components/sandboxes/SandboxLearningDrawer.astro`, `src/components/sandboxes/SandboxPagination.astro`, `src/components/sandboxes/SandboxFilter.astro`), fullscreen and engagement engines (`src/utils/sandboxFullscreen.ts`), virtual filesystem registration (`src/utils/terminal/vfs.ts`), 64 bilingual page routes (`src/pages/sandboxes/*.astro` and `src/pages/en/sandboxes/*.astro`), and automated CI test harnesses (`tests/cruel-sandbox-ast-auditor.mjs`, `tests/verify-sandbox-lifecycle-teardown.mjs`, `tests/challenger-katex-vfs-symmetry.mjs`, `tests/verify-build.mjs`).

The subsystem displays remarkable architectural discipline. There is **100% bilingual symmetry** across all 32 sandboxes in routing, metadata catalogs, literature citations, and interactive experiments. All 64 display math formulas and 6 inline math formulas parse cleanly in KaTeX with zero syntax failures. Every one of the 32 canvas components strictly enforces Astro View Transitions lifecycle unmounting via `{ once: true }` `astro:before-swap` handlers, terminating animation loops and releasing WebAudio `AudioContext` handles.

However, the audit identified **one moderate shell execution seam defect** and **several subtle interface edge cases**:
1. **Broken VFS `.run` Execution Seam** (`src/utils/terminal/ast.ts:324` & `src/utils/terminal/modules/apps.ts:428-432`): Terminal shell dispatch recognizes `.run` files as executables and delegates them to `sh`, which blindly executes the metadata lines (`ROUTE:`, `DESCRIPTION:`, `LAUNCH:`) as shell commands, emitting 3 consecutive `command not found` errors.
2. **CSS Fullscreen View-Transition Body Leak** (`src/utils/sandboxFullscreen.ts:33,49,290-295`): If a user navigates away while in fallback CSS fullscreen, `document.body.classList.contains('overflow-hidden')` is never removed by the cleanup handler, freezing page scrolling on destination routes.
3. **Container ID Selector Asymmetry** (`src/components/sandboxes/SandboxActionBar.astro:16,105-114`): 27 out of 32 sandboxes use shortened container IDs rather than `${sandboxId}-sandbox-container`, forcing fallback queries.
4. **CI Test Blind Spots** (`tests/cruel-sandbox-ast-auditor.mjs`, `tests/challenger-katex-vfs-symmetry.mjs`): String inclusion checks mask semantic AST gaps, `.run` execution is unexercised, and `sandboxFullscreen.ts` has zero automated test coverage.

---

## Standardized Scoring Calibration Matrix

| Dimension | Weight | Calibrated Score | Band | Key Justification |
| :--- | :---: | :---: | :---: | :--- |
| **1. Symmetrical Parity & KaTeX Rigor** | 30% | **9.7 / 10.0** | Exemplary | Flawless 32/32 parity across TR/EN routes, VFS entries, metadata schemas, and KaTeX formulas. 64 display formulas + 6 inline formulas validated with zero parse errors. |
| **2. Interface & Event Seams** | 25% | **8.4 / 10.0** | Moderate | Clean repeat-visit teardown across all 32 sandboxes and helpers. CSS fallback leaves `overflow-hidden` on `document.body` if navigated during fullscreen; `sandbox:plus-toggle` CustomEvent detail lacks `sandboxId`. |
| **3. Data Catalog Integrity** | 25% | **9.5 / 10.0** | Exemplary | Exact 32/32 key alignment across `SANDBOX_CATEGORIES`, `localizedProjects`, `sandboxResources`, `trSandboxResources`, `SANDBOX_CATALOG`, and VFS without dead keys or orphan entries. Curated Easter egg for Bytebeat is cleanly modeled. |
| **4. Terminal Executable & CI Test Coverage** | 20% | **7.6 / 10.0** | Moderate | Executing `./<sandbox>.run` fails with `command not found` in terminal shell. AST test battery uses naive `includes` checks; zero automated tests for `sandboxFullscreen.ts` and `.run` execution. |
| **Composite Calibrated Score** | **100%** | **8.8 / 10.0** | **Minor** | High architectural integrity with 1 moderate shell execution defect and 2 minor DOM lifecycle edge cases. |

---

## Detailed Seam-by-Seam Analysis

### Seam 1: Symmetrical Parity & KaTeX Mathematical Rigor
- **Target Files**:
  - `src/data/sandboxResources.ts` (English metadata: [sandboxResources:L5-1002](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/data/sandboxResources.ts#L5-L1002))
  - `src/i18n/sandboxResources.ts` (Turkish metadata: [trSandboxResources:L5-1002](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/i18n/sandboxResources.ts#L5-L1002), [localizedSandboxResources:L1004-1007](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/i18n/sandboxResources.ts#L1004-L1007))
  - `src/components/sandboxes/SandboxLearningDrawer.astro` ([KaTeX Rendering & Escaping:L17-55](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/SandboxLearningDrawer.astro#L17-L55))
  - `src/pages/sandboxes/*.astro` vs `src/pages/en/sandboxes/*.astro` (32 TR pages vs 32 EN pages)
- **Evaluation & Findings**:
  1. **1:1 Structural Symmetry**:
     - Both datasets contain exactly 32 keys, perfectly matching the 32 page slugs.
     - Every entry contains identical field schemas: `id`, `title`, `tagline`, `historicalContext`, `mathFormula`, `algorithmSummary`, `experiments[]`, and `resources[]`.
     - The number of guided experiments and curated literature references matches 1:1 across languages for every single sandbox.
     - The `isPlus` flag on experiments (marking Plus Mode unlocked regimes) matches 100% key-for-key across TR and EN.
  2. **KaTeX Formula Integrity**:
     - 64 display math formulas (`mathFormula`) and 6 inline math expressions (`$formula$`) were evaluated using KaTeX's strict parser (`throwOnError: true`).
     - Zero parsing or syntax errors were found.
     - Mathematical localization is cleanly preserved: 6 formulas localize descriptive text tokens within `\text{...}` (e.g., `\text{Bjorklund}(k \text{ pulses}, n \text{ steps})` in EN vs `\text{Bjorklund}(k \text{ vuruş}, n \text{ adım})` in TR for `euclidean-rhythms`; `z(\text{neighbors})` in EN vs `z(\text{komşular})` in TR for `sandpile`).
  3. **Page Route Parity**:
     - 32 physical files exist in `src/pages/sandboxes/*.astro` and 32 in `src/pages/en/sandboxes/*.astro`.
     - Zero missing, orphaned, or misnamed routes exist.
     - All 64 pages correctly instantiate `SandboxActionBar`, `SandboxLearningDrawer`, `SandboxPagination`, and the corresponding sandbox canvas component.
     - Every page strictly passes `lang="tr"` or `lang="en"`, `sandboxId="<slug>"`, and `currentPath="/sandboxes/<slug>"` / `currentPath="/en/sandboxes/<slug>"`.
     - In `src/layouts/BaseLayout.astro` ([L53-70](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/layouts/BaseLayout.astro#L53-L70)), sandbox routes are automatically intercepted to generate Schema.org `WebApplication` JSON-LD metadata, with canonical URLs and bidirectional `hreflang` tags (`tr`, `en`, `x-default`).

---

### Seam 2: Interface & Event Seams (Fullscreen, CustomEvent, Lifecycle Teardown)
- **Target Files**:
  - `src/utils/sandboxFullscreen.ts` ([toggleSandboxFullscreen:L12-58](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/utils/sandboxFullscreen.ts#L12-L58), [trackSandboxInteractions:L62-158](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/utils/sandboxFullscreen.ts#L62-L158), [bindSandboxControls:L160-296](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/utils/sandboxFullscreen.ts#L160-L296))
  - `src/components/sandboxes/SandboxActionBar.astro` ([setupActionBars:L87-159](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/SandboxActionBar.astro#L87-L159))
  - `src/components/sandboxes/SandboxLearningDrawer.astro` ([setupLearningDrawers:L206-271](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/SandboxLearningDrawer.astro#L206-L271))
- **Evaluation & Findings**:
  1. **Lifecycle Teardown Protocol**:
     - All 32 sandbox canvas components register `astro:before-swap` with `{ once: true }` within their `init()` or `boot()` lifecycle function.
     - Both helper components (`SandboxActionBar.astro` and `SandboxLearningDrawer.astro`) maintain local `cleanups: Array<() => void>` arrays, executing all registered cleanup callbacks both prior to re-binding on `astro:page-load` and upon `astro:before-swap`.
     - In `SandboxLearningDrawer.astro` ([L249-260](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/SandboxLearningDrawer.astro#L249-L260)), event listeners for `sandbox:plus-toggle` on both `sandboxContainer` and `window` are strictly unbound inside `cleanups`.
  2. **Defect: CSS Fullscreen Fallback `overflow-hidden` Leak on Navigation**:
     - **Location**: `src/utils/sandboxFullscreen.ts:33,49,290-295`
     - **Mechanism**: When native HTML5 fullscreen is not supported or rejected (e.g. mobile browsers or iframe sandboxes), `toggleSandboxFullscreen` activates CSS viewport fullscreen:
       ```typescript
       container.classList.add('sandbox-fullscreen-fallback');
       document.body.classList.add('overflow-hidden');
       ```
     - Normal exit via button or Escape key removes the classes ([L49](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/utils/sandboxFullscreen.ts#L49), [L266](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/utils/sandboxFullscreen.ts#L266)).
     - However, if the user navigates away (e.g. clicking "← TÜM LABLAR", clicking a breadcrumb, or using browser Back/Forward gestures) while in CSS fallback mode, Astro triggers `astro:before-swap`.
     - The cleanup function returned by `bindSandboxControls` ([L290-295](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/utils/sandboxFullscreen.ts#L290-L295)) cleans up listeners but fails to check or remove `overflow-hidden` from `document.body`:
       ```typescript
       return () => {
         interactionCleanup();
         document.removeEventListener('fullscreenchange', updateFsUI);
         document.removeEventListener('webkitfullscreenchange', updateFsUI);
         window.removeEventListener('keydown', keyHandler);
         // Missing: document.body.classList.remove('overflow-hidden');
       };
       ```
     - In Astro View Transitions, `document.body` is retained across page swaps. As a result, `overflow-hidden` remains stuck on `document.body`, permanently disabling scrolling on subsequent pages.
  3. **Event Contract Limitation: Lack of `sandboxId` in `sandbox:plus-toggle` Detail**:
     - **Location**: `src/utils/sandboxFullscreen.ts:279-282`
     - **Mechanism**: The plus toggle event is dispatched as:
       ```typescript
       const event = new CustomEvent('sandbox:plus-toggle', {
         detail: { active: nextState },
         bubbles: true
       });
       container.dispatchEvent(event);
       ```
     - `detail` provides `{ active: boolean }` without identifying which sandbox was toggled (`sandboxId`). Because `bubbles: true` is set, the event bubbles to `window`.
     - While pages currently host a single sandbox container, omitting `sandboxId` violates strict boundary contract typing and prevents multi-sandbox embedding or deterministic event delegation.
  4. **Container ID Query Fragility**:
     - **Location**: `src/components/sandboxes/SandboxActionBar.astro:16,105-114` and `src/components/sandboxes/SandboxLearningDrawer.astro:219-221`
     - **Mechanism**: `SandboxActionBar.astro` sets `const targetContainerId = containerId || `${sandboxId}-sandbox-container``.
     - However, 27 out of 32 sandboxes do NOT use `${sandboxId}-sandbox-container` (e.g., `FluidDynamicsCanvas` uses `fluid-container`, `ReactionDiffusionCanvas` uses `rd-container`, `AudioVisualizer3DCanvas` uses `vis3d-container`).
     - As a result, `document.getElementById(explicitContainerId)` fails for 84% of sandboxes. It succeeds only because of the fallback selector:
       `bar.parentElement.querySelector('.brutal-border-thick:not(.sandbox-action-bar)')`.
     - In `SandboxLearningDrawer.astro`, `fluid-dynamics` and `reaction-diffusion` fail the first query `[id*="${sandboxId}"]` and rely solely on `[id$="-container"]`.

---

### Seam 3: Data Catalog Integrity Across All 32 Sandboxes
- **Target Files**:
  - `src/data/sandboxCategories.ts` ([SANDBOX_CATEGORIES:L3-36](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/data/sandboxCategories.ts#L3-L36), [CATEGORY_DEFINITIONS:L38-55](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/data/sandboxCategories.ts#L38-L55))
  - `src/data/sandboxPlusModes.ts` ([SANDBOX_PLUS_MODES:L21-236](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/data/sandboxPlusModes.ts#L21-L236))
  - `src/i18n/projects.ts` ([localizedProjects.tr:L44-315](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/i18n/projects.ts#L44-L315), [localizedProjects.en:L360-631](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/i18n/projects.ts#L360-L631))
  - `src/components/sandboxes/SandboxPagination.astro` ([SANDBOX_CATALOG:L9-42](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/components/sandboxes/SandboxPagination.astro#L9-L42))
- **Evaluation & Findings**:
  1. **Category Mapping Consistency**:
     - All 32 sandbox IDs are mapped in `SANDBOX_CATEGORIES` to valid `ToyCategory` union literals (`physics`, `automata`, `audio`, `chaos`, `esoteric`).
     - The category distribution matches the declared counts in `CATEGORY_DEFINITIONS` exactly:
       - Physics: 6 (`particle-physics`, `boids`, `double-pendulum`, `fluid-dynamics`, `softbody-jelly`, `gravity-nbody`)
       - Automata: 6 (`cellular-automata`, `physarum`, `sandpile`, `langtons-ant`, `smoothlife`, `rule110-automata`)
       - Audio: 7 (`chiptune`, `bytebeat`, `euclidean-rhythms`, `theremin`, `granular-shredder`, `modem-telecom`, `audio-visualizer-3d`)
       - Chaos: 6 (`barnsley-fern`, `chladni-plates`, `reaction-diffusion`, `delaunay-voronoi`, `strange-attractors-3d`, `bifurcation-chaos`)
       - Esoteric: 7 (`ascii-cam`, `sdf-raymarcher`, `befunge-vm`, `poincare-hyperbolic`, `quantum-walk`, `lsystem-flora`, `victory-proofer`)
       - Total: 6 + 6 + 7 + 6 + 7 = 32.
  2. **Plus Mode Configuration Topology**:
     - Exactly 7 sandboxes feature full Plus Mode implementations with extended physics regimes: `particle-physics`, `cellular-automata`, `boids`, `fluid-dynamics`, `reaction-diffusion`, `chiptune`, `double-pendulum`.
     - Exactly 1 sandbox (`bytebeat`) features a curated Easter egg notification (`hasNoPlusNotice: true`, with bilingual notice: *"ÜZGÜNÜZ, BU DENEYİN BİR PLUS MODU YOK!"* / *"SORRY, THIS EXPERIMENT DOES NOT HAVE A PLUS MODE!"*).
     - The remaining 24 sandboxes cleanly evaluate `hasPlusMode(id) === false` and `hasNoPlusNotice(id) === false`, rendering only the fullscreen controls on the action bar without ghost buttons or undefined errors.
  3. **Zero Dead Keys or Orphan Slugs**:
     - An exhaustive cross-set intersection across `SANDBOX_CATEGORIES`, `SANDBOX_PLUS_MODES`, `sandboxResources`, `trSandboxResources`, `localizedProjects.tr`, `localizedProjects.en`, `SANDBOX_CATALOG`, and physical page routes confirmed 100% slug alignment with zero missing, dead, or misspelled keys.

---

### Seam 4: Terminal VFS Executable Wrapper Seam (The `.run` Execution Defect)
- **Target Files**:
  - `src/utils/terminal/vfs.ts` ([VFS_LOCALIZED_CONTENT.tr.sandboxes:L56-90](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/utils/terminal/vfs.ts#L56-L90), [VFS_LOCALIZED_CONTENT.en.sandboxes:L150-184](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/utils/terminal/vfs.ts#L150-L184))
  - `src/utils/terminal/ast.ts` ([evalSingleCommand script delegation:L324-330](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/utils/terminal/ast.ts#L324-L330))
  - `src/utils/terminal/modules/apps.ts` ([sh command execution:L384-433](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/utils/terminal/modules/apps.ts#L384-L433))
- **Evaluation & Findings**:
  - **The Defect**:
    - In `src/utils/terminal/vfs.ts`, all 32 sandboxes are mounted in `/home/fusuy/sandboxes/` as `<id>.run` files (e.g. `boids.run`, `particle-physics.run`).
    - In `src/utils/terminal/ast.ts` ([L324](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/utils/terminal/ast.ts#L324)), the terminal shell evaluator explicitly treats files ending in `.run` (or starting with `./`) as executable scripts and routes them to `sh`:
      ```typescript
      if (cleanName.startsWith('./') || cleanName.endsWith('.sh') || cleanName.endsWith('.run')) {
        const shCmd = this.registry.get('sh');
        if (shCmd) {
          const res = shCmd.execute([cmdName, ...args], { ...ctx, stdinText });
          ...
        }
      }
      ```
    - In `src/utils/terminal/modules/apps.ts` ([L425-431](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/utils/terminal/modules/apps.ts#L425-L431)), `sh` reads the target file from VFS and executes each non-comment line as a shell command:
      ```typescript
      const res = ctx.vfs.readFile(target);
      if (!res.success) return { error: `sh: ${res.error}`, exitCode: 1 };

      if (ctx.executeCommand) {
        const lines = (res.content || '').split('\n').filter(l => l.trim() && !l.startsWith('#'));
        for (const l of lines) ctx.executeCommand(l);
      }
      ```
    - However, the `.run` files in `vfs.ts` are formatted as plain text metadata:
      ```text
      ROUTE: /en/sandboxes/boids
      DESCRIPTION: Craig Reynolds Boids flocking algorithms...
      LAUNCH: Type "goto /en/sandboxes/boids" to launch in browser.
      ```
    - When a user in the terminal executes `./boids.run` or `boids.run`, `sh` attempts to execute:
      1. `ROUTE: /en/sandboxes/boids` -> Error: `yusufsh: command not found: "ROUTE:"`
      2. `DESCRIPTION: ...` -> Error: `yusufsh: command not found: "DESCRIPTION:"`
      3. `LAUNCH: Type ...` -> Error: `yusufsh: command not found: "LAUNCH:"`
    - In Turkish (`tr`):
      1. `ROTA: /sandboxes/boids` -> `yusufsh: command not found: "ROTA:"`
      2. `AÇIKLAMA: ...` -> `yusufsh: command not found: "AÇIKLAMA:"`
      3. `ÇALIŞTIR: ...` -> `yusufsh: command not found: "ÇALIŞTIR:"`
  - **Impact**: All 32 sandbox executables in the terminal are broken when executed directly as advertised by their `.run` extension and by `ast.ts`.
  - **Remediation**:
    Update the `sh` command in `src/utils/terminal/modules/apps.ts` to inspect whether the target file is a `.run` sandbox wrapper. If it contains a `ROUTE:` or `ROTA:` line, extract the route, display an interactive launching card, and trigger `goto <route>`.

---

### Seam 5: Automated Test Coverage & CI Verification Gaps
- **Target Files**:
  - `tests/cruel-sandbox-ast-auditor.mjs`
  - `tests/verify-sandbox-lifecycle-teardown.mjs`
  - `tests/challenger-katex-vfs-symmetry.mjs`
  - `tests/verify-build.mjs`
- **Evaluation & Findings**:
  1. **Surface Substring Assertions vs Semantic AST**:
     - `cruel-sandbox-ast-auditor.mjs` tests `code.includes("astro:before-swap")` and `code.includes("lang?: 'tr' | 'en'")`.
     - It does not parse the actual JavaScript AST to verify that the unmount handler unbinds all attached listeners, cancels running intervals, or terminates Web Workers.
  2. **Hardcoded Audio Sandbox List**:
     - `cruel-sandbox-ast-auditor.mjs` hardcodes an array of 19 audio sandboxes ([L15-35](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/tests/cruel-sandbox-ast-auditor.mjs#L15-L35)). If a developer adds an `AudioContext` to one of the other 13 sandboxes (e.g. `particle-physics` or `fluid-dynamics`) without updating this test file, the test silently skips checking for `audioCtx.close()`.
  3. **Zero Execution Verification for VFS `.run` Files**:
     - `challenger-katex-vfs-symmetry.mjs` ([L227-236](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/tests/challenger-katex-vfs-symmetry.mjs#L227-L236)) checks that `.run` file content includes the string `ROUTE:` or `ROTA:`.
     - However, it never calls `dispatcher.execute('./<sandbox>.run')` or `sh <sandbox>.run`. This explains why the shell execution defect in Seam 4 was never caught in CI.
  4. **Zero Unit/Integration Coverage for `sandboxFullscreen.ts`**:
     - No test in `tests/` exercises `toggleSandboxFullscreen`, `trackSandboxInteractions`, or `bindSandboxControls`. The engagement threshold scoring, confetti trigger, and fullscreen cleanup routines operate entirely without test assertions.

---

## Prioritized Remediation Roadmap

### Priority 1: Functional & Shell Execution Fixes (P1)
1. **Fix VFS `.run` Execution in Terminal Shell**:
   - **Target**: `src/utils/terminal/modules/apps.ts` ([L425-433](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/utils/terminal/modules/apps.ts#L425-L433))
   - **Action**: In the `sh` handler, check if the file ends with `.run` or contains `ROUTE:` / `ROTA:`. Parse the route path and launch using the built-in `goto` handler while printing a stylish launch card, rather than passing raw text lines to `ctx.executeCommand`.

### Priority 2: Invariants & Robustness (P2)
2. **Prevent `overflow-hidden` Body Leak on View Transitions**:
   - **Target**: `src/utils/sandboxFullscreen.ts` ([L290-296](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/utils/sandboxFullscreen.ts#L290-L296))
   - **Action**: In `bindSandboxControls` cleanup callback, ensure `document.body.classList.remove('overflow-hidden')` is unconditionally invoked, and exit native fullscreen if `isElementFullscreen(container)` is true during swap.
3. **Harmonize Sandbox Container IDs**:
   - **Target**: `src/components/sandboxes/*.astro` and `src/components/sandboxes/SandboxActionBar.astro`
   - **Action**: Standardize the 27 canvas container element IDs to `${sandboxId}-sandbox-container` (or pass `containerId` explicitly from all 64 page templates) so that `document.getElementById` succeeds deterministically without falling back to fuzzy query selectors.
4. **Scope `sandbox:plus-toggle` CustomEvent Payload**:
   - **Target**: `src/utils/sandboxFullscreen.ts:279-282`
   - **Action**: Add `sandboxId: opts.sandboxId` to the CustomEvent detail object:
     `{ detail: { sandboxId: opts.sandboxId, active: nextState } }`.

### Priority 3: Test Suite Hardening (P3)
5. **Add `.run` Execution Test to `challenger-katex-vfs-symmetry.mjs`**:
   - Assert that `dispatcher.execute(`./${id}.run`)` exits with code 0 and navigates or prints the launcher interface.
6. **Add Dynamic Audio Detection in `cruel-sandbox-ast-auditor.mjs`**:
   - Replace the hardcoded `audioSandboxes` array with dynamic detection (`code.includes("AudioContext") || code.includes("webkitAudioContext")`) to ensure any sandbox using WebAudio automatically inherits teardown assertions.
7. **Add Unit Test Battery for `sandboxFullscreen.ts`**:
   - Test interaction score accumulation, threshold unlocking, and cleanup handler execution.

---

## Machine-Verifiable Verification Proof

The following automated test batteries were executed against the codebase:
- `node tests/cruel-sandbox-ast-auditor.mjs` -> **Exit 0** (32/32 sandboxes pass lifecycle unmount & bilingual interface checks).
- `node tests/verify-sandbox-lifecycle-teardown.mjs` -> **Exit 0** (32 sandboxes + 2 helpers pass repeat-visit teardown registration).
- `node tests/challenger-katex-vfs-symmetry.mjs` -> **Exit 0** (64 display math formulas, 6 inline math formulas, 32/32 VFS entries validated).
- `node tests/verify-build.mjs` -> **Exit 0** (Full static generation & 25 comprehensive test batteries green).
