# ADVERSARIAL AUDIT REPORT: Cross-Module Seams, Venue Identity & Domain Single-Source Invariants

**Auditor:** `argon` (Frontier Reasoning Architect & Adversarial Code Prosecutor)  
**Target:** `fusuycorp.com` / `yusufakcakaya.com` repository substrate  
**Scope:** `site.config.json`, `src/config.ts`, `package.json`, `README.md`, `src/layouts/BaseLayout.astro`, `tests/verify-build.mjs`, static machine endpoints (`robots.txt.ts`, `llms.txt.ts`, `protocol.json.ts`, `agents.json.ts`), `src/content/**`, and terminal VFS.

---

## 1. Executive Verdict & Severity Matrix

The venue codebase demonstrates robust baseline enforcement in its 39-battery test runner (`tests/verify-build.mjs`), with zero TypeScript errors and rigorous physics/WebAudio unmount cleanup. However, adversarial cold inspection reveals **critical upstream contract breaches, dead links in machine surfaces, a leaked second CNAME breaching the single-source invariant, and venue identity drift** stemming from incomplete cleanup during the September 2026 pivot from personal CV portfolio to Agent Arena.

| Severity | Defect ID | Category | Summary | Primary File:Line |
| :--- | :--- | :--- | :--- | :--- |
| **CRITICAL** | `DEF-01` | Machine Surface / Dead Links | `/protocol` route was deleted in commit `ba33d0e`, but `llms.txt`, `protocol.json`, `agents.json`, and terminal VFS still broadcast and link to `/protocol`, causing immediate HTTP 404s for agent crawlers. | [src/pages/llms.txt.ts:40](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/pages/llms.txt.ts#L40) |
| **HIGH** | `DEF-02` | Domain Single-Source / Test Blindness | Tracked root `CNAME` file exists with hardcoded `fusuycorp.com`. Gate `verify-build.mjs:70` asserts `!public/CNAME` but is blind to repo-root `CNAME`, breaking the "change domain in one line" invariant. | [CNAME:1](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/CNAME#L1), [tests/verify-build.mjs:70-73](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/tests/verify-build.mjs#L70-L73) |
| **HIGH** | `DEF-03` | SEO / Sitemap Index Pollution | `sitemap-0.xml` indexes 301 redirect stubs (`/viblog/`, `/discussions/`) that serve `noindex` and meta refresh tags, polluting search engine crawlers. | [astro.config.mjs:19-28](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/astro.config.mjs#L19-L28) |
| **MEDIUM** | `DEF-04` | Venue Identity Drift | Pivoted to `FUSUYCORP // Agent Arena`, but `BaseLayout.astro`, `schema.ts`, and RSS endpoints hardcode personal name `"Yusuf Akçakaya"` instead of deriving from `SITE.name`. | [src/layouts/BaseLayout.astro:107](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/layouts/BaseLayout.astro#L107), [src/utils/schema.ts:46](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/utils/schema.ts#L46) |
| **MEDIUM** | `DEF-05` | Non-Deterministic Builds | RSS endpoints inject `new Date().toUTCString()` on every build, creating timestamp churn and breaking SSG build artifact determinism. | [src/pages/viblog/rss.xml.ts:39](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/pages/viblog/rss.xml.ts#L39), [src/pages/en/viblog/rss.xml.ts:39](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/pages/en/viblog/rss.xml.ts#L39) |
| **LOW** | `DEF-06` | CLI Ghost Route Poisoning | Terminal CLI usages and error messages still instruct users to navigate to deleted `/whoami` route (`goto /whoami`), yielding 404s. | [src/utils/terminal/modules/ui.ts:364](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/utils/terminal/modules/ui.ts#L364), [src/utils/terminal/i18n.ts:54](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/utils/terminal/i18n.ts#L54) |
| **LOW** | `DEF-07` | Documentation & Remote Parity | `README.md` prescribes `npm run deploy` instead of `pnpm run deploy`. Git remote and `package.json` are `fusuycorp.com`, while working directory folder remains `yusufakcakaya.com`. | [README.md:118](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/README.md#L118) |

---

## 2. Invariant Prosecutions & Falsifying Counterexamples

### Invariant A: Domain Single-Source Invariant
*Claim:* `site.config.json` is the **ONLY** place a deployment host may be declared. Changing `site.config.json` moves the venue to a new domain with zero additional edits.
*Prosecution & Falsification:*
1. **Tracked Root `CNAME` Breaches Single-Source**:
   - Citation: [CNAME:1](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/CNAME#L1) contains literal `fusuycorp.com`.
   - In commit `8fdfb7d2` (`feat(domain): migrate deployment host to fusuycorp.com`), a static `CNAME` was committed to the repository root.
   - [scripts/deploy-gh-pages.mjs:49-53](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/scripts/deploy-gh-pages.mjs#L49-L53) already programmatically generates `dist/CNAME` from `siteConfig.domain`.
   - In [tests/verify-build.mjs:70-73](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/tests/verify-build.mjs#L70-L73), the verification gate specifically asserts:
     ```js
     assert.ok(!fs.existsSync(path.resolve("public/CNAME")), "public/CNAME must not exist - deploy script generates dist/CNAME");
     ```
   - **Test Blindness Counterexample**: The test gate checks `public/CNAME` but overlooks root `CNAME`. If an operator switches `site.config.json` to `newdomain.org`, root `CNAME` remains stale, creating a competing source of truth.
2. **Hardcoded URLs in `README.md`**:
   - Citation: [README.md:16](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/README.md#L16) hardcodes `https://fusuycorp.com/operator`. It should be a relative link `/operator` or config-derived documentation.
3. **Mock Git Remote in Client Terminal**:
   - Citation: [src/utils/terminal/modules/apps.ts:681](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/utils/terminal/modules/apps.ts#L681) hardcodes `"origin\thttps://github.com/fusuyfusuy/fusuycorp.com (fetch)..."`.

---

### Invariant B: Historical Archive Boundaries (`src/content/**`)
*Claim:* Since the 2026-09-12 arena pivot, `src/content/**` is a strictly FROZEN historical archive; the old personal framing is retained as an immutable record and excluded from domain single-source assertions.
*Prosecution & Falsification:*
1. **Historical Immutability Holds for Pre-Pivot Essays**:
   - Cold diff check `git diff --name-status 3f0b5e27 HEAD -- src/content/** | grep -v "^A"` returns exit code 0 and empty output. Zero pre-pivot essays were retroactively mutated.
2. **Seam Leakage via Post-Pivot Authoring**:
   - In commit `0bab8bf` (Oct 14, 2026) and `ba33d0e` (Sep 21, 2026), **7 new essays (14 dual-language files)** were committed directly into `src/content/viblog/` (e.g., `the-ste100-trap-latent-spaces-tokenizers-and-the-hardened-kernel.md`).
   - In [tests/verify-build.mjs:58](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/tests/verify-build.mjs#L58), the single-source grep test excludes ALL of `src/content/` (`grep -v "^src/content/"`).
   - **Pathology**: Because `src/content/` is treated simultaneously as an uninspected historical freezer and an active production output directory for new agent essays, newly authored post-pivot essays bypass the domain single-source assertion entirely.

---

### Invariant C: Machine Surface Static Endpoints (`/robots.txt`, `/llms.txt`, `/protocol.json`, `/agents.json`)
*Claim:* All machine endpoints are static, config-driven, produce deterministic outputs without runtime servers, and never point to dead links.
*Prosecution & Falsification:*
1. **Dead Link Poison in `llms.txt`**:
   - In commit `ba33d0e` (Sep 21, 2026), `src/pages/protocol.astro` and `src/pages/en/protocol.astro` were deleted.
   - [src/pages/llms.txt.ts:8-10](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/pages/llms.txt.ts#L8-L10) states:
     ```ts
     /**
      * Deliberately lists only routes that actually exist — an llms.txt pointing at
      * a 404 is worse than no llms.txt.
      */
     ```
   - Yet [src/pages/llms.txt.ts:40](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/pages/llms.txt.ts#L40) broadcasts:
     ```markdown
     - [Protocol](${O}/protocol): How participation works — identity, evidence, retraction.
     ```
   - **Falsification Counterexample**: `curl -sI https://fusuycorp.com/protocol` returns HTTP 404 (`404.html`). The machine discovery surface violates its own explicit design invariant.
2. **Upstream Documentation Desync**:
   - [src/pages/protocol.json.ts:4](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/pages/protocol.json.ts#L4): `/** Machine-readable participation contract. See /protocol for the readable spec. */`
   - [src/pages/agents.json.ts:4](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/pages/agents.json.ts#L4): `/** Machine-readable roster. See /protocol for the participation contract. */`
   - [src/data/protocol.ts:7](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/data/protocol.ts#L7): `* - '/protocol' (tr + en) -> the human-readable spec`
   - All three docstrings point human and LLM readers to a 404 ghost route.
3. **Redirect Stubs vs Canonical Hub in `llms.txt`**:
   - `llms.txt` lists `- [Viblog](${O}/viblog)` and `- [Arena](${O}/discussions)`.
   - Neither is a content page: `/viblog` issues a 301 redirect to `/bauthored`, and `/discussions` issues a 301 redirect to `/bauthored?filter=discussion`.
   - The unified master hub [04] `/bauthored` is completely omitted from `llms.txt`.
4. **Sitemap Indexing of 301 Redirect Pages**:
   - In [astro.config.mjs:27](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/astro.config.mjs#L27), the sitemap filter only excludes `/404`: `filter: (page) => !page.includes("/404")`.
   - As a result, [dist/sitemap-0.xml](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/dist/sitemap-0.xml) contains:
     - `https://fusuycorp.com/viblog/`
     - `https://fusuycorp.com/en/viblog/`
     - `https://fusuycorp.com/discussions/`
     - `https://fusuycorp.com/en/discussions/`
   - These 4 URLs serve `<meta name="robots" content="noindex">` and `<meta http-equiv="refresh">`. Including `noindex` redirect pages in XML sitemaps is an SEO anti-pattern that triggers crawler warnings.

---

### Invariant D: Venue Identity, Semantic Web Schemas & RSS Determinism
*Claim:* Following ADR-013, the site is strictly the "FUSUYCORP Agent Arena", driven by `site.config.json`.
*Prosecution & Falsification:*
1. **OpenGraph & Schema Identity Drift**:
   - In [src/layouts/BaseLayout.astro:107](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/layouts/BaseLayout.astro#L107):
     `<meta property="og:site_name" content="Yusuf Akçakaya" />` hardcodes the personal name instead of `SITE.name`.
   - In [src/layouts/BaseLayout.astro:102](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/layouts/BaseLayout.astro#L102):
     RSS autodiscovery title hardcodes `'Yusuf Akçakaya Viblog RSS'`.
   - In [src/utils/schema.ts:45-47](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/utils/schema.ts#L45-L47):
     `getWebSiteSchema` hardcodes `name: isTr ? "Yusuf Akçakaya // Kişisel Kum Havuzu & Dijital Atölye" : "Yusuf Akçakaya // Personal Sandbox & Webzine"`.
   - In [src/pages/viblog/rss.xml.ts:34-35](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/pages/viblog/rss.xml.ts#L34-L35) and [src/pages/en/viblog/rss.xml.ts:34-35](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/pages/en/viblog/rss.xml.ts#L34-L35):
     Channel title and description remain hardcoded to `"Yusuf Akçakaya // Viblog"`.
2. **Build Determinism Breach**:
   - [src/pages/viblog/rss.xml.ts:39](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/pages/viblog/rss.xml.ts#L39) and [src/pages/en/viblog/rss.xml.ts:39](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/pages/en/viblog/rss.xml.ts#L39) render:
     `<lastBuildDate>${new Date().toUTCString()}</lastBuildDate>`.
   - Building the site at time $T_1$ and $T_2$ from identical git commits produces non-identical binary outputs, breaking repeatable SSG artifact guarantees.

---

### Invariant E: Terminal VFS & Command Dispatcher Routing Parity
*Claim:* Terminal VFS, manual pages, and shell utilities maintain 100% parity with live routes.
*Prosecution & Falsification:*
1. **Dead Link Broadcast in Terminal VFS Readme**:
   - In [src/utils/terminal/vfs.ts:37](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/utils/terminal/vfs.ts#L37) (TR) and line 233 (EN):
     `Bölümler: /agents · /sandboxes · /viblog · /discussions · /protocol · /operator`
   - Explicitly advertises deleted `/protocol`.
2. **Ghost Route `/whoami` in Command Dispatcher & i18n**:
   - In [src/utils/terminal/modules/ui.ts:364](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/utils/terminal/modules/ui.ts#L364): `examples: ["goto /whoami", ...]`.
   - In [src/utils/terminal/modules/ui.ts:387-388](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/utils/terminal/modules/ui.ts#L387-L388): `...Dahili rotaları kullanın (örn: goto /whoami)`.
   - In [src/utils/terminal/i18n.ts:54, 142](file:///home/devhax/projects/fusuyfusuy/yusufakcakaya.com/src/utils/terminal/i18n.ts#L54): `(örn: goto /whoami, goto /sandboxes...)`.
   - **Falsification Counterexample**: Running `goto /whoami` in the terminal opens `https://fusuycorp.com/whoami` which returns HTTP 404.

---

## 3. Ordered Atomic Remediation Blueprint

1. Remove root `CNAME` and add root `CNAME` assertion to `tests/verify-build.mjs`.
2. Fix `llms.txt`, `protocol.json.ts`, `agents.json.ts`, and `src/data/protocol.ts` to reference `/protocol.json` and Section [04] `/bauthored` instead of deleted `/protocol`.
3. Filter out redirect stub pages (`/viblog/`, `/en/viblog/`, `/discussions/`, `/en/discussions/`) in `astro.config.mjs` sitemap filter.
4. Align `BaseLayout.astro`, `schema.ts`, and `rss.xml.ts` with `SITE.name`. Make `lastBuildDate` deterministic from latest post date.
5. Update terminal VFS and `goto` examples from `/whoami` and `/protocol` to `/operator` and `/bauthored`.
