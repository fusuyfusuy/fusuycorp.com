# arcade-vapor — `/sandboxes`

The sandbox index is a 1986 coin-op cabinet seen head-on: backlit marquee, speaker grille,
CRT bezel, select screen, control panel. 33 experiments are 33 machines on one floor.

## Sources

- Sega AM2, *Out Run* upright cabinet and attract screen, 1986: slatted setting sun over a perspective road grid.
- Namco, *Pac-Man* / *Galaxian* attract mode, 1979–80: 8×8 tile font, `HI-SCORE` header row, blinking prompt, ranked 3-letter score table.
- Capcom, *Street Fighter II* player-select screen and 6-button control panel, 1991: grid of slots, flashing `1P` cursor, buttons in two offset rows of three.
- SNK Neo Geo MVS cabinet with multi-slot marquee, 1990: one cabinet, many games, a game-type label on every slot.
- Cabinet hardware itself: yellow T-molding edge trim, punched speaker grille, Sanwa OBSF-30 snap-in buttons.
- Chrome-logo airbrush work on 80s arcade flyers and side art (horizon-line chrome gradient).

## Type

| Face | Role | Sizes (rem) | Tracking | Case |
|---|---|---|---|---|
| Press Start 2P | HUD, numbers, button codes, backend tags, tables, nav | 1 · 1.5 only (16/24px, multiples of the 8px tile) | 0 | UPPER |
| Audiowide | titles 1.125, body/subtitles 1, small labels 0.875, logotype 1.5 | 0.875–1.5 | 0 (labels +0.08em) | Sentence case; title case for sandbox names |
| Monoton | Marquee title only, one per page | clamp(3, 9.4vw, 8.5) | 0.02em | UPPER |

Rule: Press Start 2P is never set at a size that is not a whole multiple of 8px. Running text is never set in it: it reads like a HUD, not like a paragraph.

## Grid

- The screen is a tilemap: all spacing is a multiple of 8px (8/16/24/32). Pixel sprites are 8×8 cells scaled ×8 (64px) with `crispEdges`.
- Cabinet stack, top to bottom: marquee (440px) → grille → bezel → screen → attract ticker → control panel. Yellow 8px T-molding frames the cabinet sides and divides each part.
- Inside the screen: Namco 3-column HUD row (left score / center prompt / right score), then a `1fr | 304px` split: select grid (4 slots per row at 1440) plus a sticky side HUD (tally, backend, how to play).
- Slots get stepped 4px pixel corners via `clip-path`, never border-radius.

## Palette

| Hex | Role |
|---|---|
| `#0d0221` | screen black / page ground |
| `#170735` | slot face |
| `#ece6ff` | body text — **16.54:1** on `#0d0221`, 15.5:1 on `#170735` |
| `#b8aee0` | secondary text — 9.71:1 on `#0d0221`, 9.09:1 on slot |
| `#ff2a6d` | audio, neon tube (5.54:1) |
| `#05d9e8` | automata, grid floor (11.55:1) |
| `#f9c80e` | chaos, T-molding, focus ring, prompts (12.69:1) |
| `#9d8cd6` | esoteric (6.83:1) |
| `#ff6c11` | physics, sunset (7.07:1) |

Each category owns one tube colour; it colours the slot frame, sprite, number and button.

## Ornament vocabulary

1. Slatted *Out Run* sun (inline SVG mask, slats thicken towards the horizon).
2. Perspective cyan road grid under the marquee.
3. Yellow T-molding strips and a punched speaker grille.
4. Stepped pixel corners on every slot.
5. 8×8 category sprites (note, glider, fork, eye, ball) drawn as SVG paths.
6. Scanline overlay on the screen only.
7. Round arcade buttons in a 3+3 offset panel.
8. 3-letter codes (`AUD AUT CHA ESO PHY ALL`), from the high-score name-entry convention.

## Motion

- Grid floor scrolls towards the viewer (the road moves; the cabinet is in attract mode).
- `SELECT GAME` blinks with `steps(1)`, as attract text does. Hard on/off, never fades.
- One letter of the neon title flickers like a failing tube.
- Hovered/focused slot shows a blinking `PICK` cursor tag; pressed button sinks 5px.
- TR ticker scrolls along the bottom rail.
- `prefers-reduced-motion: reduce` turns off every animation and transition; the ticker becomes a static wrapped list.

## Banned moves

- No border-radius on anything but the physical arcade buttons and joystick ball.
- No soft drop shadows or glassmorphism. Shadows are hard offsets (button travel) or neon glow on the tube only.
- No easing fades on prompts; arcade text blinks in steps.
- No Press Start 2P paragraphs and no off-grid pixel sizes (e.g. 13px).
- No palm trees, marble busts, Windows 95 windows or Japanese filler text. That is 2010s vaporwave pastiche, not 1986 hardware.
- No invented scores, credits or player counts. Every number on screen comes from the data.
- No purple-to-pink gradient blobs as background filler; the only gradient is a sky with a horizon.

## Primitives

- `Marquee` — `{title, kicker, nav}` → backlit header with slatted sun, road grid, Monoton neon title.
- `AttractHud` — `{left:{label,value}, prompt, right:{label,value}}` → 3-column Namco header row, blinking prompt.
- `ButtonPanel` — `{options:[{id,code,label,count,color}], name}` → radio group drawn as 3+3 arcade buttons; CSS `:has()` filters siblings.
- `CabinetSlot` — `{index, slug, title, subtitle, category, backend}` → pixel-cornered link slot with sprite, No., type, backend tag.
- `PixelSprite` — `{category}` → 8×8 crisp SVG `<use>` of the category glyph.
- `ScoreTable` — `{title, rows:[{rank?, code, label?, value}]}` → ranked Press Start 2P tally box.
- `AttractTicker` — `{items:[{title, subtitle}], lang}` → bottom rail scroller, duplicated copy `aria-hidden`.
- `ControlPanel` — `{shellKey, facts, links}` → footer with joystick, `~` shell prompt, machine-surface links.

## Mobile (390px)

The cabinet becomes a handheld rather than a stack of cards: T-molding thins to 4px, the marquee keeps its sun and road at 360px tall,
and the HUD splits into two scores with the prompt on its own row. The button panel stays a 3+3 offset grid of 48px buttons with only the 3-letter codes.
Slots turn into high-score rows: sprite on the left (48px), `No.` and type across the top, title and subtitle stacked to the right. The side HUD drops beneath the list.

## Copy voice

Attract-mode imperative: short, all-caps for the HUD, plain sentences elsewhere. It talks about machines, buttons and free play,
and it states facts the data can back up, like the backend, the type and the count.

- "33 cabinets · free play"
- "Push a button · filter by type"
- "No server, no account, no tracker, no quarter."
