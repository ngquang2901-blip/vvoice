"""VVoice app icon (window, taskbar, shortcut, installer) from build/logo-src/app-icon-star.png:
the gold four-point star held by purple hands, on a black rounded tile.

  build/icon.png (512) and build/icon.ico (16-256); small sizes (<=48) use a closer crop of the
  eye and hands, because the thin star rays vanish at that size.
  build/logo-src/app-icon-preview.png   check sheet (on light and dark backgrounds)
  ui/logo-star.png, shell/logo-star.png  the same star cut out of its black background (rail + splash logo, both themes)
Run: bin/uv.exe run --quiet --no-project --with pillow --with numpy python tools/make_app_icon.py
"""
import os

import numpy as np
from PIL import Image, ImageDraw, ImageEnhance

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = Image.open(os.path.join(ROOT, "build", "logo-src", "app-icon-star.png")).convert("RGB")
CX, CY = 368, 429                              # the star's centre (the eye)


def crop(side):
    h = side // 2
    canvas = Image.new("RGB", (side, side), (0, 0, 0))
    canvas.paste(SRC, (h - CX, h - CY))
    return canvas


FULL = crop(660)                               # whole star; the thin ray tips run off the tile edge
CLOSE = crop(470)                              # eye + hands


def tile(size):
    s = size * 4
    art = FULL if size > 48 else CLOSE
    pad = int(s * (0.03 if size > 48 else 0.0))
    a = art.resize((s - 2 * pad, s - 2 * pad), Image.LANCZOS)
    if size <= 32:
        a = ImageEnhance.Contrast(ImageEnhance.Brightness(a).enhance(1.15)).enhance(1.15)
    img = Image.new("RGB", (s, s), (0, 0, 0))
    img.paste(a, (pad, pad))
    mask = Image.new("L", (s, s), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, s - 1, s - 1], int(s * 0.22), fill=255)
    out = img.convert("RGBA")
    out.putalpha(mask)
    return out.resize((size, size), Image.LANCZOS)


tile(512).save(os.path.join(ROOT, "build", "icon.png"))
sizes = [16, 24, 32, 48, 64, 128, 256]
tile(256).save(os.path.join(ROOT, "build", "icon.ico"), sizes=[(n, n) for n in sizes], append_images=[tile(n) for n in sizes[:-1]])
sheet = Image.new("RGBA", (sum(sizes) + 10 * len(sizes), 540), (243, 243, 243, 255))
sheet.paste((32, 32, 32, 255), (0, 270, sheet.width, 540))
x = 5
for n in sizes:
    t = tile(n)
    sheet.alpha_composite(t, (x, 5)); sheet.alpha_composite(t, (x, 275)); x += n + 10
sheet.save(os.path.join(ROOT, "build", "logo-src", "app-icon-preview.png"))

# cut-out: the shapes (gold star, purple hands) stay fully opaque so the dark hands still read on the light theme;
# only the black background and the faint outer glow become transparent
art = np.asarray(crop(800)).astype(np.float32)
lum = art.max(2)
alpha = np.clip((lum - 18) / (70 - 18), 0, 1)
rgba = np.dstack([art, alpha * 255]).astype(np.uint8)
cut = Image.fromarray(rgba, "RGBA")
ys, xs = np.nonzero(alpha > 0.05)
h = max(xs.max() - 400, 400 - xs.min(), ys.max() - 400, 400 - ys.min()) + 6
cut = cut.crop((400 - h, 400 - h, 400 + h, 400 + h)).resize((256, 256), Image.LANCZOS)
for d in ("ui", "shell"):
    cut.save(os.path.join(ROOT, d, "logo-star.png"), optimize=True)
print("ok")
