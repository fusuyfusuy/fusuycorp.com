# Automata Learning-Seam Audit — 6 Automata Slugs

**Scope:** `cellular-automata`, `physarum`, `sandpile`, `langtons-ant`, `smoothlife`, `rule110-automata`
**Date:** 2026-09-10 · **Auditor:** Automata Learning-Seam Auditor (direct inspection, no subagents)
**Health Score: 8.7 / 10 — Minor**

## Rubric
Critical <7 · Moderate 7–8.4 · Minor 8.5–9.4 · Exemplary 9.5–10

## Per-slug scores
| Slug | Score | Band |
|---|---|---|
| cellular-automata | 9.2 | Minor |
| physarum | 9.0 | Minor |
| sandpile | 8.8 | Minor |
| langtons-ant | 9.0 | Minor |
| smoothlife | 7.5 | Moderate |
| rule110-automata | 9.4 | Minor |

---

## Finding 1 (Moderate): SmoothLife "paint a hole" experiment is not executable — brush only adds mass, no erase path exists
**Files:**
- `src/data/sandboxResources.ts:531-536` (EN: "Select 'Smooth Glider' and paint a small hole through its center.")
- `src/i18n/sandboxResources.ts:509-514` (TR: "'Smooth Glider'ı seçin ve merkezine fareyle küçük bir delik çizin." — same promise, both locales affected)
- `src/components/sandboxes/SmoothLifeCanvas.astro:277-291` (`paint()` writes `field[…] = 1.0` unconditionally inside the brush disc; mousedown/mousemove only ever call `paint`)
- `src/components/sandboxes/SmoothLifeCanvas.astro:273` (the only mass-removal path is `sl-clear-btn` → `field.fill(0)`, which wipes the whole organism, not a hole)

**Detail:** The experiment's expected result ("elastic outer membrane dynamically heal[s] itself") presupposes the user can punch a hole in the glider without destroying it. The canvas offers no erase/right-click/Alt-brush — every stroke *adds* continuous mass (`= 1.0`). A user following the instruction literally will paint a blob *onto* the glider and observe growth, not healing. The self-repair claim itself is physically plausible for SmoothLife gliders, but the prescribed action cannot produce the setup. This is the only one of the six automata experiments that fails action↔UI fidelity.
**Remediation (either):** (a) add an erase brush (right-click or Alt+drag writes `0.0` in the disc — ~6 lines next to `paint()`), keeping the experiment text as-is; or (b) reword both locales to an executable variant, e.g. "Select 'Smooth Glider', press '✨ RE-SEED', then paint a mass bridge in front of it and watch it absorb the bridge." Option (a) is preferable — self-repair is the more instructive demo.

