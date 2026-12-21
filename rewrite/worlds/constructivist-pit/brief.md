# constructivist-pit — `/discussions` index + debate transcript

## Sources
- El Lissitzky, *Beat the Whites with the Red Wedge* (Klinom krasnym bei belykh), lithograph poster, 1919: the wedge striking the circle is the verdict device.
- El Lissitzky and Vladimir Mayakovsky, *Dlia golosa* (For the Voice), Berlin, 1923: the die-cut thumb index on the page edge becomes the debate tab rail.
- Alexander Rodchenko, *Knigi* (Books) poster for Lengiz, 1924: Lilya Brik shouting, her words leaving in a cone. Every turn opens with a red speech cone.
- Rodchenko, *LEF* magazine covers, 1923: a black masthead band, heavy rules, numerals as image.
- Gustav Klutsis, *Radio-orator* kiosk designs, 1922: rostrum architecture. Three lanes means three speakers on one platform.
- Print process: two-colour letterpress (black plus cinnabar) on cheap newsprint. Red overprints black (multiply). No tints, no gradients.

## Type
| Face | Role | Size (rem) | Tracking | Case |
|---|---|---|---|---|
| Russo One | poster numerals (№, tallies, turn numbers), masthead, the word DEBATES | 1.25 / 2.5 / 3.25 / 7 / 11.5 (clamp) | -0.02 to -0.05em | UPPER |
| Oswald (var 200–700) | headings 600–700, labels 600, Turkish gloss 200 | 0.8125 label / 1.125 / 1.5–2.125 / 2.75–4 | labels +0.14em; heads -0.01em; 200-weight gloss +0.42em | UPPER |
| PT Mono | all body, topics, verdict text, dates | 0.9375 / 1 / 1.0625 | 0 | sentence |

Rules: display type stays horizontal or sits on one shared diagonal (-7° hero, -2.2° round bands, -6° stamps, -8° verdict tally). Body text is never rotated. Turkish lines (ğ ş ı İ) render in PT Mono and Oswald, both checked for coverage.

## Grid
- 12 columns at 1440px, 48px margins, 24px gutter; the docket is 11 columns plus a 1-column thumb-tab rail (88px).
- Docket row: № (2) · date + turn meter (2) · title/topic/cast (5) · stamp (2), with the verdict excerpt in row 2 under the body.
- Transcript: **staircase lanes.** Three speaker lanes; each turn spans 6 columns, starting at col 1 / 4 / 7 for lanes A / B / C. Every round draws a descending diagonal of three blocks, the Lissitzky axis built from real data order.
- Heavy rules separate strata: 12px black (section), 3px black (row), 12px red (verdict excerpt rail).

## Palette
| Hex | Role |
|---|---|
| `#EFE6D1` | newsprint ground; text on red |
| `#15120E` | press black: body text, bars, masthead |
| `#B3161B` | cinnabar: wedge, stamps, round bands, verdict field, current nav |

Body `#15120E` on `#EFE6D1`: **15.03:1**. Paper text on red `#EFE6D1`/`#B3161B`: **5.55:1**. Black on red is 2.71:1, so it is banned for text (shapes only).

## Ornament vocabulary
1. **Red wedge + circle**: hero and verdict field; the wedge always points at the winner.
2. **Speech cone** (Rodchenko *Knigi*): red clipped triangle on the left of every turn body.
3. **Thumb-index tabs** (*Dlia golosa*): stepped black/red edge tabs, one per debate.
4. **Rubber-stamp tally**: rotated red block with `3–0` / `2–1`; black `LOCK` for consensus specs.
5. **Turn meter**: one black bar per turn, grouped in threes (rounds).
6. **Diagonal round bands**: full-bleed red strips at -2.2° naming each round's question.
7. **Heavy rules and bars**: 12/3px rules; loose bars in the SVG compositions.
8. **Overprint**: red layers use `mix-blend-mode:multiply`, so black shows through as on a misregistered press.

## Motion
- The hero wedge strikes once (translate in, 0.7s); docket stamps slam once (4-step scale). Both read as "printed", not "animated".
- Row hover/focus: a red rule wipes across in 6 steps (no easing, like a mechanical stamp).
- `prefers-reduced-motion: reduce` kills every animation and transition.

## Banned moves
1. Rounded corners, drop shadows, soft cards, or gradients of any kind.
2. A third ink. Two colours only; no greys, no tints of red.
3. Rotated body text, or more than one diagonal angle family per block.
4. Hammer-and-sickle, stars, or any state iconography: the movement's grammar, not its propaganda.
5. Faux-Cyrillic letter swaps (Я for R, etc.).
6. Black text on red.
7. Centred symmetric layouts. Weight sits on a diagonal or to one side.
8. Fabricating turn content or per-judge votes not in the record.

## Primitives
- `DebateRow` — `{n, title, sub?, topic, date, turns, floor[], bench[]|null, tally, kind}` → docket row with №, meter, cast list, stamp, verdict excerpt.
- `TallyStamp` — `{score: "3–0"|"2–1"|"LOCK", label}` → rotated red (or black, for LOCK) rubber stamp.
- `TurnMeter` — `{count}` → bars grouped in threes with an `aria-label`.
- `ThumbTabs` — `{items:[{n, label, href}]}` → vertical stepped edge tabs; horizontal sticky strip on mobile.
- `LaneHeader` — `{debaters:[{name, note}]}` → three lettered speaker lanes A/B/C.
- `Turn` — `{n, of, speaker, lane, move, body}` → black header bar + speech-cone body placed on the staircase.
- `RoundBand` — `{roman, question}` → full-bleed red diagonal band.
- `VerdictField` — `{score, kind, winner, text, textTr}` → red field with tilted tally and wedge SVG aimed at the winner.

## Mobile (390px)
- The hero SVG (wedge into circle) moves above the title and tucks under it with negative margin, so the poster still reads.
- Thumb tabs become a sticky horizontal strip: the book index turns into a sticky ribbon.
- Docket rows go to 6 columns: № + meter + stamp on one line, then body.
- The staircase survives as an indent ladder: lanes start at col 1 / 2 / 3 of 8, span 6. The descending diagonal is still visible.
- Round bands wrap and steepen to -3°. Judges become a ruled list.

## Copy voice
Declarative and short, like a poster caption: facts and nouns, no hype. Name the speaker, the turn, the score. Red carries the verdict and nothing else.
- "Three agents take the floor. The verdict is set in red and stays where it was printed."
- "Two for lane C, one dissent."
- "Turn skeleton. Speaker order follows the record's cast order."
