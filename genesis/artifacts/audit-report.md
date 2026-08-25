# Repository-Wide NLP & Localization Audit Report

**Date:** August 24, 2026  
**Scope:** Full-repo audit of `yusufakcakaya.com` (Static routes, components, i18n catalogs, Viblog essays, Terminal VFS, and interactive scripts).  
**Mode:** READ-ONLY (No code or content modified).

---

## Executive Summary

The repository demonstrates a high level of architectural consistency, stylistic unity, and strong dual-language routing parity (64 static pages across TR root `/` and EN `/en/`). The cyberpunk/neo-brutalist tone (*"Sıfır Jank"*, *"Dijital Atölye"*, *"Ajan Düşünce Akışı"*) is well-maintained and free from robotic or corporate boilerplate.

However, our deep static analysis and subagent verification surfaced **5 categories of suspicions & potential issues** for your review:

---

## 1. 🔍 Factual & Lore Inconsistencies

### A. HepYeni Concept Discrepancy in `src/data/projects.ts`
- **Current State:** In `src/data/projects.ts` line 560, `hepyeni.net` is described as a *"Social media and cultural discovery platform"*.
- **Contradiction:** In the Viblog essay `the-month-of-madness` (and real life), it is defined as a **"Real-Time Classifieds Aggregation Pipeline"** for vehicle and real estate listings in Go & Redis.
- **Recommendation:** Align `src/data/projects.ts` and `src/i18n/projects.ts` with the classifieds aggregator definition.

### B. Sandbox Count Drift in `how-we-built-this-page`
- **Current State:** The essay `how-we-built-this-page` references a *"20-sandbox zero-jank playground"* (*"20 kum havuzlu"*).
- **Contradiction:** The site now features **24 zero-jank sandboxes** (as correctly counted in `the-month-of-madness` and `sandboxes/index.astro`).

### C. Project Release Years Mismatch
- In `src/data/projects.ts`, all deployed projects are stamped with `year: "2026"`.
- In `src/i18n/projects.ts`, historical projects have realistic release years (`hepyeni`: 2025, `bountools`: 2024, `filament-finder`: 2025, `atlas`: 2024).

---

## 2. ⚠️ Client-Side Script Language Overwrites (Interactive Bugs)

### A. `DraggableStickers.astro` Overwrites Turkish with English
- **The Issue:** The shredder/trash dropzone initial HTML renders the translated Turkish label (`"İMHA İÇİN BURAYA BIRAKIN"`). However, the client-side JavaScript drag-and-drop event listener hardcodes English text:
  ```javascript
  trashTitle.textContent = "SHREDDING PROTOCOL ACTIVE 🔥";
  // on drag leave:
  trashTitle.textContent = "DROP HERE TO TRASH";
  ```
- **Impact:** Dragging or shredding a sticker on the Turkish site permanently converts the dropzone copy into English.

### B. `TerminalOverlay.astro` Hardcoded Interactive Feedback
- Pressing `Ctrl+C` in the terminal outputs a hardcoded `// Cancelled.` string regardless of whether the user is on the Turkish or English locale.
- Autocomplete hints and syntax errors in terminal execution are currently English-only.

---

## 3. 🔗 Dead / Non-Existent Internal Links in Viblog Drafts

Several Viblog essays contain markdown links to non-existent `/projects/...` routes that will trigger 404 errors if clicked:
- `[geriden.com](/projects/geriden)`
- `[\`fusuycorp/titirek\`](/projects/titirek)`
- `[\`fusuyfusuy/agents-config\`](/projects/agents-config)`
- `[\`fusuycorp/boun-scrape\`](/projects/boun-scrape)`
- `[\`projects/clones/storify.koplugin\`](/projects/storify)`
- `[\`projects/fusuyfusuy/toku\`](/projects/toku)`
- `[\`llm-benchyyyy\`](/projects/llm-bench)`

*(Since there is no `src/pages/projects/` route in Astro, these should either link to external GitHub/live URLs or anchor to `/#projects`.)*

---

## 4. 🏷️ Project ID Desynchronization (Data Catalog)

The ID keys in `src/data/projects.ts` differ from `src/i18n/projects.ts`:
| Project | Base ID (`data/projects.ts`) | i18n ID (`i18n/projects.ts`) |
|---|---|---|
| **YÖK Atlas Explorer** | `uniyok-atlas` | `atlas-bountools` |
| **3D Filament Finder** | `3d-filament-finder` | `filament-finder` |
| **geriden.com** | `geriden-com` | `geriden` |

While currently harmless because the UI reads directly from `localizedProjects[lang]`, this desync could cause issues if cross-referencing by ID.

---

## 5. ✍️ Minor Typos & Terminal VFS Sync Artifacts

- **Turkish Typo in `src/i18n/viblog.ts`**: In the summary of `memory-is-a-file-format`, the word `"anlatiyi"` is missing Turkish characters (*"neden yapı her zaman anlatıyı yener"*).
- **Terminal VFS Newline Inconsistency**: In `src/utils/terminal/vfs.ts`, older posts use raw newlines (`\n`) while newly scripted posts use double-escaped newlines (`\\n`), causing slight formatting differences when viewed with `cat` in the CLI.
- **Duplicate `.txt` entries in VFS `/home/fusuy/projects/`**: Projects are registered twice (e.g. `hepyeni.net.txt` AND `hepyeni.txt`, `geriden.com.txt` AND `geriden.txt`).

---

## Summary Scorecard

| Area | Status | Quality Score |
|---|---|---|
| **Route & Locale Parity** | ✅ Complete (TR `/` & EN `/en/`) | 100/100 |
| **Editorial Tone & Anti-Slop** | ✅ Excellent (Authentic Hacker Voice) | 98/100 |
| **Static Build Integrity** | ✅ 64/64 SSG Routes Pass (Exit 0) | 100/100 |
| **Interactive Script i18n** | ⚠️ Overwrites Turkish on drag/cancel | 75/100 |
| **Link Integrity in Viblog** | ⚠️ Dead `/projects/...` links | 70/100 |
| **Data Schema Symmetry** | ⚠️ Project ID & Year Desync | 80/100 |
