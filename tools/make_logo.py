"""Make VVoice's logo/icon files from the eye drawing (build/logo-src/eye-original.png).

    bin/uv.exe run --no-project --with pillow --with numpy python tools/make_logo.py

Outputs:
  ui/logo-dark.png, shell/logo-dark.png   black ink, transparent (light "Angel" theme)
  ui/logo.png, shell/logo.png             white ink, transparent (dark "Fallen angel" theme)
  build/icon.png, build/icon.ico          app icon: ink drawing on an off-white rounded tile;
                                          <=64 px use a close crop of the eye so it stays readable
  build/logo-src/icon-sizes-preview.png   check sheet
"""
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "build", "logo-src", "eye-original.png")

gray = np.asarray(Image.open(SRC).convert("L")).astype(np.float32) / 255
ink_full = np.clip((0.92 - gray) / 0.72, 0, 1)  # white paper -> 0, black ink -> 1, keeps the hatching


def square(ink, box=None):
    if box is None:
        ys, xs = np.where(ink > 0.2); box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
    x0, y0, x1, y1 = box
    ink = ink[y0:y1, x0:x1]; h, w = ink.shape
    side = int(max(h, w) * 1.04)
    sq = np.zeros((side, side), np.float32)
    sq[(side - h) // 2:(side - h) // 2 + h, (side - w) // 2:(side - w) // 2 + w] = ink
    return Image.fromarray((sq * 255).astype(np.uint8))


ALPHA = square(ink_full)                          # whole drawing: eye + thorned rays
EYE = square(ink_full, (228, 400, 540, 580))      # close crop of the eye for small icons


def mark(color, size, alpha=ALPHA, thicken=0):
    a = alpha.resize((size, size), Image.LANCZOS)
    if thicken: a = a.filter(ImageFilter.MaxFilter(thicken))
    im = Image.new("RGBA", (size, size), color + (0,)); im.putalpha(a)
    return im


for d in ("ui", "shell"):
    # drawn at 2x the ~64 px display size with the hairlines thickened, or the hatching vanishes when shown small
    mark((12, 12, 12), 136, thicken=3).save(os.path.join(ROOT, d, "logo-dark.png"))
    mark((241, 240, 236), 136, thicken=3).save(os.path.join(ROOT, d, "logo.png"))
mark((12, 12, 12), 512).save(os.path.join(ROOT, "build", "logo-src", "eye-black-512.png"))


def tile(size):
    s = size * 4
    bg = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    ImageDraw.Draw(bg).rounded_rectangle([0, 0, s - 1, s - 1], int(s * 0.22), fill=(246, 245, 241, 255), outline=(40, 40, 40, 255), width=max(4, s // 64))
    small = size <= 64
    pad = int(s * (0.05 if small else 0.08))
    c = mark((12, 12, 12), s - 2 * pad, EYE if small else ALPHA, thicken=(3 if size <= 32 else 0) if small else (3 if size <= 128 else 0))
    bg.alpha_composite(c, (pad, pad))
    return bg.resize((size, size), Image.LANCZOS)


tile(512).save(os.path.join(ROOT, "build", "icon.png"))
sizes = [16, 24, 32, 48, 64, 128, 256]
tile(256).save(os.path.join(ROOT, "build", "icon.ico"), sizes=[(n, n) for n in sizes], append_images=[tile(n) for n in sizes[:-1]])
sheet = Image.new("RGBA", (sum(sizes) + 10 * len(sizes), 270), (200, 200, 200, 255))
x = 5
for n in sizes:
    sheet.alpha_composite(tile(n), (x, 5)); x += n + 10
sheet.save(os.path.join(ROOT, "build", "logo-src", "icon-sizes-preview.png"))
print("ok", ALPHA.size, EYE.size)
