---
name: slide-deck-pipeline
description: This skill should be used when building slide decks with the slide-design-skill (SlideSpeak) engine on Windows — rendering a deck HTML from a style package via a driver script, visually verifying slides, exporting PPTX/PDF, authoring a new engine style package, or sourcing real CC-licensed photos for decks. Triggers: 做幻灯片/做deck/渲染幻灯片/导出PPTX/导出PDF/幻灯片截图验证/切片/新风格包/style package/meander 风格/真实照片幻灯片/Openverse 找图/render deck/export slides/driver.mts.
agent_created: true
---

# Slide Deck Pipeline（SlideSpeak 引擎 Windows 全流程）

> English version: `SKILL.md`.

## Overview

用 slide-design-skill 引擎端到端产出幻灯片：driver 渲染 HTML → 逐页视觉验证 → 导出 PPTX/PDF。三条支线：用现成风格包出片、自研新风格包、找真实照片。所有命令已按 Windows 标准环境固化，直接照抄即可。

## 环境（Windows 默认）

- 引擎：`~/.workbuddy/skills/slide-design-skill/engine/index.ts`，风格包目录 `~/.workbuddy/skills/slide-design-skill/skills/<name>/`（`~/.workbuddy` 即 `%USERPROFILE%\.workbuddy`；非默认位置用环境变量 `WORKBUDDY_HOME` 覆盖）
- Node：WorkBuddy 托管 Node，依赖在 `binaries/node/workspace/node_modules`（pptxgenjs、pdf-lib）；系统 Node 能解析依赖也行（脚本会回退到托管 workspace）
- Python 3 + Pillow（`pip install pillow`）
- 浏览器：Edge 或 Chrome（export-deck.py 自动探测常见安装路径）

## 主流程 A：用现成风格包出 deck

1. 建工作目录（如 `slide-deck/<topic>/`），复制 `assets/driver-template.mts` 为 `driver.mts`，填四处 TODO：风格包名、slide tree、`userPrompt`（fidelity 门禁读它，片子里每个数字/人名/年份都必须出现）、输出名。
2. 照片放进 `photos/<subject>.jpg`，先压到 ≤1600px 宽 q80（超限的图 base64 超 ~4MB 会被引擎静默丢弃）。
3. 渲染：`npx tsx driver.mts`。把 warnings 全部修到 0 再往下走——它们是质量门禁不是噪音。
4. 截图切片：`scripts/export-deck.py deck.html -n 8`。脚本自动找 Edge/Chrome、截整页长图、切成 `NN-slide-<tag>.png`，页高不对会报警（漂移 = driver 里 shell CSS 替换没生效）。
5. 逐页 Read 切片做视觉验证：背景色、图片是否渲染、文字溢出、轴线/图标对位。发现问题改 CSS 或 tree 回到第 3 步。
6. 导出：切片目录放 `notes.json`（可选，键为页码字符串，值为该页演讲备注），然后：
   - `node scripts/merge-pptx.cjs slides-png out.pptx`
   - `node scripts/merge-pdf.cjs slides-png out.pdf`
   两个脚本任意目录可跑（依赖回退到托管 workspace）。

## 主流程 B：自研新风格包

读 `references/style-package-authoring.zh-CN.md`：六件套解剖、tokens→CSS 变量映射表、校验命令、family/图标白名单。校验通过 + 实渲目检一页后才算完成。已验证的参考实现：`meander` 包。

## 主流程 C：真实照片（免 key）

读 `references/photo-sourcing.zh-CN.md`：Openverse 公共 API 用法、Flickr 尺寸后缀、压缩命令、目检要求。Unsplash 有反爬，别用。

## 坑速查表（每条都是实测踩过的，详见 references/engine-pitfalls.zh-CN.md）

| 症状 | 根因 |
|---|---|
| 内页变黑底、正文看不见 | chrome.css 用了自创变量名；引擎只发 `--color-page/--color-card/--color-ink/--color-signal/--color-muted/--color-rule` |
| bleed 页底部卡片被切 | 内容层缺 `box-sizing: border-box`（slide 定高 1080 + overflow hidden） |
| 校验报 "missing a composition family" | family 必须用 composition-families.ts 的 13 个白名单值 |
| 图标位置空白 | 图标名不在 fidelity-data.ts 的 ICONS 白名单（无 landmark/calendar-check/party-popper） |
| 某页照片槽位空但 imagesUsed 照计 | 该图 base64 超 ~4MB 被静默丢弃 → 压到 ≤1600px q80 |
| 切片逐页错位漂移 | shell 的 body/slide 两行规则要一起替换，只换一行必漂 |
| lint 报破折号/eyebrow 超限 | 全文禁 em/en dash；eyebrow 每 deck ≤3 且不能编号 |
| 版式单调 lint | 8 页里同 family ≤2、不三连、≥6 个不同 family |

## Resources

- `scripts/export-deck.py` — headless 截图 + PIL 切片 + 按合并约定重命名，一步完成
- `scripts/merge-pptx.cjs` — 切片合成 PPTX，读切片目录里的 `notes.json` 写演讲备注
- `scripts/merge-pdf.cjs` — 切片合成 PDF
- `assets/driver-template.mts` — driver 模板，关键坑位都写了注释
- `references/engine-pitfalls.zh-CN.md` — 完整踩坑目录（症状→根因→修法）
- `references/style-package-authoring.zh-CN.md` — 风格包六件套创作指南
- `references/photo-sourcing.zh-CN.md` — 免 key 真实图检索与处理
