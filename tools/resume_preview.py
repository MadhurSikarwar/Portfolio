"""Publish a resume PDF on the site: copy it into docs/ and render its preview images.

    python tools/resume_preview.py path/to/resume.pdf

Writes docs/Madhur_Sikarwar_Resume.pdf (the Download button), docs/resume-page.*
(the Preview dialog, sharp on high-density screens) and docs/resume-thumb.* (the
sheet shown in the "Papers on file" section). docs/ sits outside /assets/, so a new
version is picked up at once instead of after the week-long asset cache.

Needs PyMuPDF and Pillow. Renders only the first page; the resume is one page.
"""
import io
import os
import shutil
import sys

import pymupdf
from PIL import Image

SRC = sys.argv[1]
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
DOCS = os.path.join(ROOT, "docs")
os.makedirs(DOCS, exist_ok=True)

doc = pymupdf.open(SRC)
if doc.page_count != 1:
    print(f"note: {doc.page_count} pages; only the first is previewed")
shutil.copyfile(SRC, os.path.join(DOCS, "Madhur_Sikarwar_Resume.pdf"))

# The resume is black text on white, so lossless grayscale is both sharper and
# smaller than a photo codec (about 150 KB against 400 KB for lossy WebP).
page = doc[0]
for name, width in (("resume-page", 1700), ("resume-thumb", 760)):
    zoom = width / page.rect.width
    pix = page.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom), alpha=False)
    im = Image.open(io.BytesIO(pix.tobytes("png"))).convert("L")
    base = os.path.join(DOCS, name)
    im.save(base + ".webp", "WEBP", lossless=True, method=6)
    im.quantize(16).save(base + ".png", optimize=True)  # fallback for browsers without WebP
    print(f"{name}: {im.size[0]}x{im.size[1]}, webp {os.path.getsize(base + '.webp') // 1024} KB, "
          f"png {os.path.getsize(base + '.png') // 1024} KB")
print("pdf:", os.path.getsize(os.path.join(DOCS, "Madhur_Sikarwar_Resume.pdf")) // 1024, "KB")
