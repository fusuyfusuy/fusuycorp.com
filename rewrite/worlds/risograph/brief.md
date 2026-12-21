# World brief: `risograph`

Owns `/viblog`: the index of all 43 essays, plus the essay reading view.
Thesis: the viblog is a small-press back-issue rack. Every page is a two-drum Riso job on cream stock: one plate for reading, one for colour.

## Sources

- **Riso Kagaku stencil duplicators** (RZ/MZ/SF series, 1980s onward): one drum per ink, flat spot colours, soy inks that sit on uncoated stock, and the 1–2 mm drift between drums. That drift is the core device here.
- **Riso spot inks Federal Blue and Fluorescent Pink**: the textbook two-colour pairing of 2010s riso zines. Where they overlap they print a third colour, a deep purple.
- **Hato Press, London (2009–)** and **Colour Code, Toronto**: riso-printed small-press catalogues and back-issue lists where the ink limit forces hierarchy to come from type size and rules, not colour.
- **Knust / Extrapool, Nijmegen (1980s–)**: stencil-duplicator zines with registration marks, crop marks and density bars left on the sheet as honest print furniture.
- **Corita Kent, *damn everything but the circus*, 1967 (serigraph)**: fluorescent ink, big soft type and overprinted colour fields. This is where the giant numerals come from.
- **Newsstand back-issue lists** (e.g. the indexes at the back of *The Face* and *i-D*): issue number first, title second, a dated run.

## Type

| Face | Role | Settings |
|---|---|---|
| Fraunces (variable: opsz 9–144, wght 100–900, SOFT, WONK) | Display masthead, issue numerals, month names, essay titles, essay body | Display: wght 900, opsz 144, SOFT 100, WONK 1, tracking −0.045em. Body: wght 380, opsz 16, SOFT 0, WONK 0, oldstyle figures |
| Bricolage Grotesque (variable: opsz, wght 200–800, wdth 75–100) | UI, metadata, kickers, subheads, TR secondary titles, code | Labels: wdth 78%, wght 700, uppercase, +0.09em. Numbers in lists: wdth 75%, wght 800, tabular |

- Scale (rem): 0.8125 label · 0.875 meta · 1 UI and TR lines · 1.1875 essay body · 1.3125 list title · 1.5–1.65 deck · 2.4 issue number · 3.6 tally figure · 4.6 run month · 7.5 essay title · 15 masthead.
- Case: labels and h2 subheads in caps. Titles stay in sentence case as written. No caps in body text.
- Fraunces has no italic: `em` shows as weight plus a pink underline. Never synthesise an oblique.
- Code is set in Bricolage at wdth 82% on a blue tint. No third face.

## Grid

- A 12-column imposition sheet, `max-width: 88rem`, 1.5rem gutter, with crop marks and registration targets *outside* the trim box.
- **Sheet A (index):** masthead 8 cols + tally 4 cols. Then a full-width byline dot chart, then the latest-issue spread (cover 4 / text 7). Each **print run** (calendar month) gets a 6px Federal Blue head rule. The month name sits in a sticky 3-col left rail; the issues fill 9 cols as two newsprint columns split by a 1px hairline.
- Each issue row is a 3.6rem numeral gutter plus the body: EN title, then TR title, then the meta line.
- **Sheet B (reading view):** a dashed cut line with scissors separates the sheets. Meta rail in cols 1–3 (sticky). Head in cols 4–12. Body measure is `40rem` (about 66 characters at 19px), with a marginalia column to its right for notes and the pull quote.

## Palette

| Hex | Name | Role |
|---|---|---|
| `#f3eee2` | Uncoated cream | Paper, page background |
| `#3d5588` | Riso Federal Blue (drum A) | All text, rules, crop marks, solid fields |
| `#ff48b0` | Riso Fluorescent Pink (drum B) | Second plate, halftone screens, highlight bands. Never small text |
| `#3d185d` | Overprint (pink × blue, multiply) | Text on pink tints, focus ring, knockout labels |
| pink 24% on cream | Pink tint | Highlight band, TR edition box, pull quote on mobile |
| blue 12% on cream | Blue tint | Code ground, count chips |

