#!/usr/bin/env python3
"""Export a rendered slide-deck HTML to per-slide PNGs on Windows.

Chain: headless Chromium (Edge or Chrome) full-page screenshot -> PIL slice
-> rename to the NN-slide-<tag>.png convention expected by merge-pptx.cjs
and merge-pdf.cjs.

Usage:
  python export-deck.py path/to/deck.html -n 8 [--width 1920 --height 1080]
                        [-o OUTDIR] [--tag TAG] [--browser PATH]

Requires: Pillow (pip install pillow) and a local Edge or Chrome.
"""
import argparse
import subprocess
import sys
import tempfile
from pathlib import Path

BROWSER_CANDIDATES = [
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    str(Path.home() / "AppData/Local/Google/Chrome/Application/chrome.exe"),
]


def find_browser(explicit=None):
    if explicit:
        p = Path(explicit)
        if p.is_file():
            return str(p)
        sys.exit(f"Browser not found: {explicit}")
    for cand in BROWSER_CANDIDATES:
        if Path(cand).is_file():
            return cand
    sys.exit("No Chrome/Edge found in the usual places; pass --browser PATH")


def main():
    ap = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    ap.add_argument("html", help="deck HTML file")
    ap.add_argument("-n", "--slides", type=int, required=True, help="slide count")
    ap.add_argument("--width", type=int, default=1920, help="slide width px")
    ap.add_argument("--height", type=int, default=1080, help="slide height px")
    ap.add_argument("-o", "--outdir", default=None, help="default: <html dir>/slides-png")
    ap.add_argument("--tag", default=None,
                    help="filename tag -> NN-slide-<tag>.png (default: deck file stem)")
    ap.add_argument("--browser", default=None, help="explicit chrome/edge path")
    ap.add_argument("--budget", type=int, default=20000,
                    help="virtual-time-budget ms (lets webfonts/images settle)")
    args = ap.parse_args()

    try:
        from PIL import Image
    except ImportError:
        sys.exit("Pillow missing: pip install pillow")

    html = Path(args.html).resolve()
    if not html.is_file():
        sys.exit(f"Not found: {html}")
    outdir = Path(args.outdir) if args.outdir else html.parent / "slides-png"
    outdir.mkdir(parents=True, exist_ok=True)
    tag = args.tag or html.stem

    browser = find_browser(args.browser)
    w, h, n = args.width, args.height, args.slides

    with tempfile.TemporaryDirectory() as td:
        shot = Path(td) / "full.png"
        cmd = [
            browser, "--headless=new", "--disable-gpu",
            f"--screenshot={shot}",
            f"--window-size={w},{h * n}",
            "--force-device-scale-factor=1",
            "--hide-scrollbars",
            f"--virtual-time-budget={args.budget}",
            html.as_uri(),
        ]
        subprocess.run(cmd, check=True, capture_output=True, timeout=180)
        if not shot.is_file():
            sys.exit("Headless screenshot failed (no file written).")

        im = Image.open(shot)
        W, H = im.size
        print(f"full page: {W}x{H} (expect {w}x{h * n})")
        if W != w or H != h * n:
            print(
                "WARNING: page size differs from slides x count. The deck HTML must "
                "have zero body margin/padding and no inter-slide gaps, otherwise "
                "slices drift. Check the shell-CSS replacement in the deck driver."
            )
            if H % n:
                sys.exit("Aborting: page height is not a multiple of slide count.")
        sh = H // n
        for i in range(n):
            im.crop((0, i * sh, W, (i + 1) * sh)).save(
                outdir / f"{i + 1:02d}-slide-{tag}.png"
            )
        print(f"wrote {n} slices -> {outdir}")


if __name__ == "__main__":
    main()
