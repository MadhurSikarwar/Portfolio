"""Turn raw screenshots of the projects into the photographs pinned to the site.

Every input is a capture of the real software; this script only crops and
resizes. Nothing is retouched, filtered or drawn on, so the interfaces stay
recognisable. Where each one came from is written to
assets/img/projects/CREDITS.md.

usage (needs Pillow):
    python tools/project_shots.py RAW_DIR LATTICELOCK_SHOTS_DIR

RAW_DIR holds raw-resq-2.png, raw-findia-dash2.png, raw-swaralaya3.png and
raw-kraken-w3.png; LATTICELOCK_SHOTS_DIR holds console-overview.png and
console-audit-log.png.
"""
import os
import sys

from PIL import Image

RAW, LATTICE = sys.argv[1], sys.argv[2]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "img", "projects")
RATIO = 16 / 10
WIDTHS = (640, 1280)

# name: (folder, file, crop box in source pixels, note for the credits file)
SHOTS = {
    "latticelock": (LATTICE, "console-overview.png", (0, 0, 2160, 1350),
                    "LatticeLock console, overview page, local bridge with synthetic data (2 Dec 2026)."),
    "latticelock-audit": (LATTICE, "console-audit-log.png", (0, 0, 2160, 1350),
                          "LatticeLock console, audit log, same synthetic run (2 Dec 2026)."),
    "resqmesh": (RAW, "raw-resq-2.png", (0, 0, 1434, 896),
                 "ResQMesh dashboard run locally in simulation mode, no hardware attached (3 Dec 2026)."),
    "findia": (RAW, "raw-findia-dash2.png", (0, 0, 1270, 794),
               "fIndia AI run locally from the repository, live Infosys data (3 Dec 2026). Not investment advice."),
    "swaralaya": (RAW, "raw-swaralaya3.png", (0, 0, 1264, 790),
                  "Swaralaya's deployed lehra player with a raag selected (3 Dec 2026)."),
    "kraken": (RAW, "raw-kraken-w3.png", (64, 40, 1216, 760),
               "Kraken: Dead Signal, title screen of the deployed build as a guest (3 Dec 2026)."),
}

os.makedirs(OUT, exist_ok=True)
credits = []
for name, (folder, filename, box, note) in SHOTS.items():
    im = Image.open(os.path.join(folder, filename)).convert("RGB").crop(box)
    for width in WIDTHS:
        small = im.resize((width, round(width / RATIO)), Image.LANCZOS)
        base = os.path.join(OUT, f"{name}-{width}")
        small.save(base + ".webp", "WEBP", quality=80, method=6)
        if width == WIDTHS[0]:  # fallback for browsers without WebP
            small.save(base + ".jpg", "JPEG", quality=82, optimize=True, progressive=True)
        print(f"{name}-{width}: {os.path.getsize(base + '.webp') // 1024} KB")
    credits.append(f"- **{name}**: {note}")

with open(os.path.join(OUT, "CREDITS.md"), "w", encoding="utf-8", newline="\n") as f:
    f.write("# Project photographs\n\nCaptures of the real software, cropped and resized by "
            "tools/project_shots.py.\n\n" + "\n".join(credits) + "\n")
