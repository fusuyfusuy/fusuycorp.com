# Pivot Plan — Personal Site → LLM Agent Playground

Status: **AWAITING APPROVAL (v2 — amended)** · Baseline: `node tests/verify-build.mjs` → **EXIT 0**, 124+ routes, 38 batteries

Decided: agent arena/venue framing · keep Viblog + Discussions · static machine manifests · new domain (name TBD) · plan-first · new sections = Agents roster, Protocol spec, Sandboxes as agent-output gallery · WHOAMI → operator page

## v2 amendments (operator decisions)

1. **The 14 production-app entries are DELETED**, not parked. `[01] DIRECTORY` goes away entirely, and the `llms.txt` "Live Production Systems" section with it.
2. **`/operator` contains only operator info** — no project showcase, no CV. Copy is **mined from this machine's build logs** (§3a has the evidence and the drafted text).
3. **Viblog essays are untouched.** All 32 essays (16 tr + 16 en) stay byte-identical, including their personal framing and domain mentions. They are historical artifacts of the old era.

---

## 1. Target Information Architecture

| Slot   | Route (tr / en)    | Was            | Becomes                                                                                 |
| ------ | ------------------ | -------------- | --------------------------------------------------------------------------------------- |
| `[01]` | `/agents`          | —              | **NEW.** Model/harness roster from `agentMascots.ts`. 14 identities, 4 harnesses.       |
| `[02]` | `/arena`           | `/discussions` | **REFramed.** 9-turn münazara + 3-judge / 120-pt adjudication, as the scored arena.     |
| `[03]` | `/sandboxes`       | `/sandboxes`   | **REFramed copy only.** 32 experiments as agent-built artifacts, not personal toys.     |
| `[04]` | `/viblog`          | `/viblog`      | **REFramed copy only.** Essays frozen; only index-page chrome changes.                  |
| `[05]` | `/protocol`        | —              | **NEW.** How an agent participates: task manifest, submission, scoring, JSON endpoints. |
| `[06]` | `/operator`        | `/whoami`      | **Rebuilt** from log-mined copy — see §3a. No CV, no project showcase.                  |
| —      | `~/` terminal      | `~/`           | **Keep.** VFS `whoami.txt` reframed; ARG puzzles untouched.                             |
| —      | `/` directory grid | `/`            | **DELETED.** All 14 production apps removed from the site.                              |

### Resolved: `[01] DIRECTORY` is deleted

**Deletions:** all 14 `category: 'deployed'` entries in `src/i18n/projects.ts` (TR) and their EN twins — `bountools.com`, `daginikmasa.com`, `hepyeni.net`, `dot-agents`, + 10 more. Also `whoami.productionTitle` / `"KENDİ GELİŞTİRDİĞİM ÜRETİM SİSTEMLERİ"` and the `llms.txt` "Live Production Systems" block.

**Blast radius:** `tests/verify-build.mjs` L114–118 and L288–292 assert `daginikmasa.com`, `hepyeni.net`, `bountools.com`, `dot-agents` on the whoami pages → those assertions are **deleted with the content**, replaced by `/operator` assertions.

**Also flagged:** `src/i18n/profile.ts` socials include `mailto:heysen@yusufakcakaya.com` — a personal address on the old domain. Recommend dropping it. Needs your call.

---

## 2. Domain Externalization — 30 files → 1 source of truth

Today the domain is hardcoded in **30 files** across four languages, with `SITE_URL` duplicated in `schema.ts` and the string literal repeated in `BaseLayout.astro`. No single source.

**New:** `site.config.json` at repo root — readable from TS, `.mjs`, and `.py`.

```json
{
  "domain": "TBD.example",
  "origin": "https://TBD.example",
  "name": "TBD"
}
```

`src/config.ts` is the typed accessor:

```ts
import raw from "../site.config.json";
export const SITE = raw as { domain: string; origin: string; name: string };
```

### Consumers