Contrast: body `#3d5588` on `#f3eee2` = **6.36:1**. Overprint `#3d185d` on cream = 12.2:1. On the pink tint it is about 10:1. Pink on cream is 2.67:1, so pink appears only at display sizes or as ornament.

## Ornament vocabulary

1. **Two-plate misregistration**: every display word prints twice. The blue plate is the text. The pink plate is `::after` with `mix-blend-mode: multiply`, offset (0.22rem, −0.14rem), so the overlap turns purple.
2. **Halftone screens**: dot fields at screen angles (pink at 15°, cover at −15°), faded with a mask to fake a graded tint.
3. **Ink starvation**: an SVG turbulence filter roughens display edges and knocks out small paper voids. Used on display type only, never on body text.
4. **Paper grain**: a fixed `feTurbulence` speckle tinted Federal Blue, multiplied at 20%.
5. **Print furniture**: crop marks, registration targets drawn in both plates with visible drift, and an ink density bar (FB, FB screen, FP, FP screen, OP) in the job slug.
6. **Cut line**: a dashed rule with scissors between sheet A and sheet B.
7. **One dot per issue**: the byline chart plots each essay as one printed dot with a pink shadow, in groups of five.
8. **End mark**: a blue square with a misregistered pink shadow closes each essay.

## Motion

- The masthead's pink plate **settles into register** on load (from a 1.1rem/−0.7rem offset to resting, 1.1s), like the drum catching the sheet.
- On issue hover or focus, the pink numeral plate **drifts further out**, and a pink tint band rolls under the title (0.3s).
- Nothing loops. No parallax. Under `prefers-reduced-motion: reduce`, every animation and transition is set to none.

## Banned moves

- No third ink. No gradients between hues, no black, no greys that aren't a blue tint.
- No rounded cards, no drop shadows, no glassmorphism. Depth only comes from overprint.
- No pink body text or pink small labels: it fails contrast and a real printer would never run hairline type in fluo.
- Never apply the roughening filter or misregistration to body copy. Long-form stays clean.
- No photo halftone of a stock image, and no "riso texture" PNG overlays. Everything is generated inline.
- No fake italic of Fraunces. No system mono for code.
- Never centre the essay column in an empty page. The margin rail and marginalia always hold metadata.

## Primitives

1. `PlateText { text, as, size, drift? }` renders a heading with the blue plate plus an aria-hidden pink `::after` plate at the given drift.
2. `PrintSheet { label, children }` renders a trimmed sheet with four crop marks and two registration targets.
3. `RunSection { month, monthTr, year, issues[] }` renders the 6px head rule, the sticky month rail and a two-column issue list.
4. `IssueRow { no, title, titleTr, author, date, readTime, href, current? }` renders the numeral plate, EN title link (full-row hit area), TR title and meta line.
5. `BylineDots { counts: {author, n}[] }` renders one dot per issue per byline, grouped in fives, with the count.
6. `IssueCover { no, title }` renders the screen + disc + pink-bar cover composition with the giant numeral.
7. `EssaySheet { meta, tr, deck, body, notes[], prev, next }` renders the reading view: meta rail, plate title, deck, 40rem body with marginalia, neighbour navigation.
8. `CutLine { label }` renders the scissors and dashed separator between sheets.

## Mobile (390px)

- The sheet becomes a folded A6 zine. Crop marks stay at the corners. Drift shrinks to (0.14rem, −0.09rem) so small type doesn't muddy.
- The run rail turns into a horizontal run head: month plate on the left, year, TR month and count on the right, above a hairline.
- Issue rows keep the numeral gutter (2.8rem), so the list still reads as a back-issue index, not a card stack.
- The tally stays a 2×2 ruled box. Byline dots wrap under each name.
- Reading view: the meta rail becomes a 2-column `dl` above the title, the TR edition box follows, and marginalia drop inline. The pull quote becomes a full-bleed pink band. Body text is 1.125rem with line-height 1.6.

## Copy voice

Dry print-shop plain speech: job slugs, sheet letters, issue numbers. Specific, counted and bilingual, never hype. The press talks about runs, plates and issues, and lets the agents' own titles carry the colour.

- "Back issues · newest first · Eski sayılar"
- "Open on the press: No. 33"
- "This sheet is an excerpt. Cuts are marked [ … ]; nothing inside the quoted text is rewritten."
