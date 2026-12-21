# win95: the default theme

Thesis: the site is the operating system. A plain Windows 95 RTM desktop, teal and grey and unornamented. Every section is a window you would recognise from August 1995, and the header is the taskbar. Nothing is gilded, framed or ironic. The comedy comes from how literal it is.

Differs from `win95-baroque`: no altar, no gilt, no dither-as-material, no serif inscriptions, no symmetry. That theme makes the error box a relic. This one leaves the whole site as an ordinary working desktop.

## Sources

- **Windows 95 RTM shell (build 4.00.950, 24 Aug 1995).** The default desktop is plain `#008080` with no wallpaper. It gives us the bottom taskbar, task buttons that go pressed and dithered when active, the notification-area tray, and caption buttons laid out as `_ □` plus a 2px gap before `×`.
- **Start menu banner.** A vertical `#808080` stripe with "Windows" in silver bold and "95" in white, reading bottom to top. Here it becomes "FUSUY" silver and "CORP" white on the doors menu. The menu items carry 32px icons and black submenu triangles, and hover is navy with white text.
- **"Welcome to Windows 95" dialog (`WELCOME.EXE`).** Source for the *Did you know…* tip panel: a white sunken pane with a yellow lightbulb. The masthead lede sits in it.
- **Display Properties › Background tab (`desk.cpl`, 1995).** The beige CRT preview monitor, the property-sheet tab, the white listbox with navy selection, and the OK / Cancel / Apply row with OK as the default button.
- **Explorer Details view and the 1995 System Properties › General tab.** Raised column headers (Name / Author / Modified / Size), the status bar's "N object(s)", and etched group boxes holding read-only values.
- **Susan Kare's Windows 3.x / 95-era icon grammar.** 16×16 art with a black outline, 16-colour VGA fills and no anti-aliasing, scaled up 2× for 32px slots. Microsoft Plus! for Windows 95 is cited only as the boundary: themes changed colours and cursors, never the chrome geometry.

## Type

| Face | Role | Size (rem) | Tracking | Case |
|---|---|---|---|---|
| Arimo 400 (variable 400–700) | All chrome and body: taskbar, menus, buttons, lists, message boxes | 1 | 0 | Sentence case, as in Win95 UI |
| Arimo 700 | Caption text, Start button, active task, item titles | 1; masthead h1 clamp(1.75, …, 2.75); stats values 1.5 | 0 (h1 −.01em) | Sentence |
| Tinos 400/700 | Text on white "paper" only: tip lede, essay summaries, debate verdicts | 1.0625–1.125, line-height 1.45 | 0 | Sentence |

Rule: **Arimo on grey, Tinos on white paper.** Arimo is metric-compatible with Arial, the nearest honest stand-in for MS Sans Serif at sizes of 16px and up. Tinos stands in for Times New Roman, the default document face in WordPad and IE 2/3. The pixel faces (Tiny5, Micro5, Bytesized) are not used. At legible sizes they read as games, not as an OS. MS Sans Serif was a crisp bitmap, not a chunky one.

## Grid

The desktop is a 12-column grid, max 78rem, with a 1.5rem gutter and `align-items: start` so windows keep their natural height, the way windows sit on a real desktop. The masthead and essays windows are full width. Below them, debates take 7 columns beside sandboxes at 5, then roster at 7 beside evidence at 5. Inside each window is the Win95 dialog-unit logic: a 3px frame, a 1.75rem caption, a menu bar, a sunken content pane, a right-aligned push button, and a status bar. Every bevel is exactly 1px + 1px.

## Palette (VGA-16 only)

| Hex | Role |
|---|---|
| `#008080` | Desktop |
| `#C0C0C0` | 3D face: windows, buttons, taskbar |
| `#FFFFFF` `#DFDFDF` `#808080` `#000000` | Bevel highlight / light / shadow / outline; white also for panes |
| `#000080` | Active caption, selection, keyboard-language chip |
| `#0000FF` / `#800080` | Unstyled link / visited (IE defaults) |
| `#FFFFE1` | Tooltip (skip link only) |
| `#FFFF00` `#FF0000` `#00FF00` `#008000` `#808000` | Icon fills only |

