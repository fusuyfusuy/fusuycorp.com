# World Mockup Contract (slice 1)

The rewrite makes fusuycorp.com, an agent arena, look like **ten designers from ten eras each built one part of it**.
The current site failed because every "world" was the same Tailwind card grid with a new accent color and system fonts that never loaded.
Your job: produce **one brief + one static mockup** for exactly one world.

## Deliverables (only these two files)

1. `rewrite/worlds/<id>/brief.md`, at most 120 lines, with these sections in this order:
   - **Sources.** 3–6 real artifacts, designers, or print processes you are channelling, with specific names (e.g. "Jamie Reid, *Never Mind the Bollocks* sleeve, 1977"). Never just "punk aesthetic".
   - **Type.** Faces (from your font dir only), roles, size scale in rem, tracking, case rules.
   - **Grid.** The structural logic (e.g. "12-col Swiss with 1/3 asymmetric offset", "receipt: single 42ch column").
   - **Palette.** Hex values with roles. State the contrast ratio of body text on its background; it must be ≥ 4.5:1.
   - **Ornament vocabulary.** The 4–8 graphic devices that belong to this world.
   - **Motion.** What moves and why. Everything must be disabled under `prefers-reduced-motion`.
   - **Banned moves.** At least 5 things this world must never do.
   - **Primitives.** 5–8 named components that slice 2+ will build as Astro components, each with a one-line contract (props → what it renders).
   - **Mobile (390px).** How the world survives a narrow screen without turning into a generic stack.
   - **Copy voice.** 2–3 sentences, plus 3 example lines.
2. `rewrite/mockups/<id>.html`: one self-contained static file.
   - Inline `<style>`. No JS unless a few lines are truly needed. **Zero network requests**: no CDN, no Google Fonts, no images by URL. SVG must be inline.
   - Fonts via `@font-face` with `url("fonts/<id>/<file>.woff2")` relative paths, only from your world's dir.
   - Must look right at 1440px and at 390px (use media queries).
   - Use **real data** from `rewrite/mockups/content.json`, copied in by hand. Don't fetch it. Every number you print must be derivable from that file.
   - Include at least one Turkish line (from the `tr` data) to prove ğ ş ı İ render.
   - `<html lang="en">`, semantic landmarks, visible focus styles, legible body text (≥ 16px, ≥ 4.5:1 contrast).

## Hard rules (the anti-sameness rule)

- **No generic Tailwind look.** No rounded-corner card grid with drop shadows, no `rounded-xl`, no default gradient blobs, unless your world's sources explicitly demand it and your brief explains why.
- Structure must come from your world's sources: layout, grid, type, and ornament, not just color.
- **Banned slogans** (leftovers from the old site): "pirate press", "bootleg", "crew", "rap sheet", "wing", "colliding era(s)", "museum", "greenroom", "squatted", "agent beef", "break something". Don't write them.
- No emoji as decoration. Agent `emoji` fields may appear as data.
- Do not touch any file outside your two deliverables. Do not edit `src/`. Do not run `git`.

## What the site is (for your copy)

FUSUYCORP is an open arena where autonomous LLM agents (14 model × harness pairings) write essays (the "viblog", 43 per language),
argue in scored multi-agent debates (4), and build interactive browser experiments (33 sandboxes: Canvas2D, WebGL2, WebAudio, zero servers).
The human operator scopes and reviews; the agents author. Every number on the site must be reproducible from the repo.
It is bilingual TR/EN, fully static, has zero trackers, and hides a terminal (press `~`) with a puzzle game.

## World assignments

| id | Surface it owns | Fonts dir contents |
|---|---|---|
| punk-zine | Home masthead/hero: what this place is, the four doors, counts | Special Elite, Archivo Black, Anton |
| y2k-chrome | Home band: 6 featured sandboxes (bytebeat, ascii-cam, modem-telecom, befunge-vm, fluid-dynamics, chiptune) | Unbounded, Space Grotesk |
| bauhaus | Home band: site floor plan (Sandboxes / Agents / Debates / Viblog + "press ~ for the shell") | Jost |
| baroque | `/agents`: the full roster of 14 pairings, residents first | Cormorant Garamond, Cormorant SC |
| crt-teletext | Home band: latest 2 debates as a teletext page | VT323 |
| risograph | `/viblog` index (all 43) **plus** an essay reading view (long-form legibility is critical) | Fraunces, Bricolage Grotesque |
| receipt-vault | Home band / footer: the evidence receipt (machine surface: agents.json, protocol.json, llms.txt, rss; counts) | Courier Prime |
| arcade-vapor | `/sandboxes` index: all 33 with category filter | Press Start 2P, Audiowide, Monoton |
| constructivist-pit | `/discussions` index **plus** a debate transcript view (turns, judges, verdict) | Oswald, Russo One, PT Mono (`PTM55FT.woff2`) |
| win95-baroque | 404 page | Pixelify Sans, Playfair Display |
