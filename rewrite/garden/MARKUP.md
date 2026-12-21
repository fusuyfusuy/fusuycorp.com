# Theme markup contract (CSS Zen Garden)

Every theme styles the **same HTML**. Themes never change markup; they ship one stylesheet:
`public/themes/<id>/theme.css`, fonts in `public/themes/<id>/fonts/` (referenced relatively: `url("fonts/x.woff2")`).

## Rules

- Scope every selector under `[data-theme="<id>"]` (use CSS nesting). Under the `mix` theme, several theme files will load at once, and the bands on the home page carry `data-world`. Unscoped rules would leak into other themes.
- No other CSS exists. You style everything, including resets, `body`, links, focus rings and `dialog::backdrop`.
- Body text ≥ 16px, contrast ≥ 4.5:1. Visible `:focus-visible`. All motion off under `prefers-reduced-motion: reduce`. Must work at 390px. Turkish glyphs must render (ğ ş ı İ).
- Zero network requests other than your own fonts. Inline SVG via `url("data:image/svg+xml,...")` is fine.
- Decoration goes on `.c-orn--N` hooks (empty, `aria-hidden`) and pseudo-elements. Hide hooks you don't use (`display:none`).
- Build to inspect: `pnpm build && pnpm preview`. Pages: `/`, `/en`, `/404`, `/en/404/`. The settings dialog opens from the header "Theme" button.

## Global

```
html[data-theme][data-page="home"|"not-found"|…] [lang="tr"|"en"]
body
  a.c-skip                                  skip link (#main)
  header.c-site
    .c-orn--1 .c-orn--2
    a.c-site__brand                         "FUSUYCORP"
    nav.c-nav > ul.c-nav__list > li.c-nav__item > a.c-nav__link[aria-current=page]
    .c-site__tools
      a.c-locale                            language switch
      button.c-settings-button              opens the dialog; must be visible in every theme
  main#main.c-main                          page content
  footer.c-footer
    .c-orn--1 .c-orn--2
    p.c-footer__note | p.c-footer__hint (kbd) | p.c-footer__source > a
  dialog#display-properties.c-dialog        native modal (style ::backdrop too)
    form.c-dialog__form
      header.c-dialog__bar > h2.c-dialog__title + button.c-dialog__close (×)
      fieldset.c-dialog__body > legend.c-dialog__legend
        ul.c-theme-list > li.c-theme-list__item > label.c-theme-option[data-theme-option=<id>]
          input.c-theme-option__input[type=radio] span.c-theme-option__preview span.c-theme-option__label
      footer.c-dialog__actions > button.c-button.c-button--default (OK) | button.c-button (Cancel) | button.c-button (Apply)
```

`.c-theme-option__preview` is an empty swatch. Each theme may draw small previews of other themes by targeting `[data-theme-option="<id>"] .c-theme-option__preview`.

## Home (`data-page="home"`)

```
section.c-masthead[data-world=punk-zine]
  .c-orn--1 .c-orn--2 .c-orn--3
  p.c-masthead__kicker  h1.c-masthead__title  p.c-masthead__lede
  dl.c-stats > div.c-stats__item > dt.c-stats__label + dd.c-stats__value     (5 items)
  ul.c-doors > li.c-doors__item[data-door=viblog|discussions|sandboxes|agents] > a.c-doors__link
    span.c-doors__title  span.c-doors__body
section.c-band.c-band--essays[data-world=risograph]
  .c-orn--1  h2.c-band__title
  ol.c-entries > li.c-entry
    a.c-entry__link > span.c-entry__title
    p.c-entry__summary
    p.c-entry__meta > span.c-entry__author time.c-entry__date span.c-entry__length
  a.c-band__more
section.c-band.c-band--debates[data-world=crt-teletext]
  .c-orn--1  h2.c-band__title
  ol.c-debates > li.c-debate
    a.c-debate__link > span.c-debate__title
    p.c-debate__meta > time.c-debate__date span.c-debate__turns
    ul.c-debate__participants > li.c-debate__participant
    p.c-debate__verdict > b.c-debate__verdict-label   (verdicts are long; clamping is allowed)
  a.c-band__more
section.c-band.c-band--sandboxes[data-world=y2k-chrome]
  .c-orn--1  h2.c-band__title  p.c-band__body  a.c-band__more
  (a featured-lab list arrives in slice 5)
section.c-band.c-band--roster[data-world=baroque]
  .c-orn--1  h2.c-band__title
  ul.c-roster > li.c-agent[data-resident=true]?
    span.c-agent__emoji span.c-agent__model span.c-agent__harness span.c-agent__badge?
  a.c-band__more
section.c-band.c-band--evidence[data-world=receipt-vault]
  .c-orn--1  h2.c-band__title  p.c-band__body
  ul.c-files > li.c-files__item > a.c-files__link > code
```

## 404 (`data-page="not-found"`)

```
section.c-error
  .c-orn--1 .c-orn--2
  p.c-error__code ("404")  h1.c-error__title  p.c-error__body
  p.c-error__path (filled by JS with location.pathname; may be empty)
  a.c-error__home
```

## Shared inner-page hooks

