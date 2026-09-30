---
name: slide-deck-pipeline
description: This skill should be used when building slide decks with the slide-design-skill (SlideSpeak) engine on Windows — rendering a deck HTML from a style package via a driver script, visually verifying slides, exporting PPTX/PDF, authoring a new engine style package, or sourcing real CC-licensed photos for decks. Triggers: 做幻灯片/做deck/渲染幻灯片/导出PPTX/导出PDF/幻灯片截图验证/切片/新风格包/style package/meander 风格/真实照片幻灯片/Openverse 找图/render deck/export slides/driver.mts.
agent_created: true
---

# Slide Deck Pipeline (SlideSpeak engine, Windows)

> 中文版本见 `SKILL.zh-CN.md`。

## Overview

Produce slide decks end to end with the slide-design-skill engine: render HTML via a driver, verify every slide visually, export PPTX/PDF. Three side quests: shipping a deck from an existing style package, authoring a new style package, and sourcing real photos. All commands are pinned to a standard WorkBuddy Windows setup — copy-paste ready.

## Environment (Windows defaults)

- Engine: `~/.workbuddy/skills/slide-design-skill/engine/index.ts`; style packages live in `~/.workbuddy/skills/slide-design-skill/skills/<name>/`. (`~/.workbuddy` = `%USERPROFILE%\.workbuddy`; override with the `WORKBUDDY_HOME` env var.)
- Node: WorkBuddy's managed Node with `pptxgenjs` and `pdf-lib` in `binaries/node/workspace/node_modules`. Any system Node works if the deps resolve (scripts fall back to the managed workspace).
- Python 3 with Pillow.
- Browser: Edge or Chrome for headless screenshots (export-deck.py auto-detects the usual install paths).

## Main flow A: ship a deck from an existing style package

1. Create a workspace (e.g. `slide-deck/<topic>/`), copy `assets/driver-template.mts` to `driver.mts`, fill the four TODOs: package name, slide tree, `userPrompt` (the fidelity gate reads it — every number, name and year used on slides must appear there), output name.
2. Put photos in `photos/<subject>.jpg`, compressed to <= 1600 px wide, JPEG q80 (images whose base64 exceeds ~4 MB are silently dropped by the engine).
3. Render: `npx tsx driver.mts`. Fix every warning down to zero before continuing — they are quality gates, not noise.
4. Screenshot and slice: `scripts/export-deck.py deck.html -n 8`. The script finds Edge/Chrome, captures one tall page, slices it into `NN-slide-<tag>.png`, and warns if the page height is off (drift = the shell-CSS replacement in the driver did not take).
5. Read every slice and verify visually: background color, images actually rendered, text overflow, axis/icon alignment. Fix CSS or the tree and go back to step 3.
6. Export: drop an optional `notes.json` into the slices dir (keys = slide numbers as strings, values = speaker notes), then:
   - `node scripts/merge-pptx.cjs slides-png out.pptx`
   - `node scripts/merge-pdf.cjs slides-png out.pdf`
   Both scripts run from any directory (deps fall back to the managed workspace).

## Main flow B: author a new style package

Read `references/style-package-authoring.md`: the six-file anatomy, the tokens -> CSS variable mapping table, the validation command, and the family/icon whitelists. A package is done only after it passes validation AND at least one rendered slide passes visual inspection. Proven reference implementation: the `meander` package.

## Main flow C: real photos (key-free)

Read `references/photo-sourcing.md`: the Openverse public API, Flickr size suffixes, the compression command, and the mandatory visual inspection step. Unsplash is bot-walled — do not bother.

## Pitfall quick table (every entry earned in production; details in references/engine-pitfalls.md)

| Symptom | Root cause |
|---|---|
| Interior pages go dark, body text invisible | chrome.css uses invented variable names; the engine only emits `--color-page/--color-card/--color-ink/--color-signal/--color-muted/--color-rule` |
| Bottom of bleed slides clipped | Content layer missing `box-sizing: border-box` (slides are fixed-height with `overflow: hidden`) |
| Validator: "missing a composition family" | Family must be one of the 13 whitelisted values in composition-families.ts |
| Icon slot renders empty | Icon name not in the ICONS whitelist in fidelity-data.ts (no landmark/calendar-check/party-popper) |
| A photo slot is empty but imagesUsed still counts it | That image's base64 exceeded ~4 MB and was silently dropped — compress to <= 1600 px q80 |
| Exported slices drift page by page | Both shell rules (body padding + slide margin-bottom) must be replaced together; replacing one still drifts |
| Dash / eyebrow lints | No em/en dashes anywhere; max 3 eyebrows per deck, never numbered |
| Composition monotony lint | In 8 slides: same family <= 2, never 3 in a row, >= 6 distinct families |

## Resources

- `scripts/export-deck.py` — headless screenshot + PIL slice + rename to the merge convention, one step
- `scripts/merge-pptx.cjs` — slices -> PPTX, reads `notes.json` for speaker notes
- `scripts/merge-pdf.cjs` — slices -> PDF
- `assets/driver-template.mts` — driver template, every known trap commented
- `references/engine-pitfalls.md` — full pitfall catalog (symptom -> root cause -> fix)
- `references/style-package-authoring.md` — style-package authoring guide
- `references/photo-sourcing.md` — key-free real-photo sourcing
