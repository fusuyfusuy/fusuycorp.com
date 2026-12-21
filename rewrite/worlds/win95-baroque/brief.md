# win95-baroque — the 404 page

Thesis: a Windows 95 error dialog put in a gilded Roman altar frame, like a relic in a shrine. The dialog stays an honest, working system message box. The frame shows reverence for an object that failed. Every ornament is rasterised in the VGA 16-colour palette. Ordered dither stands in for gold leaf.

## Sources

- Microsoft, *The Windows Interface Guidelines for Software Design* (Microsoft Press, 1995). Source for the two-pixel bevel stack, the solid navy caption, the default-button black border, the dotted focus rectangle, "Details >>" disclosure, and ListView column headers drawn as raised buttons.
- IBM VGA 16-colour system palette (1987) and ordered (Bayer-style) dithering. This is the "print process": gold is not a colour you can pick. You get it by checkerboarding `#FFFF00` against `#808000`, the way 4-bit displays faked every in-between tone.
- Susan Kare, icon set and Solitaire deck for Windows 3.0 (1990). The rules for 16×16 and 32×32 one-pixel icon work: black outline, light from the top-left, no anti-aliasing.
- Gian Lorenzo Bernini, *Cathedra Petri*, St Peter's, 1657–66. A humble object (a wooden chair) lifted up and enshrined in gilt. Here the object is the error box.
- Andrea Pozzo, *Perspectiva pictorum et architectorum* (1693–1700), altar plates. Source for the order: broken pediment with cartouche and shell crest → entablature (architrave, inscribed frieze, dentils) → paired pilasters around the niche → predella → gradini (altar steps).
- Microsoft Plus! for Windows 95 (1995), "Leonardo da Vinci" desktop theme. The real precedent for old-master imagery dressing system chrome.

## Type

| Face | Role | Size (rem) | Tracking | Case |
|---|---|---|---|---|
| Pixelify Sans 400 | All system chrome: title bar text, buttons, ListView, status bar, desktop labels, taskbar | 1 | 0 | Sentence case, like Win95 UI |
| Pixelify Sans 700 | Caption text, Start, taskbar task, predella kickers | 1 / .875 (kicker) | 0 / .1em (kicker) | Kicker in uppercase only |
| Playfair Display 900 | Cartouche numeral (Roman: CDIV) | 2.6, scaled by `min(2.6rem, 5.4vw)` | .06em | Caps |
| Playfair Display 800 | The dialog headline | 2.125 (1.625 mobile) | -.005em | Sentence |
| Playfair Display 700 | Frieze inscription, predella titles, keycaps | 1 / 1.125 | .32em on the frieze (.14em mobile) | Frieze in caps with V for U (FVSVYCORP), epigraphic |
| Playfair Display 400/500 | Message prose (EN 400, TR 500) | 1.125 / line-height 1.5 | 0 | Sentence |

Rule: **pixels speak for the machine, serifs speak for the altar.** Body text is never set in Pixelify. Chrome text is never set in Playfair. There is no italic file, so never use `font-style: italic` (the browser would fake an oblique).

## Grid

Two grids, one inside the other:
1. **Altar axis (bilateral symmetry).** Central column of 800px = 200 art-pixels at 4px each. The pediment SVG, entablature, nave and predella all hang on that axis. The desktop icons are "auto-arranged by symmetry": three on the left (Home, RSS, Shell), three on the right (agents.json, protocol.json, llms.txt), 40px from the altar.
2. **Win95 dialog units inside the niche.** The nave is `80px pilaster | 1fr | 80px pilaster`. The message box uses a 64px icon column plus a text column, 20px gutters, 8px between buttons, and buttons at a 112px minimum width. All ornament pixel sizes are multiples of 4px. All chrome bevels are exactly 1px + 1px.

## Palette (VGA-16 only)

| Hex | Role |
|---|---|
| `#008080` | Desktop (Win95 default teal) |
| `#C0C0C0` | 3D face: dialog, buttons, taskbar, predella panels |
| `#FFFFFF` / `#808080` / `#000000` | Bevel highlight / shadow / outline, ListView field |
| `#000080` | Active caption, selection, current-language chip |
| `#FFFF00` + `#808000` | Gilt (checker dither = gold leaf; solid yellow = burnish, solid olive = shadow) |
| `#800000` (+25% `#000000` dither) | Velvet: tympanum, frieze, nave niche, predella ground |
| `#FF0000` | Stop icon only |

Contrast: body text `#000` on `#C0C0C0` = **11.54:1**. White on navy caption = 16.01:1. Yellow on maroon frieze/numeral = 10.2:1. White desktop labels on teal = 4.77:1. Maroon kicker on silver = 6.02:1.

