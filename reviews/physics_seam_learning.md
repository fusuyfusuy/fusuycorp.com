# Physics Learning-Seam Audit — 6 Physics Slugs

**Scope:** `particle-physics`, `boids`, `double-pendulum`, `fluid-dynamics`, `softbody-jelly`, `gravity-nbody`
**Date:** 2026-09-10 · **Auditor:** Physics Learning-Seam Auditor (direct inspection, no subagents)
**Health Score: 8.2 / 10 — Moderate**

## Rubric
Critical <7 · Moderate 7–8.4 · Minor 8.5–9.4 · Exemplary 9.5–10

## Per-slug scores
| Slug | Score | Band |
|---|---|---|
| particle-physics | 9.2 | Minor |
| boids | 8.8 | Minor |
| double-pendulum | 7.4 | Moderate |
| fluid-dynamics | 7.6 | Moderate |
| softbody-jelly | 9.4 | Minor |
| gravity-nbody | 9.4 | Minor |

---

## Finding 1 (Moderate): Plus-coverage gap — double-pendulum & fluid-dynamics advertise Plus modes with zero `isPlus` experiments
**Files:**
- `src/data/sandboxResources.ts:333-349` (double-pendulum, 3 exps / 0 plus), `:415-421` (fluid, 1 exp / 0 plus)
- `src/i18n/sandboxResources.ts:311-327,393-399` (same in TR)
- `src/data/sandboxPlusModes.ts:109-137` (fluid `hasPlus:true`), `:196-224` (double-pendulum `hasPlus:true`)
- `src/components/sandboxes/SandboxLearningDrawer.astro:15` (`hasPlusExperiments = …some(e => e.isPlus)` → `false` for both)

**Detail:** Both slugs declare `hasPlus:true` and ship real Plus regimes in-canvas (verified: `DoublePendulumCanvas.astro` LYAPUNOV/FRACTAL/BASIN regimes; `FluidDynamicsCanvas.astro` `isPlusMode` handling), and the Plus toggle event chain works (`src/utils/sandboxFullscreen.ts:279` dispatches `sandbox:plus-toggle` with `bubbles:true`; drawer listens on container + window). But with zero `isPlus` experiments the drawer renders no teaser and no plus cards, so toggling Plus changes nothing in the learning panel. For double-pendulum it is worse than dead: experiments 1 (`100-LYAPUNOV`) and 3 (`FRACTAL BASIN`) describe Plus-gated regimes yet are flagged normal — NORMAL mode advertises experiments the user cannot run, and PLUS mode reveals nothing new. This inverts the established particle/boids pattern (2 normal + 4 plus).
**Remediation:** Flag double-pendulum exps #1 and #3 `isPlus:true` (keep the phase-portrait exp normal — phase canvas `width=160 height=120` exists in base mode, `DoublePendulumCanvas.astro:113`), and add one fluid Plus experiment covering the 128×128 grid / vorticity confinement / dye fountains from `sandboxPlusModes.ts:125-135`. Mirror flags in TR (parity test enforces per-index `isPlus` equality).

## Finding 2 (Moderate): Dead resource URL — Couzin (boids, EN+TR res[2])
**Files:** `src/data/sandboxResources.ts:220-224`, `src/i18n/sandboxResources.ts:198-203`
`https://www.princeton.edu/~icouzin/` → **HTTP 404** (curl-verified; Couzin left Princeton for Konstanz/MPI). EN and TR share the URL so both locales are affected.
**Remediation:** Replace with the MPI Collective Behaviour page or the JTB-2002 DOI landing page. Note: the PNAS STARFLAG URL (`pnas.org/doi/full/10.1073/pnas.1005766107`) returns 403 to curl (bot-wall) but is a valid DOI — keep, optionally canonicalize to `https://doi.org/10.1073/pnas.1005766107`. All other 8 physics resource URLs return 200.

## Finding 3 (Minor): TR/EN content drift — particle-physics Quantum Corral outcome
**Files:** `src/data/sandboxResources.ts:52-57` vs `src/i18n/sandboxResources.ts:30-35`
EN promises "concentric quantized orbital rings guided by the 2D surface wave field"; TR promises a "hyperbolic wave field" with "quantized Bessel rings" (Bessel/double-slit detail appears in EN only via Plus-features text). Outcomes should describe the same observable.
**Remediation:** Align TR to EN or promote the Bessel-corral wording into both.

## Finding 4 (Minor): Composite pedagogical formula (particle-physics)
**File:** `src/data/sandboxResources.ts:33` (identical TR `:11`)
`F = m · a = G · (m₁ · m₂) / r² − γ · v` merges Newton gravitation with a Stokes-like linear drag term; `γ` is never defined in the drawer. KaTeX strict-parse passes (verified), attribution (Newton 1687) is plausible — this is pedagogy, not error.
**Remediation:** One clause in `algorithmSummary` defining `γ` as the damping coefficient, or split gravity/drag into two display lines.

