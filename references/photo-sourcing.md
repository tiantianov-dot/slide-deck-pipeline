# Real-Photo Sourcing and Processing (no API key)

The photo pipeline for real-photography decks. Principle: **inspect before use, compress before render**.

## Search: the Openverse public API

Unsplash's website is behind an Anubis bot wall ("Making sure you're not a bot") — do not bother. Openverse aggregates CC images from Flickr / Wikimedia and its public API needs no key:

```bash
curl -s "https://api.openverse.org/v1/images/?q=spring%20festival%20lantern&license_type=commercial&per_page=20" \
  | python -c "import json,sys; [print(r['id'], r['license'], r['width'], r['height'], r['url']) for r in json.load(sys.stdin)['results']]"
```

- Fields: `url` (direct link), `foreign_landing_url` (source page), `license` (by / by-sa / by-nc ...), `width/height`, `creator`.
- For classwork, `license_type=commercial` is the safest filter; by-nc is fine for classroom display but not for anything sold.
- Record each photo's creator and license; credit them in the deck's source slot or notes.

## Download and sizes

- Flickr direct links take size suffixes: `_b` = 1024 px, `_h` = 1600, `_k` = 2048. Some photos lack `_h` (a 459-byte error page comes back) — fall back to `_b`; under a darkening scrim at projection distance, 1024 px is acceptable. Wikimedia originals are usually large.
- **Download sequentially**: parallel `curl & wait` in git bash silently lost files in testing (1 of 6 landed).

## Visual inspection (not optional)

Read every downloaded photo before using it. Three of six picks were wrong in the first round:

- "couplets" returned a decorative light sign reading auspicious words, not door couplets
- "dragon dance" returned a temple night panorama with no dragon
- "fireworks" returned the interior of a fireworks shop

If a photo is wrong, re-search with different keywords. Never settle.

## Compression (prevents the engine's silent image drop)

The engine silently drops any image whose base64 exceeds ~4 MB. Compress everything before rendering:

```python
from PIL import Image
im = Image.open(name)
w, h = im.size
if w > 1600:
    im = im.resize((1600, round(h * 1600 / w)), Image.LANCZOS)
im.save(name, "JPEG", quality=80, optimize=True)
```

- Keep originals in `photos/orig/`; overwrite the working copies.
- Compressed photos land at 300-600 KB, far below the limit.

## Directory convention

```
<deck>/photos/
  orig/            # untouched originals
  cover-xxx.jpg    # filename = images[].subject in the driver
  ...
```