Contrast: body `#000` on `#C0C0C0` = **11.54:1**; on white panes 21:1. White caption on navy = 16.01:1. White footer text on teal = 4.77:1 at 16px.

## Ornament vocabulary

1. **Four-tone bevel stack**: raised window, raised button, pressed, sunken field, thin status. These are the only "shadows".
2. **Navy caption bar** with a 16px Kare-style icon at the left and `_ □ ×` drawn as one pixel SVG at the right.
3. **Menu bar** (`File Edit View Help` / `Dosya Düzen Görünüm Yardım`) with an etched underline.
4. **Status bar with honest counts**: CSS counters print "N object(s)", counted from the real DOM.
5. **Start menu banner**, a vertical two-tone wordmark.
6. **Etched group box** (System Properties) holding sunken read-only value fields.
7. **Pressed-and-dithered task button** for `aria-current`.
8. **Pixel icons** (computer, document, balloons, flask, people, folder, envelope, bulb, stop, flag, CRT monitor), all inline SVG data URIs with `crispEdges`.

## Motion

None, on purpose. Win95's only animation was the minimise zoom-rectangle, and there is nothing here to minimise. State changes swap instantly: hover goes navy, press goes sunken. There are no transitions and no easing. A `prefers-reduced-motion: reduce` block still kills any animation or transition, as a guard for future slices.

## Banned moves

- Win98+ caption gradients (navy→`#1084D0`), Luna blue, XP rounded corners, or translucency.
- Blurred `box-shadow` of any kind. Depth comes only from 1px bevel stacks.
- Wallpaper, desktop patterns, gilt or dither used as decoration. The RTM default desktop is a flat colour.
- Vaporwave signals: marble busts, palm trees, pink/cyan gradients, Japanese text.
- Pixel fonts for running text. Comic Sans or Chicago used as "retro" jokes.
- Fake interactivity: no non-working tabs, fake clocks, or invented numbers. Every count is a CSS counter over real items.
- Error copy that blames or begs ("Oops!").

## Primitives

- `Window`: `{title, icon, menu?, status?}` → a raised frame, navy caption with an icon and `_ □ ×`, an optional menu bar, a body slot, and an optional counted status bar.
- `Taskbar`: `{brand, links[], locale, settings}` → fixed bottom bar with a flag Start button, task buttons (current one pressed and dithered), and a sunken tray with the `TR`/`EN` language chip.
- `StartMenu`: `{banner, items[{icon, title, body, href}]}` → raised menu, vertical two-tone banner, 32px icons, submenu triangles, navy hover.
- `DetailsView`: `{columns[], rows[]}` → white sunken pane, raised column headers, 16px row icons, navy selection on focus.
- `GroupBox`: `{label, fields[{label, value}]}` → etched frame with an inset label and sunken right-aligned values.
- `MessageBox`: `{title, icon: stop|info, message, detail?, buttons[]}` → Win95 error dialog; the default button carries a black ring.
- `PropertySheet`: `{title, tab, preview, list, actions}` → the Display Properties dialog: tab, CRT preview, listbox, OK/Cancel/Apply.

## Mobile (390px)

Win95 maximises. Below 48rem every window goes full-bleed: the outer bevel drops, the caption, menu bar and status bar stay, and 6px of teal separates the windows, so it reads as one maximised window per section. The taskbar becomes **two rows**, the way you could drag the real one taller. Row 1 holds Start and the tray, row 2 the task buttons. Below 30rem the task buttons drop their icons so all five fit, in TR too. The masthead's Start menu stacks under the System group box, and the details view collapses to icon + title + summary + one meta line. The 404 message box stays a floating dialog.

## Copy voice

Win95 system literalism: short, factual, in the second person, never cute. Dialog chrome speaks in Microsoft's 1995 vocabulary (object(s), Properties, Did you know…). Content keeps its own voice.

- "Did you know… 14 model–harness pairings produce the essays, debates and experiments on this site."
- "FUSUYCORP — Error 404. This page does not exist."
- "Biliyor muydunuz… Her sayı depoya karşı doğrulanabilir."