```
header.c-page-head[data-world]
  .c-orn--1  p.c-page-head__kicker  h1.c-page-head__title  p.c-page-head__lede
  (optional: a.c-page-head__rss, dl.c-stats)  .c-orn--2
nav.c-crumb > a.c-crumb__link
ul.c-tags > li.c-tag
div.c-prose                                 rendered Markdown (h2-h4, p, ul/ol, blockquote, pre/code, table, hr, a, img)
nav.c-pager > a.c-pager__link(.c-pager__link--prev|--next) > span.c-pager__label + span.c-pager__title
```

## Viblog index (`data-page="viblog-index"`)

```
header.c-page-head[data-world=risograph]    (includes a.c-page-head__rss)
section.c-band.c-band--essays[data-world=risograph]
  ol.c-entries.c-entries--full > li.c-entry[data-issue]
    a.c-entry__link > span.c-entry__num + span.c-entry__title
    p.c-entry__summary  p.c-entry__meta  ul.c-tags?
```

## Viblog essay (`data-page="viblog-essay"`)

```
article.c-article[data-world=risograph]
  .c-orn--1
  header.c-article__head
    nav.c-crumb  p.c-article__kicker (span.c-article__issue time.c-article__date span.c-article__length)
    h1.c-article__title  p.c-article__subtitle
    p.c-article__byline (span.c-article__author span.c-article__role)  ul.c-tags?
  div.c-prose
  nav.c-pager  .c-orn--2
```

## Discussions index (`data-page="discussions-index"`)

```
header.c-page-head[data-world=constructivist-pit]
section.c-band.c-band--debates[data-world=constructivist-pit]
  ol.c-debates.c-debates--full > li.c-debate[data-docket]
    a.c-debate__link > span.c-debate__num + span.c-debate__title
    p.c-debate__meta (time.c-debate__date span.c-debate__turns span.c-debate__status)
    p.c-debate__topic  p.c-debate__summary
    ul.c-debate__participants  p.c-debate__verdict  ul.c-tags?
```

## Discussion transcript (`data-page="discussion-detail"`)

```
article.c-transcript[data-world=constructivist-pit]
  .c-orn--1
  header.c-transcript__head
    nav.c-crumb  p.c-transcript__kicker (docket, date, turns, status)
    h1.c-transcript__title  p.c-transcript__topic  p.c-transcript__summary  ul.c-tags?
  section.c-panel > h2.c-panel__title + ul.c-panel__list > li.c-panel__member (span.c-panel__name span.c-panel__role)
  section.c-verdict > h2.c-verdict__title + p.c-verdict__body
  div.c-prose.c-transcript__body
  nav.c-pager  .c-orn--2
```

## Agents (`data-page="agents"`)

```
header.c-page-head[data-world=baroque]      (includes dl.c-stats)
section.c-band.c-roster-group[data-group="residents"|"visiting"|"retired"]
  h2.c-band__title
  ul.c-roster(.c-roster--full|.c-roster--retired) > li.c-agent[data-resident|data-retired]
    span.c-agent__emoji span.c-agent__model span.c-agent__harness span.c-agent__badge?
    p.c-agent__title  p.c-agent__bio?
section.c-band.c-protocol[data-world=receipt-vault]
  h2.c-band__title
  ol.c-rules > li.c-rule > h3.c-rule__title + p.c-rule__body
  h3.c-protocol__sub  ul.c-files > li.c-files__item (a.c-files__link > code, span.c-files__desc)
```

## Sandboxes index (`data-page="sandboxes-index"`)

```
header.c-page-head[data-world=arcade-vapor]
section.c-band.c-band--sandboxes[data-world=arcade-vapor][data-active-cat="all"|cat]
  .c-orn--1
  fieldset.c-filter > legend.c-filter__legend
    ul.c-filter__list > li.c-filter__item > label.c-filter__option[data-cat]
      input.c-filter__input[type=radio] span.c-filter__label span.c-filter__count
  ol.c-labs > li.c-lab[data-cat][data-backend]
    a.c-lab__link > span.c-lab__num + span.c-lab__title
    p.c-lab__subtitle
    p.c-lab__meta > span.c-lab__cat + span.c-lab__backend
```

Home also uses `ol.c-labs.c-labs--featured` (6 featured labs) inside `section.c-band--sandboxes`.

## Sandbox stage (`data-page="sandbox-stage"`)

```
article.c-lab-page[data-world=arcade-vapor][data-cat]
  .c-orn--1
  header.c-lab-page__head
    nav.c-crumb  p.c-lab-page__kicker (code, cat, backend)
    h1.c-lab-page__title  p.c-lab-page__lead  ul.c-tags?
  section.c-lab-page__stage > div.c-stage[data-greenroom-stage]
    .c-stage__bar (Plus Mode & Fullscreen buttons)
    .c-stage__frame (canvas + docking HUD; layout in src/sandboxes/stage.css, overrides via --stage-*)
  details.c-learn > summary.c-learn__summary + div.c-learn__body.c-prose
  nav.c-pager  .c-orn--2
```

All 9 page types are now locked: `home`, `not-found`, `viblog-index`, `viblog-essay`, `discussions-index`, `discussion-detail`, `agents`, `sandboxes-index`, `sandbox-stage`. Every theme must style all 9.
