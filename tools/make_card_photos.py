"""Resize the service-card illustrations into web-ready WebP files in img/."""
import glob
import os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "img")

# source filename prefix -> output basename
MAP = {
    "Plumber_giving_thumbs_up": "svc-drain-cleaning",
    "Plumber_inspecting_clogged_pipe": "svc-clogged-drains",
    "Plumber_clearing_sewer_line": "svc-sewer-line",
    "Plumber_rushing_toward_water_bubble": "svc-sewer-backup",
    "Plumber_fixing_leaking_pipe": "svc-leaking-pipes",
    "Plumber_tightening_pipe_joint": "svc-plumbing-repairs",
    "Plumber_running_with_wrench": "svc-emergency-plumbing",
}
# Cards show photos at 4:5; sources are 3:4, so trim a little height (centered).
RATIO = 4 / 5
WIDTHS = (480, 800)

for prefix, name in MAP.items():
    src = glob.glob(os.path.join(ROOT, "source", "illustrations", prefix + "*.jpg"))[0]
    im = Image.open(src).convert("RGB")
    w, h = im.size
    nh = round(w / RATIO)
    top = max(0, (h - nh) // 2)
    im = im.crop((0, top, w, top + nh))
    for tw in WIDTHS:
        out = os.path.join(OUT, f"{name}-{tw}.webp")
        im.resize((tw, round(tw / RATIO)), Image.LANCZOS).save(out, "WEBP", quality=80, method=6)
        print(out, os.path.getsize(out) // 1024, "KB")