## Finding 5 (Minor): Fragile sandbox-container lookup in drawer script
**File:** `src/components/sandboxes/SandboxLearningDrawer.astro:219-220`
```js
document.querySelector(`.brutal-border-thick[id*="${sandboxId}"]`) ||
document.querySelector('.brutal-border-thick[id$="-container"]');
```
`fluid-container`, `jelly-container`, `nbody-container` never contain their slug, so three of six physics slugs resolve via the fallback first-match. Correct on single-sandbox pages today; breaks if two sandboxes ever share a page.
**Remediation:** Select on the existing attribute all six containers already carry: `` `.brutal-border-thick[data-sandbox-container="${sandboxId}"]` `` (verified present: `particle-physics-sandbox-container`, `boids-sandbox-container`, `double-pendulum-sandbox-container`, `fluid-container`, `jelly-container`, `nbody-container`).

## Finding 6 (Minor): `astro:before-swap` listener registered per page-load
**File:** `src/components/sandboxes/SandboxLearningDrawer.astro:263-266`
`setupLearningDrawers()` runs on every `astro:page-load` and each run adds another `{ once:true }` before-swap listener. Self-cleaning on swap, but accumulates dead listeners across navigations. Move registration out of the setup function or guard it.

## Finding 7 (Informational): `renderWithMath` `$…$` splitter limits
**File:** `src/components/sandboxes/SandboxLearningDrawer.astro:38-55`
No `$$…$$` display-math or escaped-`\$` handling. No live bug: physics content is currency-free and the challenger test extracts inline math with the same regex and passes strict KaTeX on all of it. `throwOnError:false` + try/catch + `<code>` fallback (lines 20-27, 94-98) is defense-in-depth done right. Leave as-is unless authoring conventions change.

---

## Verified healthy (evidence)
- **KaTeX:** all 12 display formulas (6 slugs × EN/TR) pass `katex.renderToString(…, {throwOnError:true})`; inline `$…$` covered by challenger test, exit 0.
- **EN/TR symmetry:** 32/32 keys identical; per-slug experiment counts equal (6/6/3/1/1/1); per-index `isPlus` flags equal; resource type+URL equal; formula strings byte-identical. `localizedSandboxResources` (`src/i18n/sandboxResources.ts:1004-1007`) maps `tr`/`en` correctly; drawer falls back to TR (`SandboxLearningDrawer.astro:14`).
- **Categories:** all 6 slugs `physics` in `sandboxCategories.ts:4,6,9,12,17,21`; counts 6/6 match `CATEGORY_DEFINITIONS`.
- **Plus modes:** particle-physics/boids `hasPlus:true` + 4 plus-exps each (consistent); softbody-jelly/gravity-nbody have no plus entry and no plus exps (consistent — drawer degrades gracefully, static list).
- **Page wiring (all 6, TR+EN):** `SandboxActionBar` + canvas + `SandboxLearningDrawer` + `SandboxPagination` with matching `sandboxId`/`lang`/`currentSlug`/`currentPath` (spot-checked boids + gravity-nbody line-by-line; remaining four grepped — all 24 prop sets correct).
- **Experiment↔UI fidelity:** every named control verified present in-canvas — COSMOS/SUPERNOVA/PULSAR/CORRAL/FUSION/ANTENNAE/CARTWHEEL (+TR GİRDAP/KOZMOS/SÜPERNOVA/İTİCİ), PREDATOR HAWK/MURMURATION/STARLING VORTEX/3-SPECIES WAR/ABYSSAL BLOOM/GLIDER SPIRAL (+TR AVCI ŞAHİN/SIĞIRCIK/3-TÜRLÜ/PLANÖR), 100-LYAPUNOV, FRACTAL BASIN + `const res = 80` (`DoublePendulumCanvas.astro:622`), phase-portrait canvas (`:113`), Viscosity control, `FUSUY Letters`, `Figure-8 3-Body`; numeric claims check out (fluid `N = 72` = "72x72 grid" in summary).
- **History plausibility:** Newton 1687; Reynolds SIGGRAPH 1987; STARFLAG k=7 topological neighbors (PNAS 2010); Stam Stable Fluids 1999; Verlet 1967 / Jakobsen GDC 2001; Poincaré 1887 3-body non-integrability; Chenciner–Montgomery figure-8 (Annals 2000, `arxiv.org/abs/math/0011268` → 200).
- **Tests:** `tests/challenger-katex-vfs-symmetry.mjs` PASSED (exit 0, covers KaTeX + EN/TR parity + VFS routes for all 32 incl. these 6); `tests/cruel-sandbox-ast-auditor.mjs` PASSED (exit 0; canvas lifecycle/teardown invariants — note: it audits canvas components, not drawer content, so Findings 1–4 are outside its lens).
- **No dead/orphan keys:** no EN-only/TR-only ids; all 32 TR + 32 EN pages exist; no resource entry with empty fields or placeholder text.

## Remediation priority
1. Finding 1 — flag DP exps + add fluid plus exp (both locales).
2. Finding 2 — replace Couzin URL (both locales, shared string).
3. Finding 5 — attribute-selector container lookup (one-line, prevents future breakage).
4. Findings 3, 4, 6 — opportune polish.
