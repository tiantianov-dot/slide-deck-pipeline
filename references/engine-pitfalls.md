# SlideSpeak Engine Pitfall Catalog (field-tested on Windows)

Format: symptom -> root cause -> fix, grouped by phase. Engine root: `~/.workbuddy/skills/slide-design-skill/` (override with `WORKBUDDY_HOME`).

## Phase 1: authoring a style package

### 1. Interior slides render with a dark background, body text nearly invisible
- **Symptom**: non-bleed pages come out dark charcoal; dark-gray body text unreadable; green accent fine.
- **Root cause**: chrome.css references invented variable names like `--color-ground-page`. The engine's tokensToCss only emits a fixed set; unknown `var()` names resolve to nothing, so the background falls through to the dark body color. The green works because `--color-signal` happens to match.
- **Fix**: use only engine variables: `--color-page / --color-card / --color-ink / --color-signal / --color-signal-subtle / --color-muted / --color-rule / --font-header / --font-body / --font-data / --size-h1..h4 / --size-body-1..4 / --space-1..9 / --radius-* / --page-width / --page-height / --page-safe`.

### 2. Bottom content on bleed slides gets clipped
- **Symptom**: the white story card on cover/closing slides is cut at the bottom.
- **Root cause**: the engine's `.slide` is fixed-height with `overflow: hidden`; a bleed content layer with `height: 100%` and default `box-sizing: content-box` grows by its own padding and the excess is cropped.
- **Fix**: always set `box-sizing: border-box` on the bleed content layer. The shell already ships `.slide-bleed { padding: 0 !important }`, and an `inset: 0` photo is naturally full-bleed.

### 3. Validator: "slide types missing a composition family: xxx"
- **Root cause**: the family column in layout-grammar.md uses an invented name. Families normalize against the 13-value whitelist in `engine/composition-families.ts`: `cover, statement, metric-hero, quote, flow-diagram, comparison, timeline, matrix, image-spread, split-visual, cards-grid, table, closing`.
- **Fix**: pick the closest semantic match (full-bleed photo with a content card -> `image-spread`; text/photo columns -> `split-visual`).

### 4. Validator: "type below floor: 13.5px / 13px (floor 14px)"
- **Fix**: every font size in chrome.css must be >= 14px, mono captions included.

### 5. Validator: "timeline renders no visual element"
- **Root cause**: `comparison/timeline/matrix/cards-grid/table/flow-diagram` are DATA_BEARING_FAMILIES; their templates must include a substantial visual (icons, marks, diagram), not just text columns.
- **Fix**: add `{{@icon name=iN}}` per item and register `i1..iN` in the grammar's optional slots.

### 6. Icon slots render empty (no error)
- **Root cause**: the icon name is not in the ICONS whitelist in `engine/fidelity-data.ts`. Confirmed **absent**: `landmark / calendar-check / party-popper`; confirmed **present**: `bell / calendar / sparkles / globe / star / heart / flag / rocket / zap` plus generic UI icons. List names with `grep -o '"[a-z-]*"' engine/fidelity-data.ts`.
- **Fix**: choose whitelisted names; the output is `stroke="currentColor"`, so control color via CSS `color`.

### 7. Validator argument order
- Correct: from the engine root run `npx tsx scripts/validate-skill.ts skills <slug>` (first arg = skillsRoot, second = package slug). Passing a package path instead gives `ENOENT scandir`.

## Phase 2: writing the slide tree (lint gates)

### 8. em-dash / en-dash lint
- No `—` or `–` anywhere in any slot. Restructure with a colon, comma, or a new sentence. When patching text programmatically, mind trailing commas — a greedy replace breaks JS/JSON syntax.

### 9. Eyebrow cap / numbered eyebrows
- Max 3 eyebrow pills per deck; numbered eyebrows like "01 · The legend" always lint. Reserve eyebrows for the cover and one or two feature beats.

### 10. Composition monotony
- In an 8-slide deck: same family <= 2 uses, never 3 of a family in a row, >= 6 distinct families overall. cover/closing are each used once and exempt.
- Solution: give the package one more layout in a different family (e.g. an image-spread "chapter" alongside split layouts) instead of mangling copy to fit.

### 11. Fidelity gate
- Every number, year and proper noun in the tree must be traceable to `userPrompt`, or the gate flags it as fabricated. Put every allowed fact into userPrompt.

### 12. Topic-label headline / density rhythm
- A headline that merely restates the topic (e.g. a closing statement of just "Gong Xi Fa Cai") lints; write a full claim sentence instead. Do not set density manually — let the engine compute rhythm.

### 13. Empty optional slots still render their wrapper
- A missing optional slot like `{{eyebrow}}` renders as an empty string, but the `<span class="pill">` around it stays — an empty capsule on screen. Either design templates so visible chrome never wraps only an optional slot, or always supply the value.

## Phase 3: images and rendering

### 14. A photo slot is empty but `imagesUsed` still counts it
- **Root cause**: a single image whose base64 exceeds ~4 MB is silently dropped by the engine (a 2.9 MB JPEG -> ~3.9 MB base64 passes; 6.6 MB does not).
- **Fix**: compress photos to <= 1600 px wide, JPEG q80; verify the rendered HTML contains as many `data:image` occurrences as expected.

### 15. The shell-CSS replacement must cover BOTH rules
- renderDeckShell emits two rules: `body { ... padding: 40px; }` and `.slide { margin: 0 auto 40px; ... }`. Body padding causes a constant 40 px offset; the slide margin-bottom causes 40 px of cumulative drift per slide. Replace both as one string (joined by `\n`) or every exported slice is misaligned.

### 16. Drive render warnings to zero
- `result.warnings` is a quality gate. The frequent three: dashes (#8), eyebrows (#9), monotony (#10).

## Phase 4: screenshot and export

### 17. No Chrome on this machine — use Edge headless
- `msedge.exe --headless=new --disable-gpu --screenshot=<path> --window-size=1920,<1080*n> --force-device-scale-factor=1 --hide-scrollbars --virtual-time-budget=20000 "file:///..."`. `--virtual-time-budget` lets webfonts load before capture.
- Edge logs harmless renderer errors to stderr; success = "bytes written" on stdout and the file exists.

### 18. Verify the tall screenshot before slicing
- The full page must measure exactly 1920 x (1080 x n). Anything else means drift (see #15) and slices will be off. `scripts/export-deck.py` checks this automatically.

### 19. Parallel curl downloads silently lose files in git bash
- `curl ... & wait` completed only 1 of 6 downloads on the test machine. Download sequentially.

### 20. Merge-script input convention
- Only files matching `/^(\d+)-slide-.*\.(png|jpg|jpeg)$/i` are picked up. `export-deck.py` output is compliant by construction. Speaker notes live in a `notes.json` next to the images (keys = slide numbers as strings).
