"""Build the frontier theme's section backdrops from real photographs of the West.

RDR2's Steam page has only five screenshots, so the sections the game shots
can't cover get real places instead: an old tack room, the Bodie ghost town
in California, and the barns on Mormon Row under the Tetons. All are from
Wikimedia Commons; the licences need a credit, which the footer prints and this
script writes to assets/img/frontier/CREDITS.md.

usage (needs Pillow):  python tools/frontier_photos.py DOWNLOAD_DIR assets/img/frontier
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

# name: (Commons file, crop as fractions (left, top, right, bottom), place)
PHOTOS = {
    "tack-room": ("Tack room at Stephens Creek Corral (48015841306).jpg", (0, .08, 1, .92),
                  "Tack room at Stephens Creek Corral, Yellowstone"),
    "bodie-storm": ("Bodie Ghost Town Storm.jpg", (0, 0, 1, 1), "A storm over Bodie, California"),
    "bodie-town": ("Bodie Ghost town California.JPG", (0, 0, 1, .9), "Bodie ghost town, California"),
    "teton-barns": ("Sunrise, Mormon Row barns, Grand Teton National Park.jpg", (0, .12, 1, .82),
                    "Mormon Row at sunrise, Grand Teton National Park"),
}
WIDTH, QUALITY = 1920, 62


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
        # "Name (talk · contribs), [1]" on user uploads: keep the name
        "author": re.sub(r"\s*\(talk[^)]*\)|,?\s*\[\d+\]", "",
                         re.sub(r"\s+", " ", re.sub("<[^>]+>", "", md["Artist"]["value"]))).strip(),
        "license": md["LicenseShortName"]["value"], "license_url": md.get("LicenseUrl", {}).get("value", ""),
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
for name, (title, frac, place) in PHOTOS.items():
    info = commons(title)
    im = original(name, info).filter(ImageFilter.MedianFilter(3))  # takes out sensor grain, well under a pixel
    w, h = im.size
    im = im.crop((round(frac[0] * w), round(frac[1] * h), round(frac[2] * w), round(frac[3] * h)))
    width = min(WIDTH, im.width)
    im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    path = os.path.join(OUT_DIR, name + ".webp")
    im.save(path, "WEBP", quality=QUALITY, method=6)
    print(f"{im.size[0]}x{im.size[1]}  {name}.webp {os.path.getsize(path) // 1024} KB")
    licence = f"[{info['license']}]({info['license_url']})" if info["license_url"] else info["license"]
    credits.append(f"- **{place}**: [{title}]({info['page']}) by {info['author']}, {licence}. "
                   "Cropped, smoothed and resized.")

with open(os.path.join(OUT_DIR, "CREDITS.md"), "w", encoding="utf-8", newline="\n") as f:
    f.write("# Photo credits (frontier theme)\n\nReal photographs of the American West from Wikimedia Commons. "
            "Changes: cropped, smoothed and resized by tools/frontier_photos.py. The -night versions of the "
            "Bodie town and Mormon Row photographs (bodie-town-night.webp, teton-barns-night.webp) are further "
            "changed: darkened and recoloured to moonlight by tools/day_for_night.py.\n\n"
            + "\n".join(credits) + "\n")
print("\n".join(credits))