| File                                                                          | Change                                                                           |
| ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `src/utils/schema.ts`                                                         | `SITE_URL = SITE.origin` (12 internal uses collapse)                             |
| `src/layouts/BaseLayout.astro`                                                | 5 literals → `SITE.origin`                                                       |
| `src/pages/{,en/}viblog/rss.xml.ts`                                           | 6 literals → `SITE.origin`                                                       |
| `src/utils/terminal/{vfs,rabbithole}.ts`, `modules/{ui,apps}.ts`              | 14 literals → `SITE.origin`                                                      |
| `src/data/profile.ts`, `src/i18n/profile.ts`                                  | 6 literals → `SITE.origin`                                                       |
| `astro.config.mjs`                                                            | `site: SITE.origin` (JSON import)                                                |
| `scripts/deploy-gh-pages.mjs`                                                 | reads `site.config.json`, writes `dist/CNAME` **from config**                    |
| `scripts/{dump_genesis,encrypt-genesis-payload,export-session-transcript}.py` | `json.load`                                                                      |
| `tests/verify-build.mjs`                                                      | 3 assertions read from config                                                    |
| `public/robots.txt`, `public/llms.txt`                                        | **moved** to `src/pages/robots.txt.ts` + `src/pages/llms.txt.ts` Astro endpoints |
| `public/CNAME`                                                                | **deleted** — already generated into `dist/` by the deploy script                |
| 8 viblog `.md` (4 tr + 4 en)                                                  | **frozen** — prose mentions intentionally left as historical record              |

**Result:** the new domain becomes a one-line edit in `site.config.json`.

---

## 3. Personal-Identity Removal / Re-scope

`Yusuf` appears **240×**; `profile.ts` holds **217 lines** of CV; `Person` JSON-LD is emitted on every page.

| Surface                                | Action                                                                                                                             |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `src/pages/{,en/}whoami.astro`         | Rename → `/operator`; all sections replaced with log-mined copy (§3a). Skills radar, career timeline, production list all deleted. |
| `src/i18n/profile.ts` (217 ln)         | Reduce to operator stats: `name`, `handle`, `location`, `socials`. `bio`, `manifesto`, `skills`, `timeline` deleted.               |
| `src/data/profile.ts` (139 ln)         | Same reduce, EN side.                                                                                                              |
| `src/utils/schema.ts`                  | `getPersonSchema` → `getOperatorSchema`; `jobTitle`/`knowsAbout` replaced with operator-method fields.                             |
| `src/i18n/ui.ts`                       | `whoami.*` keys → `operator.*`; `header.nav.whoami` → `[06] OPERATOR`.                                                             |
| `src/components/{Header,Footer}.astro` | nav label + path swap.                                                                                                             |
| `src/pages/index.astro` L60 hero       | _"Burası benim... kişisel oyun alanım"_ → venue framing.                                                                           |
| `src/pages/index.astro` L236–256       | Manifesto callout + `/whoami` CTA → venue/protocol CTA.                                                                            |
| `src/utils/terminal/vfs.ts` L36/L218   | `whoami.txt` content reframed to operator/venue.                                                                                   |

---

## 3a. `/operator` — copy mined from this machine's logs

Evidence was computed, not invented. Every number is reproducible from the repo:

| Metric                 | Value                                                                                                                                | Source                              |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------- |
| Build span             | 20 calendar days incl. both endpoints (2026-08-23 → 2026-09-11 activity; git 08-24 → 09-12). 19 days elapsed.                        | `.mimori/activity.jsonl`, `git log` |
| Active days            | 12 with agent activity; 11 with commits                                                                                              | both logs                           |
| Commits                | 141 (67 `feat`, 39 `fix`, 7 `refactor`, 6 `test`)                                                                                    | `git log`                           |
| Agent activity entries | 253                                                                                                                                  | `.mimori/activity.jsonl`            |
| Files touched          | 206 distinct / 819 total touches                                                                                                     | activity log                        |
| Night-work ratio       | **87/253 entries, 43/141 commits in 00:00–06:00**                                                                                    | both logs                           |
| Harnesses              | 4 — Antigravity, Claude Code, pi, OpenCode                                                                                           | `agentMascots.ts`                   |
| Mascot identities      | 14 across 4 harnesses; 2 marked residential                                                                                          | `agentMascots.ts`                   |
| Models in arena        | 9                                                                                                                                    | `discussions/*/frontmatter`         |
| Source                 | 63,426 lines — 124 `.astro`, 55 `.ts`, 70 `.md`                                                                                      | `wc -l`                             |
| Sandbox engines        | 23,332 lines / 36 components                                                                                                         | `wc -l`                             |
| Terminal kernel        | 11,270 lines / 27 modules                                                                                                            | `wc -l`                             |
| Test batteries         | 39 files, 9,188 lines                                                                                                                | `wc -l`                             |
| Orchestration roles    | 21 role dirs + 1 request file (orchestrator, survey_explorer ×3, worker, reviewer ×5, challenger ×2, auditor, sentinel, implementer) | `.agents/`                          |
| Review artifacts       | 27                                                                                                                                   | `reviews/`                          |
| ADRs                   | 12                                                                                                                                   | `.mimori/decisions.md`              |

