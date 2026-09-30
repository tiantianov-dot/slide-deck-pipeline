# Style Package Authoring Guide (SlideSpeak / slide-design-skill)

A style package is the engine's design-language plugin. Six files under `~/.workbuddy/skills/slide-design-skill/skills/<name>/`. Proven reference implementation: the `meander` package (magazine photo-feature style, 8 layouts).

## The six files

| File | Role |
|---|---|
| `SKILL.md` | Frontmatter (name/version/description/inspiration/typography_kit/color_kit/image_style/forbidden) + the style prompt for the host LLM (voice / structure / visual system / density) |
| `tokens.json` | Design tokens: colors, fonts, type scale, spacing, radius, page size, webFonts, icon.kit |
| `layout-grammar.md` | Layout registry: each slide type's family, use case, required/optional slots; the engine parses this table for validation and monotony checks |
| `components.html` | One `<template id="slide-<type>">` per layout, Mustache-style placeholders |
| `chrome.css` | All styling, injected into every slide |
| `image-style.md` | Style constraints for AI image generation (may stay minimal for real-photo packages) |

## tokens.json -> CSS variable mapping (verified)

```
color.ground.page/card/ink   -> --color-page / --color-card / --color-ink
color.signal.primary/subtle  -> --color-signal / --color-signal-subtle
color.support.muted/rule     -> --color-muted / --color-rule
type.header.body.data.family -> --font-header / --font-body / --font-data
type.*.weight                -> --font-weight-header/body/data
type.header.scale[4]         -> --size-h1..h4
type.body.scale[4]           -> --size-body-1..4
spacing.unit / scale[9]      -> --space-unit / --space-1..9
radius.card/button/input     -> --radius-card/button/input
elevation.card               -> --elevation-card
page.width/height/safe       -> --page-width / --page-height / --page-safe
webFonts[]                   -> assembled Google Fonts <link>
icon.kit                     -> "lucide" | "tabler" | "phosphor" (lucide = full whitelist)
```

chrome.css may only use the variable names above; invented names fail silently (see engine-pitfalls #1).

## What the engine gives every slide (know this before writing CSS)

- `.slide`: width/height from the page token, `padding: var(--page-safe)`, `box-sizing: border-box`, `overflow: hidden`, `position: relative`.
- Shell additions: `.slide-bleed { padding: 0 !important }`; `.slide-bleed > .bleed-content { padding: var(--page-safe); box-sizing: border-box }` (note the `bleed-content` class name; custom class names work too, but **you must guarantee border-box yourself**).
- `.slide-flow` flex column helpers: `flow-head / flow-grow / flow-foot` etc.

## components.html template syntax

- Text: `{{slot-name}}`; built-ins: `{{page-no}}`, `{{page-total}}`.
- Image slots: `{{image:self-0}}` (this slide's image 0) or `{{image:KEY}}`. Full-bleed: `<div class="md-media">{{image:self-0}}</div>` absolutely positioned at inset 0.
- Directives:
  - `{{@scrim variant=bottom|top|... color=#0E120E from=0.85 mid=0.28 to=0 z=1}}` — photo-darkening gradient so text stays readable
  - `{{@icon name=<slot or literal> size=28 color=currentColor stroke=2}}` — whitelisted icons (see engine-pitfalls #6)
  - Also `@gradient-bg / @placeholder / @chart / @table / @list`
- Escaping: apostrophes in copy render as `&#39;` — normal.

## layout-grammar.md table

```
| slide-type | family | when | required slots | optional slots |
```
- Family must be one of the 13 whitelisted values (see engine-pitfalls #3); `cover` and `closing` families may each appear once per deck.
- DATA_BEARING families (timeline/comparison/matrix/cards-grid/table/flow-diagram) need a real visual element in the template or the validator warns.
- The "Composition rules" prose below the table guides the host LLM; the engine does not parse it, but write it clearly anyway.

## Validation and acceptance

```bash
cd ~/.workbuddy/skills/slide-design-skill
npx tsx scripts/validate-skill.ts skills <name>
```

Pass looks like: `✓ <name> vX.Y.Z N types · M rules · N components`. But **passing validation is not visual correctness** — render at least one real slide and inspect: background, images, text overflow, axis alignment (engine lint cannot catch "the axis does not cross the dots" geometry bugs).

## Recommended authoring path

1. Pick a reference (brand site / magazine / poster). Extract: ground, ink, one signal color, headline family + weight, body family, data family.
2. Write tokens.json (copy the meander structure).
3. Write layout-grammar.md: 6-8 layouts covering >= 6 whitelist families, alternating structured spreads (split family) and bleed pages (cover/closing/chapter).
4. Write components.html + chrome.css: every font size >= 14px; bleed content layer border-box; never wrap visible chrome around only an optional slot.
5. Fill SKILL.md frontmatter completely (the `forbidden` field is especially useful as a negative constraint on the host LLM).
6. Validate -> render a real deck and inspect -> fix -> re-validate.