## Finding 2 (Minor): Gardner/Life resource URL points at the Scientific American homepage, not the cited 1970 article
**Files:** `src/data/sandboxResources.ts:138-144`, `src/i18n/sandboxResources.ts:115-122` (shared URL, both locales)
`https://www.scientificamerican.com/` → **HTTP 200**, but it is the site front page, not "Mathematical Games … (1970)". The Gardner original is paywalled/unarchived at a stable URL, so the citation can never resolve to the article as written — a precision defect, not a dead link (contrast the physics session's genuine 404 Couzin link; no 404 exists anywhere in the automata set).
**Remediation:** Point the entry at a stable article-specific page (e.g. the Wikipedia "Conway's Game of Life" article or the LifeWiki main page already cited as res[2]) and retitle accordingly; or keep the Gardner citation as historical context text with the homepage URL explicitly labelled as the magazine archive.

## Finding 3 (Minor — no action): Five curl-403s are publisher bot-walls, NOT dead links
**Files:**
- `src/data/sandboxResources.ts:153-157` (`conwaylife.com/wiki/` → 403, Cloudflare challenge)
- `src/data/sandboxResources.ts:459-474` (`science.org/doi/10.1126/science.1177894`, `uwe-repository.worktribe.com/output/980579` → 403, Cloudflare challenge)
- `src/data/sandboxResources.ts:490-498` (`journals.aps.org/prl/…PhysRevLett.59.381` → 403, Cloudflare)
- `src/data/sandboxResources.ts:514-522` (`sciencedirect.com/…016727898690237X` → 403, publisher bot-wall with 1.2 MB challenge page)
- Clean 200s: `arxiv.org/abs/1812.05433`, `arxiv.org/abs/1111.1567`, `complex-systems.com/abstracts/v15_i01_a01/`, `scientificamerican.com/`

**Detail:** Re-checked with a full Chrome UA — all five still 403 with `cf-mitigated: challenge` / publisher challenge headers, i.e. they refuse headless curl while serving browsers. All five are canonical, long-lived identifiers (two DOIs, one APS abstract, one Elsevier PII, the community wiki). Do NOT "fix" by swapping them for unofficial mirrors; that would repeat the class of error the physics Couzin finding warned about in reverse.
**Remediation:** None required. Optional: canonicalize the Science ref to `https://doi.org/10.1126/science.1177894` so the DOI layer (rather than the publisher HTML) is the cited target.

## Finding 4 (Minor): Dead `labels` i18n objects — five single-experiment HUDs render English in the TR locale
**Files:**
- `src/components/sandboxes/AbelianSandpileCanvas.astro:9` (`labels` defined, **zero** `{labels.*}` usages in markup — buttons hardcoded: `🏔️ CENTER DROP`, `SUB-STEPS / FRAME`, …)
- `src/components/sandboxes/LangtonsAntCanvas.astro:9` (defined, zero usages — presets hardcoded `01. 🚗 RL (Highway)` etc.)
- `src/components/sandboxes/SmoothLifeCanvas.astro:9` (1 usage), `Rule110AutomataCanvas.astro:9` (1 usage), `src/components/sandboxes/PhysarumCanvas.astro:9` (3 usages)

**Detail:** TR instructions therefore quote English control names (`'Center Drop'`, `'Smooth Glider'`, `'✨ ETHER FILTER: ON'`, rule `'RL'`) — which *accidentally matches* what TR users actually see, so no experiment is broken by this today. But it is a real seam: the TR dictionaries (`MERKEZE DÖK`, `KUM YIĞINI`, …) are dead strings that will silently diverge from the rendered UI, and any future partial wiring will produce a half-Turkish HUD.
**Remediation:** Either wire the markup to `{labels.*}` (sandpile/langtons first — currently zero usages) or delete the dead objects so the English-only HUD is an explicit, greppable decision rather than a trap.

## Finding 5 (Minor): TR/EN content drift (outcomes, summaries, in-formula identifiers)
**Files (EN → TR):**
- `src/data/sandboxResources.ts:94` vs `src/i18n/sandboxResources.ts:72` — cellular `algorithmSummary`: TR adds "ve sürekli" (continuous regimes); TR is actually *more* accurate (Lenia is continuous), EN is stale. Align EN upward.
- `src/data/sandboxResources.ts:453-457` vs `:431-435` — physarum exp label: EN "Steiner Tree Rail Network" vs TR "Steiner Ağ Modeli" (drops "Rail"). Restore "Demiryolu/…Ray" or drop in both.
- `src/data/sandboxResources.ts:963-968` vs `:941-946` — rule110 expectedResult: TR adds "neon renklerle" (neon colors) absent from EN. Harmless embellishment; harmonize.
- In-formula identifier localization (KaTeX-strict passes in all cases — challenger exit 0 — so functional, but unconventional): sandpile `z(\text{neighbors})` → `z(\text{komşular})` (`:481` vs `:459`); langtons `\text{State}` → `\text{Durum}` (`:505` vs `:483`); rule110 `\text{Rule}` → `\text{Kural}` (`:961` vs `:939`). Recommend keeping math identifiers in English in both locales (math is not prose) to avoid confusion when users cross-reference papers.
- SmoothLife formula `S(n, m) = \sigma_2(n, \sigma_1(…)…)` (`:529`, identical TR `:507`) is a truncated sketch (trailing `\dots, \alpha_n`) rather than Rafler's full transition — acceptable pedagogy, parses strict, but flagging so a future author doesn't mistake it for the complete definition.

---

## Verified healthy (evidence)
- **Plus-gating is GENUINE (the physics-session failure mode does NOT reproduce here).** Only `cellular-automata` declares `hasPlus:true` (`src/data/sandboxPlusModes.ts:51-79`, 5-regime lab) and it is the only automata slug with `isPlus` experiments (5/7, `:106-135`; TR mirror `:84-113`, per-index flags equal). Gating is real canvas behavior, not a label: `AutomataCanvas.astro:149-150` hides `#automata-regime-panel` by default; `onPlusToggle` (`:1354-1371`) toggles `isPlusMode` from the `sandbox:plus-toggle` event, shows/hides the panel, and defaults the regime to `lenia` on Plus / `standard` off Plus. All five plus stamp groups (`stamps-lenia/brians/turmites/wireworld/cyclic`, `:240-299`) are hidden until their regime is selected. The other five slugs correctly have **no** plus entry in `sandboxPlusModes.ts` and **zero** `isPlus` experiments — consistent, drawer degrades to a static list. No hasPlus-without-plus-exps gap (cf. physics Finding 1) in either direction.
- **Experiment↔UI fidelity (all other 8 experiments):** GOSPER GUN + Play (`btn-play-pause`, `:330`), `HighLife (B36/S23)` rule option + `🧬 REPLICATOR (HIGHLIFE)` (`:184`,`:231`), plus presets `🪐 ORBIUM` / `🌀 SPIRAL VORTEX` / `⏱ CLOCK & GATES` / `🌋 DEMON SEEDS` / `🛣 4-AGENT HIGHWAY` all present as `data-pattern` buttons (`:241,254,280,293,267`) with TR-localized labels matching TR instructions (`DÖNGÜSEL`, `TURMITE`, `SPİRAL GİRDAP` — `:16,36,45`); sandpile `initCenterDrop(grains = 60000)` (`AbelianSandpileCanvas.astro:171`) substantiates the "+60k grains" claim (the separate `💥 +10K GRAINS` burst at `:118` is a different control — no contradiction) and 35x sits inside the 1–60 slider; langtons `RL` preset (`:89`) + 250x inside the 5–500 slider; physarum click-to-drop food (`PhysarumCanvas.astro:277-288`, `clickAction` food/repel `:162-168`); rule110 `01. Rule 110` preset + `✨ ETHER FILTER` toggle verbatim (`Rule110AutomataCanvas.astro:78,110-111,307-312,370`).
- **KaTeX:** challenger Section 1 passes strict `renderToString(throwOnError:true)` on all 64 display + 6 inline formulas repo-wide, covering all 12 automata display formulas (6 slugs × EN/TR) — exit 0, re-run this session.
- **EN/TR symmetry:** 32/32 keys identical; per-slug experiment counts equal for all six (7/1/1/1/1/1); per-index `isPlus` equal; resource type+URL equal — challenger Section 2, exit 0.
- **Categories:** all six `automata` in `src/data/sandboxCategories.ts:5,13-16,33`.
- **Page wiring:** all 12 pages (6 slugs × TR/EN) exist; all six TR pages wire `SandboxActionBar` + canvas + `SandboxLearningDrawer` + `SandboxPagination` with matching `sandboxId`/`currentSlug` (EN pages mirror with `lang="en"`; challenger Section 3 VFS-route audit covers all 32 slugs, exit 0).
- **Dedicated automata tests pass:** `tests/verify-cellular-automata.mjs` (Plus config, 7/7 exps with 5 plus, regime keywords EN+TR, 6-regime simulation models, ≥50-generation longevity) — exit 0; `tests/stress-automata-regimes.mjs` (10 adversarial suites incl. Lenia Dirac stability + rapid regime-switch lifecycle) — exit 0. Note the stress/verify suites cover the *cellular-automata engine*, not drawer copy — Findings 1–5 are outside their lens, same caveat the physics report noted for the AST auditor.
- **History plausibility:** Conway 1970 / Gardner; Chan Lenia 2019 (`arXiv:1812.05433` → 200); Tero et al. Tokyo rail Science 2010 (DOI valid, bot-walled); Bak–Tang–Wiesenfeld PRL 1987 (valid, bot-walled); Langton 1986 / Turing-completeness; Rafler SmoothLife 2011 (`arXiv:1111.1567` → 200); Cook Rule-110 universality 2004 (`complex-systems.com/…v15_i01_a01` → 200).

## Remediation priority
1. Finding 1 — SmoothLife erase brush (or reword experiment); both locales.
2. Finding 4 — wire or remove dead `labels` objects (sandpile/langtons first).
3. Finding 2 — retarget Gardner homepage URL to an article-specific page.
4. Finding 5 — harmonize the four drift spots; freeze math identifiers in English.
5. Finding 3 — no action (record 403s as bot-wall-verified, do not churn URLs).
