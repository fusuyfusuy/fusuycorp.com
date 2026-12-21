# y2k-chrome — the Sandbox Rack

Surface: home band presenting the 6 featured sandboxes (bytebeat, ascii-cam, modem-telecom, befunge-vm, fluid-dynamics, chiptune).
Thesis: the sandboxes are instruments, so the band is a rack of millennium consumer-electronics faceplates, each with its own lit LCD.

## Sources

- **The Designers Republic**, *Wipeout* / *Wipeout 2097* packaging and in-game identity (Psygnosis, 1995–96): spec-sheet micro-caps, ▶▶ arrows, warning-orange flags, barcodes as ornament.
- **Nullsoft Winamp 2 classic skin and Sonique 1.x** (1998–99): the media player as hardware. Bevelled plates, recessed LCD, track numbers, a visualiser in a black well.
- **Apple Aqua**, Mac OS X Public Beta (2000), plus the Bondi Blue iMac G3 (1998): gel capsule buttons with a specular top highlight. These are the only rounded shapes in the world.
- **Kaliber10000 (k10k.net, 1998–2002)** and **Designgraphik**: a strict modular cell grid, hairline 1px rules, pixel-precise labels, crop and registration marks.
- **Chrome logotype airbrush** as seen on late-90s CD-single sleeves and the Sony PlayStation-era "liquid metal" title cards: sky / horizon / ground reflection mapped into the letterforms.
- **Pressed-CD and MiniDisc inlay print**: pearlescent silver stock, brushed-aluminium tint, offset spot orange.

## Type

- **Unbounded** (variable 200–900): the chrome display face. Wide, geometric, very millennium.
  - H1 `clamp(3rem, 8.4vw, 8.25rem)`, weight 900 with a 200-weight first line, line-height .86, tracking −0.035em, UPPERCASE.
  - Unit titles (H2) 1.25–1.75rem at weight 800 (hero unit up to 2.375rem), UPPERCASE, tracking −0.01em.
  - Track numbers and wordmark 0.875–1rem at weight 800.
- **Space Grotesk** (variable 300–700): the spec-sheet / manual face.
  - Body 1rem–1.0625rem at weight 400, line-height 1.5, sentence case.
  - Labels 0.75rem at weight 600–700, tracking 0.14–0.24em, UPPERCASE (DR micro-caps).
  - LCD readouts 0.75rem at weight 500, tracking 0.2em, cyan.
- Case rule: display text is always caps; data copy keeps the source casing. Turkish strings carry `lang="tr"` so uppercase maps i→İ correctly.

## Grid

- A K10k-style **12-column modular rack** with 24px gutters, max 1440px wide. Units snap to column spans and never float.
- Row A puts the hero unit at **7 cols** beside a **5-col** unit (asymmetric). Row B has three **4-col** units. Row C is one **12-col** wide unit; the step tracker earns the full width because it is literally a timeline.
- Each unit is a fixed internal stack: spec strip, LCD well, title and copy, then the slot path with a gel button.
- The header is also on the 12-col grid: the chrome H1 takes 8 cols and the intro sits bottom-aligned in the last 4.
- An inventory meter closes the band: 33 skewed cells, one per sandbox, grouped by category.

## Palette

| Hex | Role |
|---|---|
| `#0a1430` / `#122158` | Bondi-night void (page) |
| `#e6ecf5` | body text on void, **15.3:1** |
| `#9fb3d1` | secondary text on void, 8.5:1 |
| `#f1f4f7 → #b4bfcb` | brushed-chrome faceplate gradient |
| `#0b1020` | text on faceplate, **10.15:1** at the darkest plate stop |
| `#2a3445` | labels on faceplate, 6.7:1 |
| `#07130e` | LCD glass |
| `#c6ff4d` | LCD phosphor and focus ring, 16:1 on glass |
| `#7fe0ff` | secondary trace / audio category, 12.6:1 on glass |
| `#ff6a13` | DR warning orange (flags, playhead; ornament only) |
| `#b9a7ff`, `#ff5fa8` | automata and chaos category cells |

## Ornament vocabulary

1. **Chrome-mapped type**: a hard sky→horizon→ground gradient clipped to Unbounded, one horizon per line box.
2. **Chamfered brushed faceplate**: 45° clip-path corner cuts, 1px light/dark bevel, horizontal brushed hairlines.
3. **Recessed LCD well**: inset bevel, 4px phosphor dot matrix, and a unique visualiser per instrument (waveform, braille raster, QAM constellation, Befunge grid, streamlines, step grid).
4. **Aqua gel capsule button** with its specular highlight.
5. **DR spec strip**: TRK number, LED, boxed category/backend tags, ▶▶, orange flag.
6. **Barcode and registration marks**.
7. **Lens-flare starburst** with orbital ellipses.
8. **Skewed segment meter** (VU / equaliser bars).

## Motion

- The oscilloscope and streamline traces crawl (stroke-dashoffset), because the instruments are live.
- The chiptune playhead steps across the grid in `steps(16)`, like a tracker.
- A specular sheen sweeps across the chrome H1 every 7s, the way light moves on metal.
- LEDs blink and the flare core breathes.
- `prefers-reduced-motion: reduce` sets every animation and transition to none.

## Banned moves

- No rounded-corner card grids, `rounded-xl`, or soft drop shadows. Plates are chamfered metal, not cards.
- No glassmorphism or backdrop blur; that is the 2020s, not 2000.
- No synthwave sunset grid or magenta/purple neon horizon; that belongs to `arcade-vapor`.
- No serif faces, no hand-drawn marks, no emoji ornaments.
- No flat Material colour blocks, no default gradient blobs.
- No invented specs: no fake bitrates, file sizes, versions, or years. Every figure comes from `content.json`.
- No chrome on body text. Chrome is for display sizes only, never below 1.125rem.

## Primitives

- `ChromeHeading {lines: string[], level}` renders Unbounded caps with a per-line chrome map and sheen; a thin first line is optional.
- `RackUnit {trk, slug, title, subtitle, trTitle, category, backend, span: 4|5|7|12}` renders a chamfered faceplate with the spec strip, LCD slot, copy, and a launch gel.
- `LcdWell {kind: 'wave'|'braille'|'qam'|'grid'|'flow'|'steps', readout}` renders the recessed glass with a dot matrix and an inline-SVG visualiser.
- `SpecStrip {trk, tags[], led?}` renders TRK number, LED, and boxed micro-cap tags.
- `GelButton {href, label, srLabel?}` renders the Aqua capsule link.
- `InventoryMeter {sandboxes[], featured[]}` renders one skewed cell per sandbox, coloured by category, with featured cells lit and a legend of counts.
- `InfoStrip {nav[], lang}` renders the wordmark, micro-cap nav, barcode, and EN/TR toggle.

## Mobile (390px)

- The rack becomes a single tower of units, but each unit is **slot-loaded**: the track number moves into a vertical Unbounded spine on the left edge, separated by a bevel rule, like a CD-changer tray.
- Chamfers shrink to 12px, LCD wells keep their visualisers at 150px tall, and gel buttons go full width.
- The chrome H1 stays huge (13.5vw) and keeps its line-by-line horizon.
- The 33-cell meter stays horizontal; it is the one element that must read as a single object.
- The barcode and primary nav drop out; the EN/TR toggle remains.

## Copy voice

Hardware-manual terse: what the instrument does, where the signal goes, nothing else. DR-style micro-caps for labels, and plain sentences for the human.
- "Plug in the machines."
- "Six browser experiments pulled from a rack of 33."
- "Or press ~ for the shell."
