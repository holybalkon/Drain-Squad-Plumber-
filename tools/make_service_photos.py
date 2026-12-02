"""Turn the stock photos in img/<Service folder>/ into square, web-ready WebP files.

Run:  python tools/make_service_photos.py
Output: img/svc/<page-slug>-<n>-600.webp and -1200.webp, plus tools/service_photos.json
(alt text + file names used when adding the photo sections to the service pages).
"""
import json
import os
import re
from PIL import Image, ImageOps

Image.MAX_IMAGE_PIXELS = None
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = os.path.join(ROOT, "img")
OUT = os.path.join(IMG, "svc")

# page slug -> source folder inside img/
FOLDERS = {
    "clogged-drains": "Clogged drains",
    "drain-cleaning": "drain cleaning",
    "emergency-plumbing": "Emergency plumbing",
    "leak-detection": "Leaking pipes",
    "plumbing-repairs": "Plumbing repairs",
    "sewer-backup": "Sewer backup",
    "sewer-line": "Sewer line services",
}

os.makedirs(OUT, exist_ok=True)
manifest = {}
for slug, folder in FOLDERS.items():
    src = os.path.join(IMG, folder)
    files = sorted(f for f in os.listdir(src) if f.lower().endswith((".jpg", ".jpeg")))
    items = []
    for i, fn in enumerate(files, 1):
        im = ImageOps.exif_transpose(Image.open(os.path.join(src, fn))).convert("RGB")
        w, h = im.size
        s = min(w, h)
        sq = im.crop(((w - s) // 2, (h - s) // 2, (w - s) // 2 + s, (h - s) // 2 + s))
        for side in (600, 1200):
            out = os.path.join(OUT, f"{slug}-{i}-{side}.webp")
            sq.resize((side, side), Image.LANCZOS).save(out, "WEBP", quality=76, method=6)
            print(out, os.path.getsize(out) // 1024, "KB")
        # alt text from the descriptive file name
        base = os.path.splitext(fn)[0]
        base = re.sub(r"-\d{4}-\d{2}-\d{2}-\d{2}-\d{2}-\d{2}-utc$", "", base)
        alt = base.replace("-", " ").strip()
        alt = alt[0].upper() + alt[1:]
        items.append({"n": i, "alt": alt})
    manifest[slug] = items

with open(os.path.join(ROOT, "tools", "service_photos.json"), "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=1, ensure_ascii=False)
