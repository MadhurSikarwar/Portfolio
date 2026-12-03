"""Build the surprise (Game of Thrones) theme's scenery from real photographs.

Every picture is a photo of a place the show was filmed, taken from Wikimedia
Commons under a Creative Commons licence. The licences require a credit, which
the site prints in its footer while the theme is on (see index.html), and this
script writes the same details to assets/img/got/CREDITS.md.

    night hero   Dunluce Castle at sunset, Northern Ireland  (the Iron Islands)
    day hero     Dunluce Castle on a cloudy day             (the Iron Islands)
    ice band     Svinafellsjokull glacier, Iceland       (beyond the Wall)
    road band    The Dark Hedges, Northern Ireland       (the Kingsroad)
    hall         Doune Castle, Scotland: the carved seat (Winterfell)
    armory       Doune Castle, the vaulted kitchen       (Winterfell)
    chronicle    Doune Castle, the stair to the hall     (Winterfell)
    map          Ballintoy Harbour, Northern Ireland     (Pyke)
    herald       Tollymore Forest, Northern Ireland      (the Haunted Forest)

usage (needs Pillow):  python tools/got_photos.py DOWNLOAD_DIR assets/img/got
The originals are fetched into DOWNLOAD_DIR (kept out of the repo) and reused.
"""
import json
import os
import re
import sys
import urllib.parse
import urllib.request

from PIL import Image, ImageFilter

SRC_DIR, OUT_DIR = sys.argv[1], sys.argv[2]
UA = {"User-Agent": "portfolio-scenery-fetch/1.0 (personal static site)"}

# name: (Commons file, crop as fractions (left, top, right, bottom), portrait focus x or None, place)
PHOTOS = {
    "dunluce-dusk": ("Dunluce Castle sunset 2 (149849950).jpg", (0, .06, 1, 1), .14,
                     "Dunluce Castle at sunset, Northern Ireland"),
    "dunluce-day": ("Dunluce Castle on a cloudy day.jpg", (0, .18, 1, 1), .52, "Dunluce Castle, Northern Ireland"),
    "glacier": ("Svínafellsjökull 01.jpg", (.08, .1, .92, .9), None, "Svínafellsjökull, Iceland"),
    "dark-hedges": ("Dark Hedges near Armoy, Co Antrim.jpg", (.13, 0, .87, 1), None, "The Dark Hedges, Northern Ireland"),
    "doune-hall": ("DOUNE CASTLE An intricately carved seat in the Great Hall.JPG", (.13, .07, .9, .93), None,
                   "Doune Castle, the Great Hall, Scotland"),
    "doune-vault": ("DOUNE CASTLE The kitchen.JPG", (0, 0, 1, 1), None, "Doune Castle, the kitchen vault, Scotland"),
    "doune-stair": ("DOUNE CASTLE Stairway to the Great Hall.JPG", (0, 0, 1, 1), None,
                    "Doune Castle, the stair to the hall, Scotland"),
    "ballintoy": ("Ballintoy Harbour (50338259477).jpg", (0, .08, 1, .96), None, "Ballintoy Harbour, Northern Ireland"),
    "tollymore": ("Track in Tollymore Forest Park - geograph.org.uk - 6360658.jpg", (0, 0, 1, .94), None,
                  "Tollymore Forest Park, Northern Ireland"),
}
WEBP_Q, JPEG_Q = 70, 80
# Grass and stonework cost the most bytes; the backdrops sit under a dark overlay anyway.
QUALITY = {"dunluce-day": (64, 76), "dark-hedges": (62, 74), "doune": (50, 64), "ballintoy": (58, 70),
           "tollymore": (38, 50)}
# Walls and bare branches are all fine detail, and are shown dimmed: they need fewer pixels.
BAND_WIDTH = {"doune-hall": 1600, "doune-vault": 1600, "doune-stair": 1600, "ballintoy": 1600, "tollymore": 1280}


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
        "license": md["LicenseShortName"]["value"], "license_url": md.get("LicenseUrl", {}).get("value", ""),
    }


def original(name, info):
    ext = os.path.splitext(urllib.parse.urlsplit(info["file"]).path)[1].lower()  # the URL carries a query string
    path = os.path.join(SRC_DIR, name + ext)
    if not os.path.exists(path):
        with urllib.request.urlopen(urllib.request.Request(info["file"], headers=UA), timeout=180) as r, \
                open(path, "wb") as f:
            f.write(r.read())
    im = Image.open(path).convert("RGB")
    assert im.size == (info["width"], info["height"]), (im.size, info)
    return im


def shrink(im, width):
    """Lanczos downscale. Camera photos are already sharp (unlike game renders), so no unsharp mask."""
    return im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)


def save(im, name, jpeg=False):
    path = os.path.join(OUT_DIR, name)
    webp_q, jpeg_q = next((q for key, q in QUALITY.items() if name.startswith(key)), (WEBP_Q, JPEG_Q))
    im.save(path + ".webp", "WEBP", quality=webp_q, method=6)
    sizes = [f"{name}.webp {os.path.getsize(path + '.webp') // 1024} KB"]
    if jpeg:
        im.save(path + ".jpg", "JPEG", quality=jpeg_q, optimize=True, progressive=True)
        sizes.append(f".jpg {os.path.getsize(path + '.jpg') // 1024} KB")
    print(f"{im.size[0]}x{im.size[1]}  " + ", ".join(sizes))


os.makedirs(SRC_DIR, exist_ok=True)
os.makedirs(OUT_DIR, exist_ok=True)
credits = []
for name, (title, frac, focus, place) in PHOTOS.items():
    info = commons(title)
    # A 3x3 median at full size takes out sensor grain (long night exposures are full of it)
    # while staying well under one output pixel, so detail survives the downscale.
    im = original(name, info).filter(ImageFilter.MedianFilter(3))
    w, h = im.size
    im = im.crop((round(frac[0] * w), round(frac[1] * h), round(frac[2] * w), round(frac[3] * h)))
    if focus is None:  # band behind a section: one landscape image
        save(shrink(im, BAND_WIDTH.get(name, 1920)), name, jpeg=True)
    else:  # hero: 16:9 tiers plus a 9:16 phone crop around the focus point
        im = im.crop((0, 0, im.width, min(im.height, round(im.width * 9 / 16))))
        save(shrink(im, 2880), f"{name}-2880")
        save(shrink(im, 1920), f"{name}-1920", jpeg=True)
        pw = round(im.height * 9 / 16)
        left = min(max(0, round(im.width * focus - pw / 2)), im.width - pw)
        save(shrink(im.crop((left, 0, left + pw, im.height)), 1080), f"{name}-portrait")
    credits.append(f"- **{place}**: [{title}]({info['page']}) by {info['author']}, "
                   f"[{info['license']}]({info['license_url']}). Cropped, smoothed and resized.")

with open(os.path.join(OUT_DIR, "CREDITS.md"), "w", encoding="utf-8", newline="\n") as f:
    f.write("# Photo credits (surprise theme)\n\nReal photographs of Game of Thrones filming locations, "
            "from Wikimedia Commons. Changes: cropped, smoothed and resized by tools/got_photos.py.\n\n"
            + "\n".join(credits) + "\n"
            "\n## Art\n\n- **raven.svg**: drawn for this site.\n")
print("\n".join(credits))
