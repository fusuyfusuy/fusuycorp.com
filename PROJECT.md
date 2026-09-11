# Project: 32 Sandboxes Deep Audit, Fact-Checking, Parity & Remediation

## Architecture

Comprehensive architectural and invariant audit, fact-checking, TR/EN localization symmetry, and lifecycle remediation across all 32 interactive canvas and audio sandboxes on the arena site deployed at `yusufakcakaya.com`.

- **Component Layer**: `src/components/sandboxes/*.astro` (32 interactive Astro components)
- **Data & Learning Vault**: `src/data/sandboxResources.ts` (EN) and `src/i18n/sandboxResources.ts` (TR)
- **Projects Registry**: `src/data/projects.ts` and `src/i18n/projects.ts`
- **Virtual File System**: `src/utils/terminal/vfs.ts`
- **Test Invariant Framework**: `tests/*.mjs` and `tests/verify-build.mjs`

## Feature Inventory

| #   | Feature                                             | Description                                                                                               | Milestone | Source                   |
| --- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | --------- | ------------------------ |
| 1   | Lifecycle & Teardown Remediation                    | Fix window event listener detachment across 24 sandboxes and add RAF cancellation to VictoryProoferCanvas | M1        | Survey Explorer 1        |
| 2   | High-Performance TypedArray & WebAudio Verification | Verify Float32Array/Uint8Array memory buffers and audioCtx.close() teardown                               | M1        | Survey Explorer 1        |
| 3   | Incompressible Fluid Dynamics Equation Parity       | Synchronize continuity condition `\nabla \cdot \mathbf{u} = 0` in Turkish fluid dynamics formula          | M2        | Survey Explorer 2        |
| 4   | N-Body LaTeX Escaping & Typo Corrections            | Fix `($\epsilon$)` escaping in EN N-Body and "İstatistiksel" typo in TR Sandpile                          | M2        | Survey Explorer 2        |
| 5   | Scientific & Historical Attributions Verification   | Verify all 32 historical dates, scientist names, papers, and KaTeX mathematical models                    | M2        | Survey Explorer 2        |
| 6   | Projects Data Alignment                             | Synchronize 9 legacy slugs in `src/data/projects.ts` with canonical `src/i18n/projects.ts`                | M3        | Survey Explorer 3        |
| 7   | Bilingual VFS & Route Parity                        | Verify symmetrical registration of all 32 sandboxes and routes in Turkish and English VFS trees           | M3        | Survey Explorer 3        |
| 8   | Regression Test Suite & Master Gate Pass            | Add AST listener teardown regression tests and execute all test suites + `node tests/verify-build.mjs`    | M4        | Survey Explorers 1, 2, 3 |

## Milestones

| #   | Name                                                    | Scope                                                                       | Dependencies | Status |
| --- | ------------------------------------------------------- | --------------------------------------------------------------------------- | ------------ | ------ |
| 1   | M1: Sandbox Code & Lifecycle Teardown Remediation       | 25 sandbox components in `src/components/sandboxes/*.astro`                 | none         | DONE   |
| 2   | M2: Scientific, Mathematical & Historical Fact-Checking | `src/data/sandboxResources.ts` & `src/i18n/sandboxResources.ts`             | none         | DONE   |
| 3   | M3: TR/EN Localization & Projects/VFS Parity            | `src/data/projects.ts`, `src/i18n/projects.ts`, `src/utils/terminal/vfs.ts` | none         | DONE   |
| 4   | M4: Comprehensive Test Suite & Master Gate Verification | `tests/*.mjs`, `tests/verify-build.mjs`                                     | M1, M2, M3   | DONE   |

## Code Layout

- `src/components/sandboxes/*.astro`: 32 Astro components (owned by Worker M1)
- `src/data/sandboxResources.ts` & `src/i18n/sandboxResources.ts`: Bilingual Learning Vault (owned by Worker M2)
- `src/data/projects.ts`, `src/i18n/projects.ts`, `src/utils/terminal/vfs.ts`: Metadata & VFS (owned by Worker M3)
- `tests/*`: Verification test suites (owned by Worker M4)
