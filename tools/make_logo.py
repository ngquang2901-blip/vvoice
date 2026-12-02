"""Make VVoice's logo/icon files from the broken-crown drawing (build/logo-src/crown-original.png).

    uv run --with pillow --with numpy python tools/make_logo.py

Outputs:
  ui/logo.png            white crown, transparent
  ui/logo-gold.png, shell/logo-gold.png   gilded crown (Greek theme: rail, splash; both light and dark)
  build/icon.png         512 px app icon: white crown on a black rounded tile with a light rim
  build/icon.ico         16-256 px Windows icon from the same tile
  build/logo-src/crown-black.png   black crown, transparent (light backgrounds)
"""
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "build", "logo-src", "crown-original.png")

gray = np.asarray(Image.open(SRC).convert("L")).astype(np.float32) / 255
ink = np.clip((0.93 - gray) / 0.70, 0, 1)  # white paper -> 0, black ink -> 1, keeps the stipple shading
ys, xs = np.where(ink > 0.2)
x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
ink = ink[y0:y1, x0:x1]
h, w = ink.shape
side = int(max(h, w) * 1.06)  # square canvas, a little air around the crown
sq = np.zeros((side, side), np.float32)
sq[(side - h) // 2:(side - h) // 2 + h, (side - w) // 2:(side - w) // 2 + w] = ink
alpha = Image.fromarray((sq * 255).astype(np.uint8))


def crown(color, size):
    a = alpha.resize((size, size), Image.LANCZOS)
    im = Image.new("RGBA", (size, size), color + (0,)); im.putalpha(a)
    return im


crown((255, 255, 255), 256).save(os.path.join(ROOT, "ui", "logo.png"))


def gilded(size):
    """Crown filled with a vertical gold gradient (pale gold top -> bronze bottom)."""
    a = alpha.resize((size, size), Image.LANCZOS)
    t = np.linspace(0, 1, size)[:, None, None]
    top, bot = np.array([236, 210, 140]), np.array([164, 112, 32])
    rgb = (top * (1 - t) + bot * t).repeat(size, axis=1).astype(np.uint8)
    im = Image.fromarray(rgb, "RGB").convert("RGBA"); im.putalpha(a)
    return im


for d in ("ui", "shell"):
    gilded(256).save(os.path.join(ROOT, d, "logo-gold.png"))
crown((0, 0, 0), 1024).save(os.path.join(ROOT, "build", "logo-src", "crown-black.png"))


def tile(size):
    """Black rounded square with a thin light rim and the white crown (monochrome angel theme)."""
    s = size * 4  # draw large, downscale: smooth corners
    bg = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(bg)
    r = int(s * 0.22)
    d.rounded_rectangle([0, 0, s - 1, s - 1], r, fill=(10, 10, 10, 255), outline=(220, 220, 214, 255), width=max(4, s // 64))
    pad = int(s * (0.10 if size >= 48 else 0.06))  # tiny sizes: crown as large as possible
    c = crown((245, 244, 240), s - 2 * pad)
    if size <= 32:  # thicken the fine stipple so 16/32 px stay readable
        a = c.getchannel("A").filter(ImageFilter.MaxFilter(5 if size <= 16 else 3))
        c.putalpha(a)
    bg.alpha_composite(c, (pad, pad))
    return bg.resize((size, size), Image.LANCZOS)


tile(512).save(os.path.join(ROOT, "build", "icon.png"))
sizes = [16, 24, 32, 48, 64, 128, 256]
big = tile(256)
big.save(os.path.join(ROOT, "build", "icon.ico"), sizes=[(n, n) for n in sizes], append_images=[tile(n) for n in sizes[:-1]])
# preview sheet for checking small sizes
sheet = Image.new("RGBA", (sum(sizes) + 10 * len(sizes), 270), (240, 240, 240, 255))
x = 5
for n in sizes:
    sheet.alpha_composite(tile(n), (x, 5)); x += n + 10
sheet.save(os.path.join(ROOT, "build", "logo-src", "icon-sizes-preview.png"))
print("ok", (x0, y0, x1, y1), side)
