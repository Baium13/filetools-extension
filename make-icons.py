#!/usr/bin/env python3
"""Generate the FileTools extension icons (16/48/128 PNG).

Motif: gold file/document glyph on the site's navy (#0b1f3a),
gold #d4a017 — same palette as filetools.duckdns.org.
Run: python3 make-icons.py   (writes into ./icons/)
"""
from PIL import Image, ImageDraw
import os

NAVY = (11, 31, 58, 255)      # #0b1f3a
GOLD = (212, 160, 23, 255)    # #d4a017
GOLD_DARK = (168, 126, 16, 255)
SS = 8  # supersampling factor for smooth edges


def draw_icon(size):
    s = size * SS
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    # Navy rounded-square background
    r = int(s * 0.20)
    d.rounded_rectangle([0, 0, s - 1, s - 1], radius=r, fill=NAVY)

    # File/document glyph (gold), centred, with a folded top-right corner
    x0, y0 = s * 0.30, s * 0.18
    x1, y1 = s * 0.70, s * 0.82
    fold = s * 0.13
    d.polygon([(x0, y0), (x1 - fold, y0), (x1, y0 + fold),
               (x1, y1), (x0, y1)], fill=GOLD)
    # Fold triangle (darker gold)
    d.polygon([(x1 - fold, y0), (x1, y0 + fold), (x1 - fold, y0 + fold)],
              fill=GOLD_DARK)
    # Text lines on the document (navy), skipped at 16px for legibility
    if size >= 48:
        lw = max(2, int(s * 0.028))
        lx0, lx1 = x0 + s * 0.07, x1 - s * 0.07
        for i, yy in enumerate((0.46, 0.58, 0.70)):
            end = lx1 if i < 2 else x0 + s * 0.26
            d.line([(lx0, s * yy), (end, s * yy)], fill=NAVY, width=lw)

    return img.resize((size, size), Image.LANCZOS)


def main():
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "icons")
    os.makedirs(out, exist_ok=True)
    for size in (16, 48, 128):
        path = os.path.join(out, f"icon{size}.png")
        draw_icon(size).save(path)
        print("wrote", path)


if __name__ == "__main__":
    main()
