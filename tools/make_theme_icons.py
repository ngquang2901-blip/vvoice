"""Theme-button icons from Quang's two drawings (build/logo-src/theme-sun.png, theme-moon.png).

Writes white alpha masks to ui/theme-icons/ (CSS paints them with currentColor via mask-image), split into
layers so they can animate separately:
  sun-flames.png  sun-core.png       (flames turn around a still core)
  moon-crescent.png  moon-drips.png  (drips run down from the crescent)
Run: bin/uv.exe run --quiet --no-project --with pillow --with numpy python tools/make_theme_icons.py
"""
import os

import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "build", "logo-src")
OUT = os.path.join(ROOT, "ui", "theme-icons")
SIZE = 128


def levels(a, lo, hi):
    return np.clip((a.astype(np.float32) - lo) / (hi - lo), 0, 1)


def square_box(mask, pad):
    ys, xs = np.nonzero(mask > 0.1)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    cx, cy, half = (x0 + x1) / 2, (y0 + y1) / 2, max(x1 - x0, y1 - y0) / 2 * (1 + pad)
    return int(cx - half), int(cy - half), int(cx + half), int(cy + half)


def save(alpha, box, name):
    a = Image.fromarray((alpha * 255).astype(np.uint8), "L")
    canvas = Image.new("L", (box[2] - box[0], box[3] - box[1]), 0)
    canvas.paste(a, (-box[0], -box[1]))
    canvas = canvas.resize((SIZE, SIZE), Image.LANCZOS)
    im = Image.new("RGBA", (SIZE, SIZE), (255, 255, 255, 0))
    im.putalpha(canvas)
    im.save(os.path.join(OUT, name), optimize=True)


def morph(alpha, size, op):
    im = Image.fromarray((alpha * 255).astype(np.uint8), "L")
    return np.asarray(im.filter(ImageFilter.MinFilter(size) if op == "erode" else ImageFilter.MaxFilter(size))).astype(np.float32) / 255


os.makedirs(OUT, exist_ok=True)

# sun: black ink on white; drop the artist's watermark in the bottom-right corner
sun = np.asarray(Image.open(os.path.join(SRC, "theme-sun.png")).convert("L")).copy()
sun[780:, 500:] = 255
ink = 1 - levels(sun, 60, 200)
box = square_box(ink, 0.04)
cx, cy = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2
yy, xx = np.mgrid[: ink.shape[0], : ink.shape[1]]
r = np.hypot(xx - cx, yy - cy)
core_r = (box[2] - box[0]) / 2 * 0.52
w = np.clip((core_r - r) / 12 + 0.5, 0, 1)  # soft seam so the layers line up when still
save(ink * w, box, "sun-core.png")
save(ink * (1 - w), box, "sun-flames.png")

# moon: white ink on black; thin vertical strands = drips
moon = np.asarray(Image.open(os.path.join(SRC, "theme-moon.png")).convert("L"))
ink = levels(moon, 70, 200)
opened = morph(morph(ink, 31, "erode"), 31, "dilate")
rest = np.clip(ink - morph(opened, 25, "dilate"), 0, 1)
# keep only tall vertical strands (drips); the ragged bits along the crescent's edge stay with the crescent
tall = rest > 0.5
for _ in range(2):  # vertical erosion by 48 px, then dilation back
    k = 24
    t = tall.copy()
    for d in range(1, k + 1):
        t[d:] &= tall[:-d]
    tall = t
grown = tall.copy()
for d in range(1, 49):
    grown[:-d] |= tall[d:]
drips = rest * morph(grown.astype(np.float32), 7, "dilate")
crescent = np.clip(ink - drips, 0, 1)
box = square_box(ink, 0.04)
save(crescent, box, "moon-crescent.png")
save(drips, box, "moon-drips.png")
print("ok", box)
