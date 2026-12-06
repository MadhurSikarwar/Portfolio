"""Build the bounty board's wall textures from real photographs.

    board-planks     weathered shed planks  (the frontier theme)
    board-cedar      charred cedar boards   (the Tsushima theme, css/themes/ghost.css)
    satchel-leather  worn leather           (the frontier theme's satchel)

All are photos from Wikimedia Commons; assets/img/textures/CREDITS.md credits
them. Each output is the cropped photo stacked on its own mirror image, so
it repeats down the board without a visible seam on tall (phone) layouts, while on
desktop one copy already covers the board.

usage (needs Pillow):  python tools/textures.py DOWNLOAD_DIR assets/img/textures
The originals are fetched into DOWNLOAD_DIR (kept out of the repo) and reused.
"""
import json
import os
import re
import sys
import urllib.parse
import urllib.request

from PIL import Image, ImageEnhance, ImageOps

SRC_DIR, OUT_DIR = sys.argv[1], sys.argv[2]
UA = {"User-Agent": "portfolio-scenery-fetch/1.0 (personal static site)"}

WIDTH = 1200
TILE_RATIO = 1.30  # width / height of one copy: on a 1104px-wide board one copy is ~920px, taller than the board

# name: (Commons file, crop as fractions (left, top, right), colour, brightness, contrast, webp/jpeg quality)
# The crop height follows from TILE_RATIO. colour < 1 drains the photo towards grey; the stone
# was shot in Greek midday sun, so it is dimmed and flattened to sit behind the cards like a northern wall.
TEXTURES = {
    "board-planks": ("Planks on a shed in Holma marina.jpg", (0, 0, .62), .9, .8, 1, (62, 72)),
    # Charred cedar (yakisugi), the wall of the quest board in the Tsushima theme
    "board-cedar": ("Exemple shou-sugi-ban.jpg", (0, 0, 1), .55, .72, 1.05, (40, 52)),
    # Worn saddle leather for the satchel
    "satchel-leather": ("Free dirty distressed scratched leather texture for layers creative commons (3005071597).jpg",
                        (0, .1, 1), 1.1, .62, 1.1, (48, 60)),
}


def commons(title):
    q = urllib.parse.urlencode({"action": "query", "titles": "File:" + title, "prop": "imageinfo", "format": "json",
                                "iiprop": "url|size|extmetadata",
                                "iiextmetadatafilter": "Artist|LicenseShortName|LicenseUrl"})
    with urllib.request.urlopen(urllib.request.Request("https://commons.wikimedia.org/w/api.php?" + q, headers=UA),
                                timeout=30) as r:
        page = next(iter(json.load(r)["query"]["pages"].values()))
    ii = page["imageinfo"][0]
    md = ii["extmetadata"]
    return {
        "file": ii["url"], "page": ii["descriptionurl"], "width": ii["width"], "height": ii["height"],
        "author": re.sub(r"\s+", " ", re.sub("<[^>]+>", "", md["Artist"]["value"])).strip(),
        "license": md["LicenseShortName"]["value"],
    }


def original(name, info):
    ext = os.path.splitext(urllib.parse.urlsplit(info["file"]).path)[1].lower()
    path = os.path.join(SRC_DIR, name + ext)
    if not os.path.exists(path):
        with urllib.request.urlopen(urllib.request.Request(info["file"], headers=UA), timeout=180) as r, \
                open(path, "wb") as f:
            f.write(r.read())
    im = Image.open(path).convert("RGB")
    assert im.size == (info["width"], info["height"]), (im.size, info)
    return im


os.makedirs(SRC_DIR, exist_ok=True)
os.makedirs(OUT_DIR, exist_ok=True)
credits = []
for name, (title, (left, top, right), colour, brightness, contrast, (webp_q, jpeg_q)) in TEXTURES.items():
    info = commons(title)
    im = original(name, info)
    w, h = im.size
    box_w = round((right - left) * w)
    box_h = round(box_w / TILE_RATIO)
    y0 = round(top * h)
    assert y0 + box_h <= h, f"{name}: crop runs off the bottom"
    im = im.crop((round(left * w), y0, round(left * w) + box_w, y0 + box_h))
    im = im.resize((WIDTH, round(WIDTH / TILE_RATIO)), Image.LANCZOS)
    im = ImageEnhance.Color(im).enhance(colour)
    im = ImageEnhance.Contrast(im).enhance(contrast)
    im = ImageEnhance.Brightness(im).enhance(brightness)
    tile = Image.new("RGB", (im.width, im.height * 2))
    tile.paste(im, (0, 0))
    tile.paste(ImageOps.flip(im), (0, im.height))
    path = os.path.join(OUT_DIR, name)
    tile.save(path + ".webp", "WEBP", quality=webp_q, method=6)
    tile.save(path + ".jpg", "JPEG", quality=jpeg_q, optimize=True, progressive=True)
    print(f"{tile.size[0]}x{tile.size[1]}  {name}.webp {os.path.getsize(path + '.webp') // 1024} KB, "
          f".jpg {os.path.getsize(path + '.jpg') // 1024} KB")
    credits.append(f"- **{name}**: [{title}]({info['page']}) by {info['author']}, {info['license']}. "
                   "Cropped, toned, resized and mirrored into a repeating tile.")

with open(os.path.join(OUT_DIR, "CREDITS.md"), "w", encoding="utf-8", newline="\n") as f:
    f.write("# Texture credits\n\nReal photographs from Wikimedia Commons, built by tools/textures.py.\n\n"
            + "\n".join(credits) + "\n")
print("\n".join(credits))
