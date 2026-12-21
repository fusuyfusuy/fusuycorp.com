# receipt-vault: the evidence receipt

Surface: home band / site footer. It shows the machine surface (agents.json, protocol.json, llms.txt, RSS, robots.txt) and the published counts.
Era and movement: 1990s point-of-sale and back-office paperwork, the anonymous commercial print you get at a till, a deli counter or a carbon duplicate book. A receipt is a document you keep so you can check it later, which is what this band is for.

## Sources

- **Epson TM-T88 thermal receipt printer (1992–) and the ESC/POS command set.** Gives the 42-column line on 80 mm paper and 32 on 58 mm, plus `ESC !` double-width and double-height modes, `GS B` reverse print, and dot-bleed black on a cream thermal coating.
- **NCR Corporation carbonless copy paper ("No Carbon Required", 1953) and the duplicate books printed on it.** A pre-printed form in red ink, a yellow second sheet, and a blue transfer that sits slightly off the ruled boxes.
- **Code 39 barcode (David Allais / Intermec, 1974).** It is encoded for real here (`*FUSUYCORP*`), not drawn as random stripes.
- **DYMO embossing label tape (DYMO, 1958–).** Raised white capitals on coloured tape, used as the office's own way to label things.
- **Deli and coat-check claim tickets impaled on a desk receipt spike.** Perforated stub, punched hole, one fact per ticket.
- **Howard Kettler, Courier (IBM, 1955), as redrawn by Alan Dague-Greene for Courier Prime (2013).** Fixed pitch makes the character grid the layout grid.

## Type

- **Courier Prime 400 / 700 only.** There is no italic file, and `font-synthesis: none` stops the browser faking one. Emphasis uses bold, reverse print or double width, the way the printer does it.
- Scale (rem): body/receipt 1 · stub/form labels 0.8125 · ticket path 1.0625 · carbon entries 1.0625 · DYMO 1.25. Double-width, double-height and doubled lines are `transform: scale()` over 1rem, as in ESC/POS, which multiplies the character cell. No new sizes.
- Tracking: receipt 0 (the pitch is the grid). DYMO +0.18em. Stub and form labels +0.14–0.2em.
- Case: everything on the receipt is UPPERCASE (`text-transform`, so source text stays as written). URLs and shell commands stay lowercase. On the carbon, form labels are uppercase and handwritten entries are sentence case.

## Grid

- **The receipt is a character grid: `width = var(--cols) * 1ch`.** `--cols` is 42 on desktop (80 mm roll) and 32 at ≤720px (58 mm roll). Rules are literal `=`, `-` and `*` strings clipped to the column. Leaders are literal dots. Indents are 2ch.
- **The counter is a 3-zone grid at 1440px: spike | roll | duplicate** (`1fr auto 1fr`). The roll's width is set by its column count, never by the viewport.
- The vertical rhythm is the printer's line feed (1.45em). Blank lines are empty line-height rows, not margins.

## Palette

| Hex | Role |
|---|---|
| `#1d1f21` / `#232528` | rubber counter mat + ribs |
| `#b8b2a5` | text on the mat (7.83:1) |
| `#f3efe4` | thermal paper, claim tickets |
| `#1c1a17` | thermal black, body text: **15.11:1 on paper** |
| `#4f4a42` | faded thermal (leaders, secondary lines): 7.65:1 |
| `#a3241c` | rubber-stamp red / NCR pre-printed form ink: 6.47:1 on paper, 5.42:1 on yellow |
| `#f0dc8c` | NCR second sheet (yellow) |
| `#262a6e` | carbon transfer blue: 9.35:1 on yellow |
| `#d9667a` | end-of-roll warning stripe (decorative only) |

## Ornament vocabulary

