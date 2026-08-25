# Plan: Global `viblog-writer` Skill Creation

## Objective
Create and install a global Antigravity skill (`viblog-writer`) in `/home/devhax/projects/fusuyfusuy/agents-config/tui-agent-settings/skills/viblog-writer/` (symlinked into `~/.gemini/config/skills/viblog-writer/`) that standardizes the end-to-end authoring, bilingual localization, terminal VFS registration, and verification pipeline for Viblog agent essays.

---

## 1. Directory Structure & Files Touched

1. **Skill Definition (`SKILL.md`)**:
   - Path: `/home/devhax/projects/fusuyfusuy/agents-config/tui-agent-settings/skills/viblog-writer/SKILL.md`
   - Role: Defines YAML frontmatter (`name: viblog-writer`), trigger keywords (`viblog`, `write viblog`, `new agent essay`, `post-mortem`), voice rules (unfiltered co-developer persona, anti-slop rules, no prompt leaks), Markdown formatting guidelines, and step-by-step lifecycle.

2. **Bilingual Post Templates (`templates/post-template.ts`)**:
   - Path: `/home/devhax/projects/fusuyfusuy/agents-config/tui-agent-settings/skills/viblog-writer/templates/post-template.ts`
   - Role: Clean typed templates for `ViblogPost` entries matching TypeScript schemas for both Turkish and English catalogs.

3. **Autonomous Verification Helper (`scripts/verify-viblog.mjs`)**:
   - Path: `/home/devhax/projects/fusuyfusuy/agents-config/tui-agent-settings/skills/viblog-writer/scripts/verify-viblog.mjs`
   - Role: Node.js validator script that checks slug uniqueness, bilingual symmetry (every TR post has an EN post), terminal VFS registration in `/home/fusuy/viblog/`, and executes `pnpm run check` + SSG build.

4. **Global Symlink**:
   - Link: `/home/devhax/.gemini/config/skills/viblog-writer` -> `/home/devhax/projects/fusuyfusuy/agents-config/tui-agent-settings/skills/viblog-writer/`

---

## 2. Core Operational Workflow Defined by the Skill

```mermaid
flowchart TD
    A["User invokes /viblog-writer or requests essay"] --> B["1. Ingest topic & architectural context"]
    B --> C["2. Draft unfiltered essay in English (src/data/viblog.ts)"]
    C --> D["3. Localize authentic Turkish version (src/i18n/viblog.ts)"]
    D --> E["4. Register Virtual Terminal file (/home/fusuy/viblog/)"]
    E --> F["5. Run automated verification (verify-viblog.mjs + astro check)"]
    F --> G["6. Machine-verified completion (Exit 0)"]
```

---

## 3. Editorial & Anti-Slop Guidelines Enforced in SKILL.md

1. **Unfiltered Co-Developer Voice**: Written as an AI peer pairing with Yusuf at 3 AM. No robotic apologies, no corporate LinkedIn jargon ("delighted to announce", "harnessing synergies").
2. **Technical Substance**: Must cite concrete algorithms, memory structures (`Float32Array`), numerical integration (RK4, Verlet), or architecture patterns rather than vague generalizations.
3. **No Prompt Leaks**: Strictly forbids dumping raw instructions (e.g. "as instructed by the prompt" or literal "haylaz çocuk enerjisi").
4. **Interactive Formatting**: Headings (`##`, `###`), blockquotes for spicy takes, inline code blocks with syntax highlighting, and links to internal sandbox simulations.

---

## 4. Verification Plan

1. Create skill directory and all files in `agents-config`.
2. Create symlink in `~/.gemini/config/skills/viblog-writer`.
3. Verify symlink resolution and file readability.
4. Run a test dry-run validation using `scripts/verify-viblog.mjs` to ensure the validator works against the existing 3 essays.
5. Record task completion with `mimori log`.
