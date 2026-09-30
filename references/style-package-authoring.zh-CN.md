# 自研风格包指南（SlideSpeak / slide-design-skill）

风格包 = 引擎的设计语言插件。六个文件放在 `~/.workbuddy/skills/slide-design-skill/skills/<name>/`。已验证的参考实现：`meander` 包（杂志纪实摄影风，8 版式）。

## 六件套

| 文件 | 作用 |
|---|---|
| `SKILL.md` | frontmatter（name/version/description/inspiration/typography_kit/color_kit/image_style/forbidden）+ 给宿主 LLM 的风格提示词正文（voice/structure/visual system/density） |
| `tokens.json` | 设计 token：颜色、字体、字阶、间距、圆角、page 尺寸、webFonts、icon.kit |
| `layout-grammar.md` | 版式登记表：每个 slide type 的 family、适用场景、required/optional slots；引擎解析此表做校验和单调性检查 |
| `components.html` | 每版式一个 `<template id="slide-<type>">`，Mustache 风格占位 |
| `chrome.css` | 全部样式，注入每页 |
| `image-style.md` | AI 生图时的风格约束（用真实照片的包可留简） |

## tokens.json → CSS 变量映射（实测）

```
color.ground.page/card/ink   → --color-page / --color-card / --color-ink
color.signal.primary/subtle  → --color-signal / --color-signal-subtle
color.support.muted/rule     → --color-muted / --color-rule
type.header.body.data.family → --font-header / --font-body / --font-data
type.*.weight                → --font-weight-header/body/data
type.header.scale[4]         → --size-h1..h4
type.body.scale[4]           → --size-body-1..4
spacing.unit / scale[9]      → --space-unit / --space-1..9
radius.card/button/input     → --radius-card/button/input
elevation.card               → --elevation-card
page.width/height/safe       → --page-width / --page-height / --page-safe
webFonts[]                   → 拼 Google Fonts <link>
icon.kit                     → "lucide" | "tabler" | "phosphor"（lucide 即白名单全集）
```

chrome.css 只能用上表变量名，自创变量静默失效（见 engine-pitfalls #1）。

## 引擎给每页的基底（写 CSS 前先知道这些）

- `.slide`：`width/height` 取自 page token，`padding: var(--page-safe)`，`box-sizing: border-box`，`overflow: hidden`，`position: relative`。
- shell 追加：`.slide-bleed { padding: 0 !important }`；`.slide-bleed > .bleed-content { padding: var(--page-safe); box-sizing: border-box }`（用的是 `bleed-content` 类名；自建类名也行，但**必须自己保证 border-box**）。
- `.slide-flow` flex 列布局工具类：`flow-head / flow-grow / flow-foot` 等可用。

## components.html 模板语法

- 文本：`{{slot-name}}`；内置：`{{page-no}}`、`{{page-total}}`。
- 图片槽：`{{image:self-0}}`（本片第 0 张）或 `{{image:KEY}}`。bleed 全幅：`<div class="md-media">{{image:self-0}}</div>` 绝对定位 inset 0。
- 指令：
  - `{{@scrim variant=bottom|top|... color=#0E120E from=0.85 mid=0.28 to=0 z=1}}` — 照片压暗渐变，保证文字可读
  - `{{@icon name=<slot名或字面量> size=28 color=currentColor stroke=2}}` — 白名单图标（见 engine-pitfalls #6）
  - 还有 `@gradient-bg / @placeholder / @chart / @table / @list`
- 转义：文案里的 `'` 会被渲成 `&#39;`，正常。

## layout-grammar.md 表

```
| slide-type | family | when | required slots | optional slots |
```
- family 必须白名单 13 值之一（见 engine-pitfalls #3）；`cover/closing` 两个 family 各只能出现一次。
- DATA_BEARING family（timeline/comparison/matrix/cards-grid/table/flow-diagram）的模板必须含图标/图形类视觉元素，否则校验报警。
- 文件下半的 "Composition rules" 是给宿主 LLM 的散文约束，引擎不解析，但也要写清。

## 校验与验收

```bash
cd ~/.workbuddy/skills/slide-design-skill
npx tsx scripts/validate-skill.ts skills <name>
```

通过标准：`✓ <name> vX.Y.Z N types · M rules · N components`。但**校验过 ≠ 视觉对**——必须实渲一页以上目检：背景、图片、文字溢出、轴线对位（引擎 lint 查不出"轴线没穿过圆点"这类几何问题）。

## 创作路径建议

1. 找一张参考图（品牌站/杂志/海报），先提炼：底色、墨、一个 signal 色、标题字族+字重、正文字族、数据字族。
2. 写 tokens.json（照 meander 的结构抄改）。
3. 写 layout-grammar.md：6-8 个版式，family 覆盖 ≥6 个白名单值，结构页（split 系）+ bleed 页（cover/closing/chapter）交替。
4. 写 components.html + chrome.css：所有字号 ≥14px；bleed 内容层 border-box；装饰别只包可选 slot。
5. SKILL.md frontmatter 写全（forbidden 项特别有用，反向约束宿主 LLM）。
6. 校验 → 实渲一个真 deck 目检 → 修 → 再验。