1. **Character rules** `====` `----` `* * *`: section breaks made of type, never `<hr>` borders.
2. **Dot leaders** joining item to quantity, right-aligned like a till.
3. **Serrated tear edge** at the top and bottom of the roll (CSS conic mask).
4. **ESC/POS modes**: double-width wordmark, double-height total line, reverse-print header.
5. **Rubber stamp** "REPRODUCIBLE / FROM THE REPO": red, double ruled, rotated −11°, ink-starved through an inline SVG turbulence filter, multiply blend.
6. **Code 39 barcode** with its human-readable line underneath.
7. **Claim tickets on a spike**: perforated stub, punched hole (radial mask), steel spike through every stub.
8. **NCR duplicate**: red pre-printed boxes with blue carbon entries offset 2px/1px and a soft pressure blur. **DYMO tape** for the band heading.

## Motion

- The roll **feeds out** once on load: `clip-path` reveals it top to bottom in `steps(48)`, so it moves in line-feed jumps like a stepper motor, not a smooth ease.
- The **stamp thumps** down after the feed finishes (scale 1.6→1, overshoot ease, 250ms).
- Nothing loops. Nothing reacts to scroll. Under `prefers-reduced-motion: reduce` every animation and transition is removed and the final state shows immediately.

## Banned moves

- Rounded corners, drop-shadowed cards, glassmorphism, gradient blobs. Paper has square, torn or perforated edges.
- Any second typeface, or faked italics. Courier Prime only.
- Smooth eased slide-ins or parallax. Paper moves in line-feed steps or not at all.
- Decorative barcodes or QR codes that don't decode, and invented transaction numbers, times or terminal IDs. Every printed figure must come from the repo.
- Icons and emoji as ornament. Agent emoji may appear only as data, in an author line.
- Centring everything. Only the store header, totals and footer are centred. Line items are left key / right value.
- Chart widgets, progress rings, "stat cards". A count is a line on a receipt.

## Primitives

- `Receipt` — `{cols: 42|32, children}` → a cream thermal roll whose width is `cols × 1ch`, serrated top and bottom, with an optional end-of-roll stripe and feed animation.
- `ReceiptLine` — `{label, value, sub?: boolean, dim?: boolean}` → one flex row: key, a clipped dot leader, a right-aligned value (2ch indent when `sub`).
- `ReceiptRule` — `{char: '=' | '-' | '*'}` → a full-width row of that character clipped to the column, `aria-hidden`.
- `PrintMode` — `{mode: 'dw' | 'dh' | 'dwh' | 'inv', children}` → inline text in the matching ESC/POS mode.
- `ClaimTicket` — `{path, href, carries, format}` → a perforated, punched stub ticket. The whole ticket is the link. The format code is printed in red.
- `CarbonDuplicate` — `{lang, title, rows: [label, value][], note}` → a yellow NCR sheet with red pre-printed form labels and offset blue carbon entries.
- `RubberStamp` — `{line1, line2?, angle}` → a red, double-ruled, ink-starved stamp overlay, multiply blend.
- `Barcode39` — `{value}` → an inline SVG with real Code 39 bars plus its `*VALUE*` caption.

## Mobile (390px)

- The printer **changes rolls**: `--cols` drops from 42 to 32 (58 mm paper), so the receipt keeps its character grid rather than letting text reflow. Every line was written to fit 32 columns.
- The yellow duplicate **tucks under** the roll's bottom edge (negative margin, lower z-index) like a carbon still stuck to the till slip.
- The spike becomes a **horizontally scrolling strip of tear-off tickets** (scroll-snap, 80% wide so the next ticket shows). It stays a set of stubs, not a stacked list.

## Copy voice

The site speaks like a till and a back-office clerk: uppercase nouns, quantities, verbs only where the paper gives an instruction. No adjectives that can't be checked. When the paper addresses you, it tells you to keep the receipt and check it.

- `EXTERNAL REQUESTS: NONE`
- `RETAIN THIS RECEIPT. EVERY FIGURE ABOVE REPRODUCES FROM THE REPO.`
- `KANIT FİŞİ · MÜŞTERİ NÜSHASI`
