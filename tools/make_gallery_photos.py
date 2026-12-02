"""Turn the real job-site photos (img/IMG_*.JPG) into square, web-ready WebP files.

Run:  python3 tools/make_gallery_photos.py
Output: img/work-<n>-480.webp, -800.webp (and -1200.webp for the featured tile).
Edit PHOTOS to change which photos appear and where each crop is centred.
"""
import os
from PIL import Image, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = os.path.join(ROOT, "img")                      # output
SRC = os.path.join(ROOT, "source", "photos")         # original photos (not deployed)

# (name, source file, focus_x, focus_y): focus is the crop centre, 0..1
PHOTOS = [
    ("work-1", "IMG_2246.JPG", 0.50, 0.50),   # featured: excavator on a front lawn
    ("work-2", "IMG_2241.JPG", 0.50, 0.30),   # plumber in the trench
    ("work-3", "IMG_2249.JPG", 0.50, 0.50),   # green pipe in gravel
    ("work-4", "IMG_2250.JPG", 0.50, 0.55),   # cleanout below basement floor
    ("work-5", "IMG_2252.JPG", 0.50, 0.55),   # finished cleanout in concrete
    ("work-6", "IMG_2253.JPG", 0.42, 0.50),   # open trench along the street
    ("work-7", "IMG_2247.JPG", 0.50, 0.55),   # pipe coupling
    ("work-8", "IMG_2251.JPG", 0.50, 0.55),   # pipe set in a pit
    ("work-9", "IMG_2248.JPG", 0.50, 0.55),   # prepared site
]

# Full gallery page (gallery.html): every photo, original aspect ratio.
# gal-<n>-600.webp = thumbnail (long side 600), gal-<n>-1600.webp = full view (long side 1600).
ALL = sorted(f for f in os.listdir(SRC) if f.startswith("IMG_") and f.upper().endswith(".JPG"))
for i, fn in enumerate(ALL, 1):
    im = ImageOps.exif_transpose(Image.open(os.path.join(SRC, fn))).convert("RGB")
    for side in (600, 1600):
        c = im.copy()
        c.thumbnail((side, side), Image.LANCZOS)
        out = os.path.join(IMG, f"gal-{i:02d}-{side}.webp")
        c.save(out, "WEBP", quality=78, method=6)
        print(out, c.size, os.path.getsize(out) // 1024, "KB")


# "Areas we serve" cards (4:3 landscape): area-<city>-700.webp / -1200.webp
AREAS = [("area-mississauga", "IMG_2245.JPG"), ("area-etobicoke", "IMG_2253.JPG")]  # NOTE: area-etobicoke-*.webp now come from img/The_Queensway_–_Humber_Bay_2024.jpg (centre-cropped 4:3); don't re-run for this entry
for name, fn in AREAS:
    im = ImageOps.exif_transpose(Image.open(os.path.join(SRC, fn))).convert("RGB")
    for tw in (700, 1200):
        out = os.path.join(IMG, f"{name}-{tw}.webp")
        im.resize((tw, round(tw * 3 / 4)), Image.LANCZOS).save(out, "WEBP", quality=78, method=6)
        print(out, os.path.getsize(out) // 1024, "KB")

WIDTHS = {"work-1": (480, 800, 1200)}
DEFAULT_WIDTHS = (480, 800)

for name, fn, fx, fy in PHOTOS:
    im = ImageOps.exif_transpose(Image.open(os.path.join(SRC, fn))).convert("RGB")
    w, h = im.size
    s = min(w, h)
    left = round(min(max(fx * w - s / 2, 0), w - s))
    top = round(min(max(fy * h - s / 2, 0), h - s))
    sq = im.crop((left, top, left + s, top + s))
    for tw in WIDTHS.get(name, DEFAULT_WIDTHS):
        out = os.path.join(IMG, f"{name}-{tw}.webp")
        sq.resize((tw, tw), Image.LANCZOS).save(out, "WEBP", quality=78, method=6)
        print(out, os.path.getsize(out) // 1024, "KB")
