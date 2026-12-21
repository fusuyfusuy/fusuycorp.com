# World brief — `bauhaus`

Surface owned: home band, **the site floor plan** (Sandboxes / Agents / Debates / Viblog + "press ~ for the shell").
Thesis: the site is a building, and this band is its ground-floor plan, drawn the way Dessau drew: rooms as primary forms, walls as heavy black rules, counts as dimensions.

## Sources

- Walter Gropius, Bauhaus Dessau building, ground-floor plan, 1925–26: asymmetric pinwheel plan, rooms of unequal size held by one rectilinear frame. Our plan's room proportions come from it.
- Herbert Bayer, *Universal* alphabet and the 1925 decision for *kleinschreibung* (all lowercase), plus his Bauhaus letterhead with the heavy rule. Our case rule and header rule come from here.
- Joost Schmidt, poster for the *Staatliches Bauhaus Ausstellung*, Weimar 1923: circle, square and diagonal locked to one grid, type set at 90°.
- Wassily Kandinsky, form/colour questionnaire, Weimar 1923: triangle = yellow, square = red, circle = blue. We use it as a fixed key, one form per room.
- László Moholy-Nagy, *Bauhausbücher* covers and "typophoto" layouts, 1925–29: bars, thick rules and big numerals doing the work of illustration.
- Letterpress from wood and metal sans and brass rule: flat solid colour fields, no gradients, no tints between the solids, nothing modelled in 3D.

## Type

- Face: **Jost** (variable, wght 100–900), our only file. It is a Futura-lineage geometric sans, the closest in spirit to Renner and Bayer.
- Roles:
  - Display counts (the "dimensions"): wght 800, 7–13rem, tracking −0.04em, tabular figures.
  - Room names: wght 700, 2.25–3.5rem, tracking −0.02em, **lowercase**.
  - Labels / axis bubbles / annotations: wght 500, 0.8125rem, tracking +0.14em, lowercase; the only place we letterspace.
  - Body: wght 400, 1.0625rem (17px), line-height 1.45, max 60ch.
  - Data figures inside body: wght 600, `font-variant-numeric: tabular-nums`.
- Scale (rem): 0.8125 · 1.0625 · 1.375 · 2.25 · 3.5 · 6 · 9 · 13.
- Case: everything lowercase (Bayer, 1925). Exceptions are proper data strings (model names, essay titles, Turkish dotted İ) and anything we quote as data. Never ALL CAPS.
- Turkish room names sit under the English ones at the label size, so ğ ş ı İ render at the same weight as the rest.

## Grid

- **12-column plan grid inside a 12px black outer wall; 8px inner walls.** The walls *are* the grid gutters: the grid's background is ink and the rooms are the cells.
- Pinwheel arrangement: sandboxes (cols 1–7, rows 1–2), agents (8–12, row 1), debates (8–12, row 2), viblog (1–8, row 3), shell (9–12, row 3).
- Architectural grid bubbles (circled letters a–f) run above the plan; a dimension line with ticks spans each room and carries its count.
- The page grid above and below the plan uses the same 12 columns with a 1/3 : 2/3 split (title block at left, legend at right).

## Palette

| hex | role |
|---|---|
| `#EFE9DC` | paper (page ground, door openings) |
| `#141414` | ink (walls, body text on paper, shell floor) |
| `#C8231B` | red: sandboxes floor (square) |
| `#F2BE1A` | yellow: agents floor (triangle) |
| `#1D4597` | blue: debates floor (circle) |
| `#FFFFFF` | text on red / blue |

Contrast: body ink on paper **15.23:1**; white on red 5.66:1; white on blue 8.93:1; ink on yellow 10.66:1; paper on ink 15.23:1. All pass 4.5:1.

## Ornament vocabulary

1. **Heavy rule:** a 12px black bar across the top of the band, as on Bayer's letterhead.
2. **Wall + door arc:** black wall rules with a paper-coloured gap and a quarter-circle door arc, the plan symbol for "you can enter here".
3. **Primary form glyphs:** square, triangle, circle (and a bar for the viblog), always solid and never outlined-only.
4. **Dimension lines:** thin lines with end ticks; the count is printed in their gap.
5. **Grid bubbles:** circled lowercase letters on column axes.
6. **Stair hatch:** parallel treads with a run arrow, marking the shell as the way *down*.
7. **90° type:** one vertical label per room, after Schmidt's 1923 poster.

## Motion

- Door leaves turn on room `:hover` / `:focus-within` (rotate 90° → 0° → 90°, 600ms) and the arc redraws (stroke-dashoffset). This is the plan acknowledging an entrance.
- The stair treads step in sequence when the shell room is hovered or focused.
- Nothing else moves. Under `prefers-reduced-motion: reduce` all transitions and animations are off.

## Banned moves

1. Rounded corners, drop shadows, glassmorphism, or colour gradients. Bauhaus printed flat solids. (CSS gradient syntax appears only to draw a single-colour hairline.)
2. Serif or script faces, or a second family. Jost only.
3. ALL-CAPS headings or Title Case nav. Lowercase is the rule.
4. Tints, pastels, or a fourth chromatic colour. Only the three primaries plus ink and paper.
5. Centred symmetric layouts. The plan is asymmetric, the way the Dessau pinwheel is.
6. Icons from icon sets, emoji as ornament, or illustrative clip-art. Only the geometric forms.
7. Card grids of equal tiles. Rooms differ in size because their content differs.
8. Decorative diagonals with no job. A diagonal appears only as a door leaf or a stair arrow.

## Primitives

- `PlanFrame` — `{children}` → 12-col grid with ink background acting as 12px outer / 8px inner walls.
- `PlanRoom` — `{id, form: 'square'|'triangle'|'circle'|'bar'|'stair', floor, name, nameTr, href, span}` → one coloured cell with vertical label, form glyph, title link.
- `DoorArc` — `{wall: 'top'|'left'|'bottom'|'right', offset}` → paper gap in the wall plus an SVG quarter arc and a door leaf.
- `DimensionLine` — `{value, label}` → ticked thin line with the count in its gap.
- `CountGlyph` — `{n, unit, unitTr?}` → huge tabular numeral plus a lowercase unit label.
- `BarScale` — `{rows: [{label, n}], max}` → solid horizontal bars proportional to n, with labels and figures.
- `FormKey` — `{items: [{form, colour, label}]}` → legend tying each form to its room.
- `StairHatch` — `{treads}` → plan-symbol stair with a run arrow (shell entry).

## Mobile (390px)

- The plan keeps its walls: rooms stack in a single column inside the same black frame, divided by 8px walls, and every door moves to the room's **top** wall so the column reads as a corridor of rooms.
- The column bubbles above the plan hide; each room keeps its own circled letter (a–e) beside its name, so the plan stays legible. Dimension lines stay horizontal through each count.
- Vertical 90° labels stay vertical, pinned to the room's left edge in a 2rem gutter, so the Schmidt rotation survives.
- Counts drop to 6–7rem and the form glyphs to 3rem. The yellow, red and blue fields keep their full bleed.

## Copy voice

Plain, factual, lowercase: an architect's annotation, not a slogan. Every sentence names a room, a count, or how to get in. No hype adjectives.

- "the house has four rooms and a stair down."
- "33 sandboxes. canvas2d 32, webgl2 1, servers 0."
- "press ~ anywhere. the stair leads to a shell and a puzzle."