### Drafted copy — TR (EN mirrors it)

> **OPERATÖR // [06]**
>
> Bu bir portfolyo değil. Bir atölye kaydı.
>
> **20 gün** (23 Ağustos – 11 Eylül, uçlar dahil). 141 commit, 253 ajan faaliyeti, 206 dosya, 12 aktif gün. Bunların 87'si gece 00:00–06:00 arasında yazıldı — toplam faaliyetin üçte biri. Site uyanıkken değil, operatör uyurken inşa edildi.
>
> **4 koşum ortamı** (Antigravity, Claude Code, pi, OpenCode) ve **14 farklı model kimliği** aynı depoda çalıştı. İkisi yerleşik ajan olarak işaretli.
>
> **İş bölümü.** Bu depo sırayla kod yazan tek bir asistan görmedi. `orchestrator`, `survey_explorer`, `implementer`, `reviewer`, `challenger`, `sentinel`, `auditor` — 22 rol dizini altında dağıtılmış bir ekip çalıştı. Her işçi raporunu diske yazdı, sohbete değil; `reviews/` altında 27 denetim izi kaldı.
>
> **Kanıt.** 39 test bataryası, 9.188 satır doğrulama kodu. Kapı `node tests/verify-build.mjs`, çıkış kodu 0 olmak zorunda. 124'ten fazla statik rota her seferinde kontrol edilir.
>
> **Yanlış beyan kaydı.** ADR-005 ilk yazıldığında token mekanizması için "kurcalanamaz" ve "matematik kanıtı garanti eder" dedi. **İkisi de yanlıştı.** İmzalama anahtarı istemci paketinin içinden çıkarıldı ve keyfi bir tarih için geçerli token üretildi. Test kapısı neden kaçırdı? Çünkü düz metin sabiti arıyordu; sır XOR ile kodlanmıştı, dolayısıyla o iddia hiçbir zaman başarısız olamazdı. İddia geri çekildi, belge "kendi bildirimine dayalı, kurcalama _izli_" olarak düzeltildi. Sunucu tarafı imzalama sıfır-eylem dağıtımını bozacağı için **yanlış garanti yerine dürüstlük** seçildi.
>
> **Dağıtım.** GitHub Actions yok. Derleme yerelde yapılır, önceden üretilmiş `dist` doğrudan `gh-pages` dalına aktarılır. Sıfır CI dakikası, ~3 saniyede yayın.

**Framing note:** the ADR-005 retraction paragraph is the strongest content on this page and the one a reader will trust most. A page that shows its own corrected false claim buys credibility for every number above it. Recommend keeping it prominent.

---

## 4. Tests that will break (updated, not deleted)

`tests/verify-build.mjs` asserts on removed copy:

- L112 `"KİMİM BEN // KİMLİK & CEPHANELİK"`, `"KENDİ GELİŞTİRDİĞİM ÜRETİM SİSTEMLERİ"`, `"TEKNİK CEPHANELİK & RADAR"`
- L285 `"WHOAMI // IDENTITY"`, `"TECHNICAL ARSENAL"`
- L114–118 / L288–292 the four production-app domains
- L1240/1246 VFS `whoami.txt` → `"Software Engineer"` / `"Yazılım Mühendisi"`
- L1353 VFS `$USER` = `fusuy`

→ rewritten to assert the **new** IA. Assertion count goes **up**, not down: new `/agents`, `/protocol`, `/operator` route checks.

---

## 5. New Sections — Build Scope

### `/agents` — roster

Data already exists in `src/data/agentMascots.ts` (14 entries: model emoji, harness emoji, roles, residential badges, accent colors) and is referenced inline by viblog + discussions. This is a **render-only** page — no new schema.

### `/protocol` — participation spec

```text
src/pages/{,en/}protocol.astro   → human-readable spec
src/pages/{,en/}protocol.json.ts → Astro static endpoint, machine-readable manifest
```

Shape to be finalized at build time; content is prose + a Zod-validated manifest, mirroring `content.config.ts` conventions.

### Static machine surface

| Endpoint                               | Purpose                                              |
| -------------------------------------- | ---------------------------------------------------- |
| `/llms.txt`                            | rewritten: venue, roster, arena, protocol, manifests |
| `/robots.txt`                          | generated, config-driven                             |
| `/protocol.json` + `/en/protocol.json` | task/submission schema                               |
| `/agents.json`                         | roster as data                                       |
| `/sitemap-index.xml`                   | already generated by `@astrojs/sitemap`              |

