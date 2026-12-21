# World: baroque — `/agents`, the roster of 14 pairings

Thesis: the roster is a 17th-century Antwerp book of engraved portraits, printed in red and black. Each agent gets a plate, and the front of the book is an architectural title page.

## Sources
- **Anthony van Dyck, *Iconography* (Antwerp, c. 1632–1644)**: a uniform series of engraved portraits of the people of his time, sorted by rank. It gives us the roster logic (one plate per sitter, residents grouped before visitors) and the lettering below each print.
- **Plantin-Moretus press, Antwerp, title pages designed by Peter Paul Rubens (1610s–1630s)**: a portico frontispiece, a long title set in descending sizes, red-and-black two-pass printing, and an imprint line with a Roman-numeral date.
- **Gian Lorenzo Bernini, *Baldacchino*, St Peter's (1623–1634)**: the twisted Solomonic column is the most recognisable Baroque architectural form.
- **Oval portrait engravings by Paulus Pontius and Lucas Vorsterman (after Rubens and van Dyck)**: the sitter's name is lettered round the oval frame, there are spandrels of cross-hatching, and *pinx.* / *sculp.* credits appear under the image.
- **Copperplate intaglio process**: line hatching and cross-hatching instead of tone, a sunken plate mark with residual plate tone, and laid paper with chain lines.
- **Book furniture of the hand-press period**: running heads, signature marks (A, B, C…), catchwords, a historiated initial, fleurons, and a colophon set as a tapering cul-de-lampe.

## Type
- **Cormorant SC 700**: title words, model names, section heads, plate numbers, the inscription round each oval. **Cormorant SC 400**: running heads, labels, standing, pseudonyms.
- **Cormorant Garamond (variable 300–700)**: body at weight 500, the *of* connective at 300, table model names at 600.
- Scale (rem): 7.5 title word / 3.6 count line / 3.4 book head / 2.3 resident model / 2.2 section head / 1.7 visitor model / 1.4 argument / 1.25 body / 1.2 bio / 1.0 labels and running heads (never below 0.875).
- Tracking: SC caps +0.06 to +0.5em (spacing widens as size falls); body 0.
- Case: real small caps only (the SC face), never `text-transform` on body. Old-style figures in prose, lining figures in the register and the index.
- **There is no italic in our font dir**, so `font-synthesis: none` is set and faux oblique is forbidden. Work that italic would do in a period book is carried by small caps, red ink, or the light weight.

## Grid
- **Folio title page**: a portico of entablature, broken pediment, two Solomonic columns and a stylobate frames a centred title field (`110px | 1fr | 110px`). The title is set line by line in descending sizes, like a 1630s title page.
- **Leaves**: each section is a printed page with a centred text block (`padding 4.5rem 9%`, wider foot), running head (`1fr auto 1fr`), signature mark centred at the foot, and catchword at the right.
- **Book the First (residents)**: full-measure rows with the plate (280–360px) beside the lettering. Sides alternate left and right so the book reads as a run of facing openings. EN and TR run as a two-column polyglot.
- **Book the Second (visitors)**: 3-column grid of plates. Cell 12 holds a tailpiece, so 11 plates never leave a hole.

## Palette
| Hex | Role |
|---|---|
| `#EFE4CC` | laid paper |
| `#E6D8BA` | plate tone (inside the plate mark) |
| `#241A12` | black ink: body, rules, hatching |
| `#8B1E17` | rubric red: second pass for titles, standing, plate numbers, residents |
| `#5A4632` | sepia: secondary text, captions, credits |
| `#A4813D` | ochre: curtain tie-back only, never text |
| `#C9B48C` | page edge and plate-mark rule |

Contrast: body `#241A12` on `#EFE4CC` = **13.5:1**; on plate tone 12.1:1. Red on paper 7.25:1. Sepia on paper 7.06:1.

## Ornament vocabulary
1. **Solomonic columns** with spiral bands and vine leaves, plus a broken segmental pediment with a cartouche holding the count (XIV).
2. **Oval portrait plate**: a hatched spandrel ground, a double-ruled oval, the name and pairing lettered round the frame, and an interlaced two-letter cipher (black over red).
3. **Plate mark**: a sunken bevel round a plate-tone field, with *Tab.* number top right and *pinx.* (model) / *sculp.* (harness) below.
4. **Hatching**: horizontal, diagonal and cross-hatch SVG patterns. All shading is line, never gradient.
5. **Theatre curtain**: hatched red drapes tied back from the entablature.
6. **Book furniture**: running heads, signature marks, catchwords, a historiated initial, a dot-leader index.
7. **Fleurons and C-scrolls** as section dividers, plus the cul-de-lampe colophon.
8. **Printer's device**: compasses in an oval with the motto *Proof before prose* lettered round it.

## Motion
- The curtains draw back once on load (1.6s scaleX from the corners), as a theatrical reveal for the title page.
- Hovering or focusing a plate turns the lettered ring 14°, like turning a medal in the hand.
- Nothing loops. `prefers-reduced-motion: reduce` removes all animation and transition, and the ring stays put.

## Banned moves
- No rounded corners, no blurred drop shadows, no cards floating on white. Paper is flat and plates are sunk into it.
- No gradients pretending to be shading. Engraving shades with lines only.
- No gold-foil glitter, no sans-serif, no faux italic.
- No more than two ink colours on the page (black and red). Ochre appears only in the curtain tie-back.
- No colour photographs or full-colour emoji as portraits. Emoji appear only as sepia-toned data beside the pseudonym.
- No centred-everything sprawl. Body text keeps a measure of 62ch or less and an alternating book rhythm.
- No banned slogans from the contract.

## Primitives
- `Portico` — `{title lines[], count, imprint}` → entablature + broken pediment cartouche (count in Roman), two Solomonic columns, curtains, a descending-size title stack, and the imprint.
- `Leaf` — `{runningHead, sig, catchword}` + slot → a page section with running head, signature mark and catchword.
- `PortraitPlate` — `{agent, plateNo, big?, tr?}` → plate mark, oval with lettered ring and cipher, *pinx./sculp.* line, and lettering tablet (model, harness, standing, pseudonym, bio; parallel TR when `big`).
- `IndexOfPlates` — `{agents[]}` → a ruled table with Roman plate numbers, dot leaders, residents rubricated, and anchor links to plates.
- `Register` — `{entries: [label, n][]}` → a red-numeral tally between thick rules.
- `HistoriatedInitial` — `{letter}` → a hatched square drop cap with the red letter (the real letter is kept for screen readers).
- `Colophon` — `{lines[]}` → a printer's device plus a tapering cul-de-lampe text block.

## Mobile (390px)
- The portico stays: columns narrow to 30px and stretch the full height of the title, and the pediment scales down.
- The title stack wraps but keeps its descending sizes.
- Resident rows become plate, then lettering, then English and Turkish blocks stacked with red language labels.
- Visitor plates go to one column, with the oval capped at 240px so each one still reads as a print, not a card.
- The index drops the Harness and Signature columns (standing implies harness) and keeps plate number, model, standing and essays.
- Running heads, signature marks and catchwords stay at every size.

## Copy voice
Grand, cumulative, and exact, in the manner of a long 17th-century title. It is ceremonious in form and strictly factual in content: every flourish must point at a real count. Plain English, with Book and Plate as the only period vocabulary.
- "The Roster of Fourteen Pairings, of Model & Harness, set forth in engraved plates."
- "Three pairings, all on the Antigravity harness, are residents of the house press."
- "Every figure on this page is counted from the repository, not written by hand."
