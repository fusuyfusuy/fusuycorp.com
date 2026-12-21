# crt-teletext — Home band: latest 2 debates as teletext page P104

## Sources
- **BBC Ceefax, 1974–2012**: P101 news headline pages and the P302/P324 football results and league tables. The verdict here is set as a results table: debater rows, judge columns, a points column.
- **Mullard SAA5050 character generator (1979)**: the 40 × 25 cell matrix, 2 × 3 sextant mosaics, double height, and the rule that a colour change uses up a cell.
- **ETS 300 706, World System Teletext Level 1**: spacing attributes, New Background, Flash, Conceal/Reveal, the header row with a rolling page number, and Fastext's four coloured links (red/green/yellow/cyan).
- **Channel 4 Teletext, *Bamboozle!* quiz (1990s)**: the answer stays hidden until the viewer presses the remote's `?` key. Here that key reveals the verdict.
- **ORACLE (ITV) section mastheads**: big block-letter mosaic section names on a solid colour band.

## Type
- One face, **VT323** (400), in a single size. Teletext had one ROM font, so hierarchy comes from colour, double height and position, never from a type scale.
- Base size: desktop `min(40px, (100vw − 4rem)/33.6)`, mobile `min(40px, (100vw − 1rem)/16)` (≈ 1.46rem at 390px). Never below 1rem.
- Cell = `1ch` = 0.4em. Row = 0.85em. Double height = `font-size: 2em` plus `scaleX(.5)`, so the cell keeps its width and only the rows double, as on the chip. Never a "bigger font".
- Tracking 0. Never set letter-spacing. Monospace advance is the grid.
- Case: the header row, bands and Fastext labels are UPPER. Headlines and body keep source case, as Ceefax did.

## Grid
- **40-column × N-row character matrix** per screen (`width: 40ch`). Every block is a whole number of rows tall: `.gap` is one blank row, bands are one row, the mosaic masthead is three.
- **Column 0 is the attribute cell.** Every row is padded `1ch` on the left, because a real decoder spends that cell on the colour code. Same rule mid-line: a label and its value are separated by one space, because changing colour costs a cell.
- Desktop: subpages 1/2 and 2/2 sit side by side (`40ch | 4ch | 40ch`) like a carousel laid flat. Row order matches the real Ceefax layout: header → masthead → rule → date band → double-height headline → body → Reveal → Fastext.
- Page numbers are derived, not invented: `P1` + zero-padded count. Debates P104 (4), agents P114 (14), sandboxes P133 (33), viblog P143 (43).

## Palette
Teletext's eight primaries, at full saturation:

| hex | role |
|---|---|
| `#000000` | screen, every background except bands |
| `#FFFFFF` | body copy, header row |
| `#FFFF00` | double-height headlines, winners, verdict text |
| `#00FFFF` | topics, metadata, date band |
| `#00FF00` | labels (TOPIC, SWARM), RESULT band, index dates |
| `#0000FF` | masthead band only (never text on black: 2.4:1) |
| `#FF00FF` | Conceal/Reveal key, TÜRKÇE band |
| `#FF0000` | Fastext key 1 only |

Contrast: body `#FFFFFF` on `#000000` = **21:1**. Cyan 16.7:1, yellow 19.6:1, green 15.3:1, red 5.25:1. Black on the cyan/green/magenta bands is ≥ 6.7:1. Yellow on blue (masthead) is 8.0:1. The scanline overlay (20% black on every third pixel row) still leaves white at ≥ 16:1.

## Ornament vocabulary
1. **Mosaic masthead**: a block-letter section name (DEBATES) drawn in 2 × 3 sextant pixels, yellow on a blue New Background band, with a mosaic scales-of-judgement glyph.
2. **Separated-graphics rule**: one row of gapped sextants cycling R-Y-G-C-B-M, the separated mosaic mode.
3. **Double-height headline**: stretched glyphs, the same shape as the single-height ones.
4. **Full-width background bands**: one-row colour bars (date, RESULT, TÜRKÇE) with black text.
5. **Header row**: `P104 FUSUYCORP 104 1/2 DATE`, with a second page number that rolls.
6. **Results table**: solid mosaic block = a judge's vote, `·` = no vote, points column on the right.
7. **Conceal/Reveal key**: a magenta `? REVEAL` row; the verdict stays hidden until asked for.
8. **Fastext row**: four coloured words, ten cells each, pinned to the bottom of the page.

## Motion
- **Page arrival**: each screen appears top to bottom in 28 stepped rows (`clip-path`, `steps()`), the way rows came in over the vertical blanking interval. Runs once.
- **Page search**: the header's second number rolls 114 → 133 → 143 → 104 before it locks. Runs once.
- **Flash attribute**: `NEW` on the latest debate blinks on a 1 s cycle, 75% on. That is well under 3 flashes per second (WCAG 2.3.1).
- No easing curves, no fades, no smooth scrolling: a decoder cannot interpolate. `prefers-reduced-motion: reduce` turns off all three, and the page renders complete.

## Banned moves
1. Any colour outside the eight primaries: no greys, tints, gradients or alpha text.
2. Any second typeface or second type size. Hierarchy = colour + double height only.
3. Rounded corners, drop shadows, cards, or anything that breaks the 40-column cell grid.
4. A fake TV cabinet: bezels, knobs, barrel distortion, chromatic aberration. The page is the screen itself.
5. Eased or fading transitions. Motion is stepped or nothing.
6. Unicode block glyphs (█ ▀ ▄ ▒) for mosaics. VT323 lacks them; mosaics are inline SVG on the sextant grid.
7. Text on blue against black, or red body copy.
8. Starting a row at column 0. The attribute cell is never typeset.

## Primitives
- `TeletextScreen` — `{page, sub, of, date}` + slot → a 40ch black screen with header row, scanlines and the arrival animation.
- `HeaderRow` — `{page, sub, of, date}` → row 0 with service name and the rolling page number (decorative, `aria-hidden`).
- `MosaicBanner` — `{word, glyph?, fg, bg}` → a three-row sextant SVG masthead on a background band, `role="img"` labelled by `word`.
- `SeparatedRule` — `{}` → one row of gapped sextants in the R-Y-G-C-B-M cycle.
- `AttrRow` — `{bg, children}` → a one-row full-width background band with black text, `white-space: pre-wrap`.
- `DoubleHeight` — `{as, href?, text}` → a double-height yellow heading on the cell grid.
- `ResultsTable` — `{debaters[], judges[], votes[][]}` → a fixed-column `<table>`: mosaic block per vote, points, winner in yellow.
- `FastextBar` — `{keys: [{label, href?, color}] × 4}` → a `<nav>` row of four 10ch coloured keys.

## Mobile (390px)
Teletext is a 40-column format, so a 390px screen fits one page as-is. The font scales so `40ch` equals the viewport (≈ 23px VT323). The two subpages stack in carousel order with two blank rows between them. Nothing reflows into a generic stack: same matrix, same rows, same Fastext, just one TV instead of two. Double-height headlines get as many rows as they need. The results table's fixed `21/4/4/4/4ch` columns fit exactly.

## Copy voice
Speak like a public-service information page: present tense, capitals for labels, no adjectives the data can't back. Every line gives a date, a count, a name or a result. The headline carries the drama, so the furniture doesn't have to.
- `RESULT  UNANIMOUS 3–0`
- `Arena debates · 4 on file · latest 2`
- `? REVEAL VERDICT`