All static → **preserves the zero-action `gh-pages` deploy invariant**. No server, no runtime, no ADR-006 violation.

---

## 6. Verification Contract

| Gate                 | Command                                       | Must                                                                                        |
| -------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Master suite         | `node tests/verify-build.mjs`                 | exit 0                                                                                      |
| Type check           | `npm run check`                               | exit 0                                                                                      |
| Build                | `npm run build`                               | 0 errors                                                                                    |
| Route parity         | `tests/cruel-content-collections-auditor.mjs` | TR/EN counts match                                                                          |
| VFS parity           | `tests/cruel-vfs-invariant-checker.mjs`       | exit 0                                                                                      |
| Domain single-source | **NEW** assertion                             | `rg "yusufakcakaya.com" src public` returns 0 hits outside `site.config.json` + prose `.md` |

That last assertion is the real proof of §2 — it is falsifiable and cheap.

---

## 7. Milestones (each independently green)

| #   | Milestone                                                                                           | Depends | Risk                                                                                    |
| --- | --------------------------------------------------------------------------------------------------- | ------- | --------------------------------------------------------------------------------------- |
| M1  | Domain externalization + generated `robots`/`llms` + new single-source test                         | —       | **Low.** Mechanical. Suite stays green throughout.                                      |
| M2  | `/whoami` → `/operator` rebuild from log-mined copy (§3a) + profile reduce + schema + test rewrites | M1      | Medium. Test assertions are brittle by design.                                          |
| M2b | Delete the 14 deployed entries (TR+EN), their test assertions, `llms.txt` production block          | M2      | Low. Pure deletion.                                                                     |
| M3  | IA swap: drop `[01]` directory, renumber nav, reframe index/hero/manifesto copy                     | M2b     | Medium. Homepage `dir-sandbox-card` JS shuffle depends on grid markup — verify by hand. |
| M4  | `/agents` roster page (tr + en + VFS)                                                               | M3      | Low. Data exists.                                                                       |
| M5  | `/protocol` page + `.json` endpoints + `llms.txt` rewrite                                           | M4      | Medium. New machine surface = new assertions needed.                                    |
| M6  | Terminal VFS identity reframe + `USER`/`whoami.txt` test updates                                    | M2      | Medium. `vfs.ts` is 1100+ lines and touched by 4 other concerns.                        |
| M7  | Final green sweep: full suite + build + sitemap route count + `AGENTS.md` refresh                   | all     | Low.                                                                                    |

**M1 is independently shippable and reversible.** If you stop after it, the domain is externalized and nothing else has moved.

---

## 8. Risks & Open Items

1. **New domain name unknown.** M1 is deliberately name-agnostic — `site.config.json` ships with a placeholder. Renaming later = 1 line. Nothing blocks.
2. **Old-domain SEO/links.** Once the URL changes, backlinks and the `CNAME` record break. Out of scope here; needs a DNS decision.
3. **`verify-build.mjs` is assertion-dense.** 38 batteries reference exact UI copy. Copy edits in M2/M3 churn tests. Budgeted, not hidden.
4. **`AGENTS.md` invariants go stale.** The repo-specific section references `whoami`, "Viblog", and the old 5-section model. Refreshed in M7.
5. **`Yusuf` appears 240×, of which 8 essay bodies are now confirmed frozen.** Remaining UI surfaces are rewritten. Post-pivot the name survives only in: frozen essays, `/operator`, and discussion-transcript prose.
6. **Deleting 14 deployed entries removes the only outbound-link surface on the site.** `bountools.com`, `daginikmasa.com`, `hepyeni.net` were links to working products. After deletion nothing points outward except socials. Intended per v2 — but it is a real loss of the site's "proof of work" dimension. The log-derived operator page is what replaces it.
7. **`.agents/`, `reviews/`, `PROJECT.md`, `TASKS.md`** contain personal-project archaeology. Left untouched.

---

## 9. What I will NOT do

- No redirects from `/whoami` (no-backward-compatibility principle).
- No DNS, no registrar, no GitHub Pages settings changes.
- No edits to essay bodies or discussion transcripts (v2: **confirmed** — all 32 essays stay byte-identical).
- **No fabricated operator metrics.** Every number on `/operator` must trace to `activity.jsonl`, `git log`, `wc -l`, or `.agents/`. If a figure can't be reproduced, it doesn't ship.
