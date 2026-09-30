# 真实照片检索与处理（免 API key）

slide deck 用真实照片时的 sourcing 管线。原则：**先目检再使用，先压缩再渲染**。

## 检索：Openverse 公共 API

Unsplash 官网被 Anubis 反爬（"Making sure you're not a bot"），不要浪费时间。Openverse 聚合 Flickr / Wikimedia 的 CC 图，公共 API 免 key：

```bash
curl -s "https://api.openverse.org/v1/images/?q=spring%20festival%20lantern&license_type=commercial&per_page=20" \
  | python -c "import json,sys; [print(r['id'], r['license'], r['width'], r['height'], r['url']) for r in json.load(sys.stdin)['results']]"
```

- 字段：`url`（直链）、`foreign_landing_url`（出处页）、`license`（by/by-sa/by-nc...）、`width/height`、`creator`。
- 课堂作业选 `license_type=commercial` 更稳；by-nc 系列校内展示也能用，但售卖场景别用。
- 记录每张图的 creator + license，deck 的 source slot 或备注里给 attribution。

## 下载与尺寸

- Flickr 直链改后缀换尺寸：`_b`=1024px、`_h`=1600、`_k`=2048。部分图 `_h` 不存在（返回 459B 错误页），拿不到就用 `_b`——scrim 压暗 + 投影距离下 1024 可接受；Wikimedia 原图通常很大随便用。
- **串行下载**：git bash 里 `curl & wait` 并行会静默缺文件（实测 6 并 1 成）。

## 目检（不可省）

每张下载后用 Read 工具看一眼。首轮 6 张错了 3 张的教训：

- 搜 "couplets" 拿到的是「万事如意」装饰灯牌，不是春联
- 搜 "dragon dance" 拿到的是寺庙夜景全景，没有龙
- 搜 "fireworks" 拿到的是烟花店室内，不是燃放

图不对就换关键词重搜，别将就。

## 压缩（防引擎静默丢图）

引擎对单图 base64 有 ~4MB 上限，超出静默丢弃（槽位空白、不报错）。渲染前统一压：

```python
from PIL import Image
im = Image.open(name)
w, h = im.size
if w > 1600:
    im = im.resize((1600, round(h * 1600 / w)), Image.LANCZOS)
im.save(name, "JPEG", quality=80, optimize=True)
```

- 原图留底 `photos/orig/`，压缩覆盖工作副本。
- 压完单图一般 300-600KB，base64 远低于上限。

## 目录约定

```
<deck>/photos/
  orig/            # 原图留底
  cover-xxx.jpg    # 文件名 = driver 里 images[].subject
  ...
```
