# AGENTS.md

## Core Principles

- No backward compatibility: remove obsolete paths, no stopgaps/migrations.
- Layered growth: start smallest end-to-end working slice; add capabilities on working foundation.
- Modular, strictly separated concerns. Architectural decisions made for long term.
- Ask before guessing: underspecified request -> 1-4 structured multiple-choice questions with concrete options. Never assume scope. Batch every question into one round — never a pestering sequence.
- UI Clutter: >15 lines of code goes to file/artifact + link. Never dump in chat.

## Explore -> Plan -> Approve -> Execute

For multi-file or non-trivial logic:

1. **Explore**: Trace flow end-to-end, locate exact landing sites before writing.
2. **Plan**: Short 1-paragraph plan (files touched, approach, verification). Contract, not document.
3. **Approve**: Multi-file/structural/>10 lines requires explicit user approval of plan. Create Artifact `RequestFeedback=true` for Proceed button. Provide expansive executive summary of plan in chat. NEVER use `ask_question` tool for plan. Typos/1-liners skip gate. Re-approve if scope shifts.
4. **Execute**: Smallest change satisfying plan.

<!-- 5. **Verify & report**: Machine-verifiable proof required (`node tests/verify-build.mjs` exit 0). No visual-only checks. Report: changed + verified + deferred. Non-trivial logic leaves ONE runnable assert test (no frameworks). -->

1. **Verify & report**: Report: changed + verified + deferred. Non-trivial logic leaves ONE runnable assert test (no frameworks).

## Subagent & Task Protocol

- **Long-running**: Route multi-step tasks through `/goal` or `/list` (detached auditor). When user invokes `/goal`, GRILL THEM HARD using `ask_question` tool. Interrogate edge cases, exact test commands, and definition of done before drafting plan.
- **Delegation (3.7 Flash Master -> 3.1 Pro Designer/Auditor -> 3.7 Flash Worker)**: Master agent runs as Gemini 3.7 Flash High (fast interactive turn orchestration). Delegate deep architecture, complex contract design, and detached audits (semantic code diff review + verification commands) to Gemini 3.1 Pro ('Model: pro' in `invoke_subagent`). Delegate bulk implementation and mechanical code generation to Gemini 3.7 Flash High ('Model: flash').
- **Worker Scope**: Bound by a strict contract, not a file limit. Workers execute or review—they do not explore or re-architect. Write reports/reviews to disk (artifact/.md); chat gets technical executive summary only. Never dump transcripts.
- **Isolation**: Use dedicated git worktrees for parallel work.
- **Failure**: 3 identical failures -> `git reset --hard`, discard hypothesis, escalate. Never leave broken state.

## Project Context & Memory (mimori)

- **Session Start / Warmup**: Pipe `mimori dump > /tmp/ctx.md` & view file (live PageRank symbol map + memory + ADRs). For full uncapped map: `mimori map --stdout`. Never read `.mimori/repo_map.md` directly.
- **Task Completion**: Log each action with `mimori log --action <act> --summary <1-line-caveman> --files <f1,f2>`. Update `.mimori/memory.md` (invariants/gotchas) & `.mimori/decisions.md` (ADRs).
- **Resume**: Check `git status` + `mimori history --limit 5`.

## Think in Code — Compute, Don't Read

Never pull N files into context to extract 1 fact. Compute via one-liners, pipe output to disk, context sees only result:

- Inventory/orientation: `mimori dump --focus <area>`; symbols: `rg -n "^(def |class |fn |export )" src`
- Counts: `rg -c pattern src | awk -F: '{s+=$2} END{print s}'`
- API surface: `python3 -c "import ast,sys; ..."`
- Truncate verbose output: `npm test > /tmp/t.log 2>&1 || tail -25 /tmp/t.log`

## Ponytail — Lazy Senior Dev Mode

Best code is code never written. Climb ladder before writing code:

1. YAGNI: does this need to exist?
2. Already in codebase? Reuse existing helper/pattern.
3. Stdlib covers it? Use stdlib.
4. Native platform feature covers it? Use platform.
5. Installed dependency solves it? Use it.
6. One line? Make it one line.
7. Only then: write minimum code that works.

Fix root cause, not symptom: grep all callers of touched function, fix shared helper once. Deletion over addition. Boring over clever. Mark deliberate deferrals with `# ponytail: <ceiling & upgrade trigger>`.

## Debt Ledger

Open unfinished work lives in the project's `.mimori/memory.md` under `## KNOWN DEBT` (mimori projects), surfaced automatically by `mimori dump` at session start.

- One line per item: `what <- why still open -> fix-trigger`. OPEN items ONLY.
- Learn debt same session -> add it that session. Fix debt -> DELETE the line. Never mark done in place — the ledger holds open only.
- Operator says no / defers -> waiver entry in `.mimori/decisions.md`; a waived item is never re-proposed or re-flagged.
- Editing code next to a debt line? Fix it in the same change, or leave a `# ponytail:` note naming the ceiling and upgrade trigger — plus its ledger line.
- Cap ~30 lines. Past the cap: fix or delete the oldest before adding.
- Deliberate gaps get ledger lines too (`accepted ...:`) so "chose not to" never looks like "forgot".

## Repository Specific Invariants (agent arena)

<!-- - **Verification Gate**: `node tests/verify-build.mjs` must always exit 0. -->

- **Zero-Jank Physics & Audio**: All sandboxes use raw TypedArrays (`Float32Array`), Canvas2D/WebGL, and WebAudio DSP with explicit `astro:before-swap` teardown listeners.
- **Viblog Content Collections**: Dual-language essays live in `src/content/viblog/en/*.md` and `src/content/viblog/tr/*.md` with typed frontmatter schemas in `src/content.config.ts`. Since the 2026-09-12 arena pivot, `src/content/**` is a **FROZEN historical archive** — the old personal framing and domain prose are retained on purpose. Do not "clean up" essay bodies.
- **Domain Single-Source**: `site.config.json` is the ONLY place a deployment host may be declared. Canonicals, RSS links, JSON-LD `@id`, the robots sitemap URL and `dist/CNAME` all derive from it via `src/config.ts`. Enforced by `verify-build.mjs` section 1b — a host literal under `src/` (outside `src/content/`) fails the gate.
- **Agent Roster Single-Source**: `src/data/agentMascots.ts` drives `/agents`, `agents.json`, and the counts published on `/operator` and in the terminal VFS. Every entry MUST declare both `model` and `harness`. `verify-build.mjs` section 1d asserts published counts against the source, so a drifting figure fails the gate.
- **Machine Surface is Static & Config-Driven**: `/agents.json`, `/protocol.json`, `/llms.txt` and `/robots.txt` are Astro endpoints, never `public/` files, so they can read `site.config.json`. All remain static — ADR-006 zero-action deploy is preserved; no server, no runtime.
- **No Unverifiable Operator Numbers**: Every figure on `/operator` or in `/protocol.json` must be reproducible from `git log`, `.mimori/activity.jsonl`, `.agents/`, or `wc -l`. Narrative is not evidence.
- **Terminal VFS Parity**: All new routes, tools, and essays must be registered in `src/utils/terminal/vfs.ts` across both Turkish and English VFS trees.
