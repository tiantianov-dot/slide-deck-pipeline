# slide-deck-pipeline

**English** | [中文](#中文)

A WorkBuddy skill: the end-to-end Windows pipeline for the slide-design-skill (SlideSpeak) engine — render a deck HTML from a style package, visually verify every slide, and export PPTX/PDF. Includes a hardened pitfall catalog, a style-package authoring guide, and a key-free real-photo sourcing workflow.

## What you get

- **Main flow** — driver → render → screenshot → per-slide visual check → PPTX/PDF export, with every command pinned and tested on Windows (Edge headless; no Chrome required).
- **Pitfall catalog** (`references/engine-pitfalls.md`) — 20 entries, symptom → root cause → fix. CSS variable mapping, bleed box-sizing, family/icon whitelists, the silent ~4 MB image drop, slice-drift math, and more.
- **Style-package authoring guide** (`references/style-package-authoring.md`) — the six-file anatomy, the tokens.json → CSS variable mapping table, validation and acceptance criteria.
- **Photo sourcing** (`references/photo-sourcing.md`) — key-free Openverse API, Flickr size suffixes, mandatory visual inspection, compression rules (avoids the engine's silent image drop).
- **Scripts** — `export-deck.py` (screenshot + slice + rename in one step, built-in drift check), `merge-pptx.cjs` (PPTX with speaker notes from `notes.json`), `merge-pdf.cjs`.
- **Driver template** (`assets/driver-template.mts`) — every known trap commented in place.

## Install

1. Copy this folder into your WorkBuddy skills directory: `~/.workbuddy/skills/slide-deck-pipeline/` (Windows: `%USERPROFILE%\.workbuddy\skills\`).
2. Prerequisites:
   - The slide-design-skill (SlideSpeak) engine installed under `~/.workbuddy/skills/slide-design-skill/`
   - Node.js with `pptxgenjs` and `pdf-lib` available (scripts fall back to WorkBuddy's managed node workspace)
   - Python 3 with Pillow (`pip install pillow`)
   - Microsoft Edge or Google Chrome (headless screenshots)
3. If your WorkBuddy home is not `~/.workbuddy`, set the `WORKBUDDY_HOME` environment variable.

## Quick start

```bash
# 1. Render the deck (driver.mts filled in from assets/driver-template.mts)
npx tsx driver.mts

# 2. Screenshot + slice to per-slide PNGs
python scripts/export-deck.py deck.html -n 8

# 3. Export (optional notes.json in the slices dir adds speaker notes)
node scripts/merge-pptx.cjs slides-png out.pptx
node scripts/merge-pdf.cjs  slides-png out.pdf
```

## Layout

```
SKILL.md                     # skill manifest (English)
SKILL.zh-CN.md               # skill 文档（中文）
references/                  # pitfall catalog / authoring guide / photo sourcing (EN + zh-CN)
scripts/                     # export-deck.py · merge-pptx.cjs · merge-pdf.cjs
assets/driver-template.mts   # deck driver template
```

## License

Original source code: [MIT + NO CLAUDE 1.0](LICENSE) (LicenseRef-MITNC-1.0). Third-party components retain their existing licenses; prior grants are unaffected.

---

## 中文

一个 WorkBuddy skill：slide-design-skill（SlideSpeak）引擎在 Windows 上的全流程管线——从风格包渲染 deck HTML、逐页视觉验证，到导出 PPTX/PDF。内含实测踩坑目录、风格包创作指南和免 key 真实照片检索流程。

### 内容

- **主流程** — driver → 渲染 → 截图 → 逐页目检 → PPTX/PDF 导出，所有命令已在 Windows 实测固化（Edge headless，无需 Chrome）。
- **踩坑目录**（`references/engine-pitfalls.zh-CN.md`）— 20 条，症状 → 根因 → 修法：CSS 变量映射、bleed 盒模型、family/图标白名单、~4MB 静默丢图、切片漂移等。
- **风格包创作指南**（`references/style-package-authoring.zh-CN.md`）— 六件套解剖、tokens.json → CSS 变量映射表、校验与验收标准。
- **找图流程**（`references/photo-sourcing.zh-CN.md`）— Openverse 公共 API、Flickr 尺寸后缀、强制目检、压缩规则。
- **脚本** — `export-deck.py`（截图+切片+重命名一步，内置漂移检查）、`merge-pptx.cjs`（读 `notes.json` 写演讲备注）、`merge-pdf.cjs`。
- **driver 模板**（`assets/driver-template.mts`）— 关键坑位全部写了注释。

### 安装

1. 把本文件夹复制到 WorkBuddy skills 目录：`%USERPROFILE%\.workbuddy\skills\slide-deck-pipeline\`。
2. 前置条件：已装 slide-design-skill 引擎；Node.js（含 `pptxgenjs`、`pdf-lib`，脚本会回退到 WorkBuddy 托管 node workspace）；Python 3 + Pillow；Edge 或 Chrome。
3. 若 WorkBuddy 目录不在默认位置，设置环境变量 `WORKBUDDY_HOME`。

### 许可

原创源代码采用 [MIT + NO CLAUDE 1.0](LICENSE)，第三方组件保留原许可证，既有授权不受影响。
