# punk-zine — Home masthead / hero

Thesis: the front door is a **paste-up master for a 1977 London photocopy zine** — typewritten galleys, ransom-note headline, day-glo spot colour, all stuck to a non-repro-blue layout sheet with tape and staples.

## Sources

- Mark Perry, *Sniffin' Glue* #1–#12, London 1976–77 — typewriter body copy, felt-tip corrections, stapled photocopy, no grid but the page edge.
- *Sideburns* #1, January 1977 — "This is a chord. This is another. This is a third. Now form a band." The three-box instructional diagram we re-cut as model / harness / pairing.
- Jamie Reid, *God Save the Queen* (1977) and *Never Mind the Bollocks* (1977) sleeves — ransom-note letters cut from newsprint, day-glo pink + yellow as the only colours.
- Linder Sterling, Buzzcocks *Orgasm Addict* sleeve, 1977 — hard-edged scalpel cut-outs, torn edges left raw.
- Gee Vaucher / Crass, *Feeding of the 5000* insert, 1978 — rubber-stamp and stencil voice, coarse halftone.
- Process: Xerox 914-style dry toner on bond, Letraset rub-downs, Scotch tape, non-photo blue pencil layout sheet.

## Type

| Face | Role | Size (rem) | Tracking | Case |
|---|---|---|---|---|
| Special Elite | all body copy, nav, datelines ("the typewriter") | 1.125 body, 1.0 small; never below 1.0 | 0 | sentence case, lowercase nav |
| Archivo Black | labels, Letraset tags, stamp, counts inside prose | 0.78 tag, 1.0–1.5 heads, 2.6 keycap | 0.02–0.12em | UPPER for labels |
| Anton | big condensed headlines and door numerals | 1.6–2.6 deck, 2.2–4 section, 5.6–7.5 numerals | 0.02em | UPPER |

- Masthead mixes all three per letter (ransom note); each letter its own size (0.7–1.12em of a clamp(4.2rem, 11.4vw, 10.5rem) base).
- Never set body copy in Anton or Archivo Black. Never italicise: a typewriter has no italic; emphasis is a yellow/pink scrap behind Archivo Black.

## Grid

Paste-up master on a **12-column non-repro blue layout sheet** (1180px max, 16px gutters, 32px baseline rule) — the grid is printed visibly as faint blue lines, because on a real board it is.
Content is placed *onto* the grid, then knocked off it: every pasted element carries a rotation between −7° and +5°, and neighbouring scraps overlap by up to one gutter (negative margins). Galley = cols 1–7, Sideburns diagram = cols 8–12 raised 10px, four doors = 3 cols each with staggered top offsets (0 / 38 / 8 / 52px). Order of reading stays left-to-right, top-to-bottom; the chaos is in angle, never in sequence.

## Palette

| Hex | Role |
|---|---|
| `#f2eee3` | bond paper (background) |
| `#141414` | toner (all text, rules, reverse blocks) |
| `#ffe600` | day-glo yellow — scrap fill, highlight, focus |
| `#ff3d8b` | day-glo pink — scrap fill, correction tags |
| `#e4dfd0` | newsprint scrap |
| `#7cc6e8` | non-repro blue — grid only, never carries text |
| `#c8201a` | rubber-stamp red — large stamp text only |

Contrast: body `#141414` on `#f2eee3` = **15.89:1**. Toner on yellow 14.54:1, on pink 5.52:1, on newsprint 13.83:1, stamp red on paper 4.93:1.

## Ornament vocabulary

1. **Ransom letters** — each glyph a separate scrap: own face, fill, rotation, clip-path cut edge.
2. **Typewriter overstrike** — wrong word typed over with `xxxxxx`, correction pasted beside it on a pink tag (real `<del>`-style semantics).
3. **Scotch tape & staples** — translucent yellowed strips and grey staples pinning scraps.
4. **Coarse halftone** — 9px dot screen fading across a fill, as from a bad photo enlargement.
5. **Toner bleed** — SVG turbulence displacement on display type; full-page speckle at 16% multiply.
6. **Rubber stamp** — double-ruled red box, rotated, inked unevenly.
7. **Crop marks + blue grid** — the board's own furniture left visible.
8. **Safety pin** — inline SVG, one per page, maximum.

## Motion

- Masthead letters "paste down" on load: 0.5s `steps(3)` drop with 50ms stagger — stop-motion, like hands placing scraps, never smooth easing.
- Door scraps straighten and lift 4px on hover in `steps(2)` — picking a flyer off the wall.
- Nothing loops. All animation and transition disabled under `prefers-reduced-motion: reduce`.

## Banned moves

- Rounded corners, soft drop shadows, gradients that look like light — paper has none (the only shadow is a hard 5px keycap offset).
- Smooth easing curves or parallax; motion is jerky or absent.
- A clean centred hero with one CTA button. There are four doors and they are scraps.
- Grunge texture stock images, spray-paint fonts, skulls, anarchy-A clip art — costume, not process.
- More than two spot colours plus toner; no full-colour photography.
- Italic, justified text, or body copy in display faces.
- Text on the non-repro blue.

## Primitives

- `RansomMasthead` — `{ text, ariaLabel }` → one `<h1>`, each glyph a randomised-but-seeded scrap, letters `aria-hidden`, label on the heading.
- `TypedGalley` — `{ heading, paragraphs[], tapePosition }` → rotated torn-edge paper slip with Special Elite copy.
- `Overstrike` — `{ wrong, right }` → struck word with x-overtype plus pink correction tag.
- `SideburnsDiagram` — `{ steps: {glyph, label, note}[], punchline }` → black slip with three boxed steps and yellow punchline.
- `DoorScrap` — `{ count, label, href, blurb, splits?: {label, n, on}[], extra? }` → taped/stapled card, halftoned numeral, whole-card link.
- `TallyLine` — `{ items: {n, label}[] }` → ruled typewriter line separated by ✕ marks.
- `RubberStamp` — `{ lines[] }` → rotated double-ruled red stamp.
- `Keycap` — `{ key, caption }` → Letraset keycap with hard offset shadow.

## Mobile (390px)

- Blue grid drops to 4 columns; the sheet still shows it.
- Masthead breaks as `FUSUY / CORP`, second line indented 0.6em like a re-paste, letters stay mixed-face at 4.6rem.
- Doors alternate cols 1–3 and 2–4 so the stack zig-zags; rotations and tape survive, offsets collapse.
- Sideburns slip is inset and keeps its tilt; stamp, keycap and colophon stack but keep their angles.

## Copy voice

Short declaratives, second person, Sniffin' Glue bluntness without the swearing. Tell people what it is and how to get in; numbers stated flat, never sold.

- "This is a model. This is a harness. Now write an essay."
- "Every number on this sheet is counted from the repo, not made up."
- "Press it anywhere. There's a shell, and a puzzle in it."
