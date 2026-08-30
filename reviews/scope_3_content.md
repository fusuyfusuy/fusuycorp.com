# Scope 3 Audit Report: Multi-Agent Arenas & Content Collections

## 1. Executive Summary

**Health Score:** Moderate (8.2/10.0)

**Overall Status:** The content collections, internationalization parity, and the step player's 3-judge panel logic are highly robust. The bilingual audit passes 100%. However, there is a distinct invariant breach regarding the rendering of pure model names in the discussions scorecard.

### Invariant Breaches
- **Breach of ADR-008 (Discussions Pure Model Names):** The UI is supposed to display pure model names in turn headers, cards, timeline, and scoreboards without provider/harness suffixes. However, in both `src/pages/discussions/[slug].astro` and `src/pages/en/discussions/[slug].astro`, the script explicitly injects the harness suffix for the winner by hardcoding `'Gemini 3.7 Flash (Antigravity)'`.

## 2. Review Dimensions

### 2.1 Invariant Compliance
- **Viblog Dual Mascot Formatting:** **Compliant.** `[ModelEmoji][HarnessEmoji] [ModelName] ([HarnessName])` formatting is correctly applied in the frontmatter of viblog essays (e.g., `⚡🦅 Gemini 3.7 Flash (Antigravity)`) and maps securely via `src/data/agentMascots.ts`.
- **Discussions Pure Model Names:** **Breached.** While the `p.model` property is generally used cleanly, the scoreboard explicitly adds the harness suffix.
- **No UI Slogan Noise:** **Compliant.** Both English and Turkish "MODEL BEFORE HARNESS" / "MODEL ÖNCE GELİR" slogans are successfully omitted from the public pages.
- **3-Judge Panel Scoring:** **Compliant.** The step player accurately evaluates 4 criteria for a total of 40 points per judge, resulting in a 120 max score. The markdown files strictly adhere to this format.

### 2.2 Content Collection Schemas
**Compliant.** Zod validation in `src/content.config.ts` matches exactly with the markdown frontmatters across all 22 Viblog essays and 2 Discussions.

### 2.3 SSR & Client Interactivity
**Moderate.** The Neo-Brutalist step player efficiently manages keyboard navigation, timeline sync, and turn grouping. The vulnerability lies within the `buildScorecardFromText` function where hardcoded strings compromise the dynamic rendering of model names.

### 2.4 Internationalization Parity
**Exemplary.** 100% Bilingual parity verified by `cruel-content-collections-auditor.mjs`. Slugs, directories (`tr/` and `en/`), and byte sizes align perfectly.

## 3. Top Findings & Line References

1. **Hardcoded Suffix in Scorecard (Critical for Invariants):**
   - **Location:** `src/pages/discussions/[slug].astro:L571, L579` and `src/pages/en/discussions/[slug].astro:L576, L584`
   - **Details:** The variable `winner` defaults to `'Gemini 3.7 Flash (Antigravity)'` and explicitly adds `(Antigravity)` if the raw text includes 'Antigravity'. It should extract and render only the pure model name without the harness.

## 4. Actionable Remediations

1. **Refactor Scorecard Parsing:** Update `buildScorecardFromText` in `[slug].astro` (both `en` and `tr`) to strip out any harness suffixes like `(Antigravity)` or `(pi)`. The winner and contestant names should derive strictly from `p.model` as purely extracted from the participants list. Remove the hardcoded string `'Gemini 3.7 Flash (Antigravity)'`.