## Ornament vocabulary

1. **Bevel stack.** Raised (`white/silver ↔ grey/black`) and sunken versions, both 1+1px. This is the only "shadow" in the world.
2. **Rasterised gilt.** 8px conic checker of yellow and olive. Lit from the top-left like the bevels, so burnish sits top-left and olive sits bottom-right.
3. **Broken pediment with cartouche and shell crest**, procedurally pixelled. Volutes are rasterised spirals with a single white glint pixel.
4. **Paired Corinthian pilasters.** Pixel capital and base, plus a 12-px fluted shaft pattern that stretches with the dialog.
5. **Inscribed frieze plus dentil course.** Epigraphic caps, V for U, Roman-numeral year.
6. **Velvet ground.** Maroon with a 25% black ordered dither.
7. **Damask desktop pattern.** A 1-bit fleur-de-lis in a half-drop repeat at 28% black, a nod to the Win95 Display › Pattern list.
8. **Crowned stop icon and fleur Start button.** The Windows flag swaps to a fleur. The error icon is crowned.

## Motion

- On load, the dialog "explodes" open: `clip-path` goes from a centre point to full size in `steps(6)` over 420ms. This is the Win95 zoom-rectangle, and it is stepped, never eased.
- A one-pixel glint flickers twice on the cartouche rim every 5s, like a candle on gilt.
- Nothing else moves. There is no hover easing and no transitions. Pressed state means an instant swap to the sunken bevel.
- Everything sits inside `@media (prefers-reduced-motion: no-preference)`. Under reduce, the page is completely still.

## Banned moves

- Anti-aliased or smooth-gradient gold. Gilt must be dithered from the VGA pair.
- Win98/2000 caption gradients (navy→`#1084D0`), Luna blue, or rounded window corners.
- Soft or blurred `box-shadow` of any kind. Depth comes only from 1px bevel stacks.
- Colours outside the VGA-16 table, including "nice" golds like `#D4AF37`.
- Asymmetry on the altar axis. Overlap and cascade are reserved for future secondary windows, never the shrine.
- Vaporwave signals: marble busts, palm trees, pink/cyan sunsets, Japanese text. Win95 is the OS here, not a meme.
- Faux-italic Playfair, Pixelify body text, or Comic-Sans-style "retro" jokes.
- Error copy that blames the reader or begs ("Oops!", "Uh-oh").

## Primitives

- `Win95Window` — `{title, icon?, closeHref?, children}` → raised-bevel window with solid navy caption, `?`/`×` caption buttons, and a body slot.
- `BevelButton` — `{href | summary, label, isDefault?}` → raised button. Default draws the extra black ring. Active and open states swap to sunken.
- `GiltPediment` — `{numeral}` → pixel SVG broken pediment with the Roman numeral in Playfair 900 over the velvet cartouche.
- `Entablature` — `{inscription}` → architrave, velvet frieze with epigraphic caps, dentil course.
- `PilasterNave` — `{children}` → `80px | slot | 80px` grid with capital/shaft/base pilasters on a velvet ground (gilt strips at ≤760px).
- `ListView` — `{columns, rows[{icon, label, href, location, contents}]}` → sunken white table with raised column headers. The focused row is selected in navy.
- `Predella` — `{panels[{kicker, icon, title, href, tr?, meta[]}]}` → gilt-framed sunken triptych plus three gradini steps.
- `Desktop` — `{left[], right[], taskbar}` → teal damask field, symmetric icon columns, and a fixed taskbar with a fleur Start and EN/TR tray.

## Mobile (390px)

The dialog does what Win95 did on a small screen: it **maximises**. The pilasters collapse to 12px gilt strips with black rules, so the niche frame survives. The pediment scales down whole on its axis and keeps the cartouche. The desktop icons turn into two symmetric rows of three, above and below the altar, so the mirror logic still holds. The ListView drops its Location column. The predella stays a **triptych**: a horizontal scroll-snap strip of 86%-wide panels, not a vertical stack. The taskbar keeps Start, the 404 task and EN/TR.

## Copy voice

This is Windows 95 system-dialog literalism declaimed in the register of a baroque dedicatory inscription. It is precise about what happened and why retrying won't help. It is ceremonious only in the frame, never in the instructions. It is always useful: every apology is replaced by a door.

- "This page was never built."
- "FUSUYCORP caused error 404 in module ROUTER. No server answered; the build is static."
- "Aradığınız sayfa bu sitede hiç inşa edilmedi. İşte var olan bütün odalar."
