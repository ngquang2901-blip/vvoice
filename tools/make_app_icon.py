"""VVoice app icon + in-app logo from build/logo-src/app-icon-eyestar.png (eight-point ink star with a swirling eye).
(The earlier star-with-hands icon came from app-icon-star.png; see git history for its script.)

  build/icon.png (512), build/icon.ico (16-256)   the drawing on its paper, rounded tile; <=48 px uses a closer crop
                                                  (eye + star body) because the hair-thin rays vanish at that size
  ui/logo-eye/*.png, shell/logo-eye/*.png         white alpha masks (CSS paints them in the text colour) in layers for
                                                  the always-on "radiating" animation: rays, body, pupil (turns), full (echo)
  ui/logo-eye/tile-64.png                         favicon
  build/logo-src/app-icon-preview.png             check sheet
Run: bin/uv.exe run --quiet --no-project --with pillow --with numpy python tools/make_app_icon.py
"""
import os

import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = Image.open(os.path.join(ROOT, "build", "logo-src", "app-icon-eyestar.png")).convert("RGB")
CX, CY = 600, 588          # star centre
PX, PY, PR = 600, 568, 70  # pupil (swirl) disc


def crop(img, side, cx=CX, cy=CY):
    h = side // 2
    return img.crop((cx - h, cy - h, cx + h, cy + h))


# ---------- app icon (static: Windows can't animate it) ----------
def tile(size):
    s = size * 4
    art = crop(SRC, 980 if size > 48 else 560).resize((s, s), Image.LANCZOS)
    if size <= 48:
        art = ImageEnhance.Contrast(art).enhance(1.35)
    mask = Image.new("L", (s, s), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, s - 1, s - 1], int(s * 0.22), fill=255)
    out = art.convert("RGBA")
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

# ---------- in-app logo layers ----------
g = np.asarray(SRC.convert("L").filter(ImageFilter.MedianFilter(5))).astype(np.float32)  # median: drop the paper grain
# paper brightness varies (vignette): compare each pixel with the local paper level
paper = np.asarray(Image.fromarray(g.astype(np.uint8)).filter(ImageFilter.MaxFilter(41)).filter(ImageFilter.GaussianBlur(30))).astype(np.float32)
ink = np.clip((paper - g - 38) / 95, 0, 1)
yy, xx = np.mgrid[: g.shape[0], : g.shape[1]]
r = np.hypot(xx - CX, yy - CY)
SIDE, OUTPX = 780, 256   # tight crop: the eye + star body fill the logo; rays taper off before the edge
ink *= np.clip((SIDE / 2 - 8 - r) / 90, 0, 1)
# thin rays get lost at 64 px: thicken them a little, more towards the tips
thick = np.asarray(Image.fromarray((ink * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9))).astype(np.float32) / 255
ink = np.maximum(ink, thick * np.clip((r - 160) / 120, 0, 1))
ink = ink ** 0.55          # grey strokes -> solid ink, so the shape reads at 72 px
rp = np.hypot(xx - PX, yy - PY)
pupil_w = np.clip((PR - rp) / 4 + 0.5, 0, 1)
body_w = np.clip((300 - r) / 60, 0, 1) * (1 - pupil_w)      # eye + star body
rays_w = 1 - np.maximum(body_w, pupil_w)



def as_mask(alpha):
    im = Image.new("RGBA", alpha.size, (255, 255, 255, 0))
    im.putalpha(alpha)
    return im


def save(im, name):
    for d in ("ui", "shell"):
        os.makedirs(os.path.join(ROOT, d, "logo-eye"), exist_ok=True)
        im.save(os.path.join(ROOT, d, "logo-eye", name), optimize=True)


def L(a):
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8), "L")


for name, a in (("full.png", ink), ("rays.png", ink * rays_w), ("body.png", ink * body_w)):
    save(as_mask(crop(L(a), SIDE).resize((OUTPX, OUTPX), Image.LANCZOS)), name)
# the pupil turns around its own centre: re-centre it in its own square
pside = 180
save(as_mask(crop(L(ink * pupil_w), pside, PX, PY).resize((64, 64), Image.LANCZOS)), "pupil.png")
tile(64).save(os.path.join(ROOT, "ui", "logo-eye", "tile-64.png"))
# pupil placement inside the logo box, as fractions (used by app.css / splash.html)
print("ok pupil left %.2f%% top %.2f%% size %.2f%%" % (100 * (PX - CX + SIDE / 2 - pside / 2) / SIDE, 100 * (PY - CY + SIDE / 2 - pside / 2) / SIDE, 100 * pside / SIDE))
