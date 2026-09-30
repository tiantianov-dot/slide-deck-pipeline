# SlideSpeak 引擎踩坑目录（Windows 实测）

每条：症状 → 根因 → 修法。按阶段分组。引擎根目录 `~/.workbuddy/skills/slide-design-skill/`（可用 `WORKBUDDY_HOME` 覆盖）。

## 一、风格包创作阶段

### 1. 内页渲染成黑底、正文近 invisible
- **症状**：非 bleed 页背景变深炭色，深灰正文几乎看不见，但绿色 accent 正常。
- **根因**：chrome.css 里写了 `--color-ground-page` 之类自创变量名。引擎 tokensToCss 只发固定变量，名字对不上 → `var()` 无效 → 背景透明露出 body 底色。green 正常是因为 `--color-signal` 恰好同名。
- **修法**：只用引擎变量：`--color-page / --color-card / --color-ink / --color-signal / --color-signal-subtle / --color-muted / --color-rule / --font-header / --font-body / --font-data / --size-h1..h4 / --size-body-1..4 / --space-1..9 / --radius-* / --page-width / --page-height / --page-safe`。

### 2. bleed 页底部内容被切掉一截
- **症状**：封面/收尾页底部白色故事卡被切，像内容溢出。
- **根因**：引擎 `.slide` 定高 1080 + `overflow: hidden`；bleed 内容层 `height:100%` 但默认 `box-sizing: content-box`，padding 128px 额外撑高 → 底部被裁。
- **修法**：bleed 内容层必须 `box-sizing: border-box`。shell 已自带 `.slide-bleed { padding: 0 !important }`，照片 inset:0 天然全幅，不用额外处理。

### 3. 校验报 "slide types missing a composition family: xxx"
- **根因**：layout-grammar.md 里 family 列写了自创名。family 必须归一化到 `engine/composition-families.ts` 的 13 个白名单值：`cover, statement, metric-hero, quote, flow-diagram, comparison, timeline, matrix, image-spread, split-visual, cards-grid, table, closing`。
- **修法**：选语义最近的（全幅照片+内容卡 → `image-spread`；图文左右分栏 → `split-visual`）。

### 4. 校验报 "type below floor: 13.5px / 13px (floor 14px)"
- **修法**：chrome.css 所有字号 ≥14px，包括 mono 小字。

### 5. 校验报 "timeline renders no visual element"
- **根因**：`comparison/timeline/matrix/cards-grid/table/flow-diagram` 属 DATA_BEARING_FAMILIES，模板必须含实质视觉元素（图标/图形/标记），纯文字栏过不了。
- **修法**：给每个条目加 `{{@icon name=iN}}`，并在 grammar 的 optional slots 里登记 `i1..iN`。

### 6. 图标位置渲染空白（不报错）
- **根因**：图标名不在 `engine/fidelity-data.ts` 的 ICONS 白名单。实测**没有** `landmark / calendar-check / party-popper`；**有** `bell / calendar / sparkles / globe / star / heart / flag / rocket / zap` 及一批通用图标。查可用名：`grep -o '"[a-z-]*"' engine/fidelity-data.ts`。
- **修法**：换白名单内的名；渲染结果 `stroke="currentColor"`，用 CSS `color` 控色。

### 7. validate 命令参数顺序
- 正确：在引擎根目录跑 `npx tsx scripts/validate-skill.ts skills <slug>`（第一个参数是 skillsRoot 相对/绝对路径，第二个才是风格包名）。传成路径会 `ENOENT scandir`。

## 二、slide tree 写作阶段（lint 门禁）

### 8. em-dash / en-dash lint
- 全文（任何 slot）禁 `—` / `–`。用冒号、逗号或拆句。补丁替换时注意别吃掉行尾逗号（JSON/JS 语法会被打破）。

### 9. eyebrow 超限 / 编号 eyebrow
- eyebrow pill 每 deck ≤3 个；`"01 · The legend"` 这种编号 eyebrow 必报。只给封面和个别重场页用。

### 10. 版式单调（composition monotony）
- 8 页 deck：同一 family ≤2 次、同 family 不三连、全 deck ≥6 个不同 family。cover/closing 各一次豁免计数。
- 解法：给风格包多备一个不同 family 的版式（如 split 系之外加 image-spread 的 chapter），而不是硬改文案。

### 11. fidelity 门禁
- tree 里出现的每个数字/年份/专名都必须能在 `userPrompt` 里找到出处，否则报 "fabricated"。把允许用的事实全部写进 userPrompt。

### 12. topic-label headline / density rhythm
- 大标题不能只是主题词复读（如收尾页 statement 只写 "Gong Xi Fa Cai" 会被报）；改成完整主张句。density 不要手动标，让引擎自己算节奏。

### 13. 可选 slot 留空会渲染空元素
- 模板里 `{{eyebrow}}` 这类可选 slot 留空时输出空字符串，但包住它的 `<span class="pill">` 还在 → 一个空胶囊。设计模板时别让可见装饰（pill、card）只包可选 slot，或在 tree 里总是给值。

## 三、图片与渲染阶段

### 14. 某页照片槽位空白但 `imagesUsed` 照常计数
- **根因**：单图 base64 超 ~4MB 被引擎静默丢弃（2.9MB JPEG ≈ 3.9MB base64 能过，6.6MB 过不了）。
- **修法**：照片先压到 ≤1600px 宽、JPEG q80；对比渲染产物里 `data:image` 出现次数是否等于预期。

### 15. driver 里 shell CSS 替换必须两行一起
- renderDeckShell 产出两条规则：`body { ... padding: 40px; }` 和 `.slide { margin: 0 auto 40px; ... }`。body padding 造成 40px 恒定偏移，slide margin-bottom 造成每页累计 40px 漂移——只换一条，导出切片必错位。两条作为一个字符串一起 replace（中间 `\n` 连接）。

### 16. 渲染 warnings 要清零
- `result.warnings` 是质量门禁。常见三类：破折号、eyebrow、版式单调，对应第 8/9/10 条。

## 四、截图导出阶段

### 17. 本机无 Chrome，用 Edge headless
- `msedge.exe --headless=new --disable-gpu --screenshot=<path> --window-size=1920,<1080*n> --force-device-scale-factor=1 --hide-scrollbars --virtual-time-budget=20000 "file:///..."`。`--virtual-time-budget` 让 Google Fonts 网络字体落地再截。
- Edge 的 stderr 会打无关 renderer 报错，只要 stdout 有 "bytes written" 且文件在就是成功。

### 18. 切片前先验全长图尺寸
- 整页长图必须正好 1920×(1080×n)。不等于 → 有漂移（回第 15 条），强行切必错页。`scripts/export-deck.py` 内置此检查。

### 19. git bash 并行 curl 下载会静默缺文件
- `curl ... & wait` 在测试机上 6 个并行只落 1 个。下载串行跑。

### 20. 合并脚本的输入约定
- 只认 `NN-slide-*.png|jpg`（`/^(\d+)-slide-.*\.(png|jpg|jpeg)$/i`）。`export-deck.py` 产出的命名天然合规。演讲备注放切片目录 `notes.json`（键=页码字符串）。
