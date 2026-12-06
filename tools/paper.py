"""Build the paper every card, poster and letter is printed on.

    paper-aged   the frontier's posters: a real sheet of old paper, stains,
                 fold and all, toned to the site's parchment colour
    paper-washi  the Tsushima theme's sheets: the same sheet's grain, bleached
                 to a cool cream, with long mulberry (kozo) fibres laid in

The source is "Old paper7.jpg" on Wikimedia Commons (public domain). The fibres
are drawn here with a fixed seed, so a rebuild gives the same picture.

usage (needs Pillow):  python tools/paper.py DOWNLOAD_DIR assets/img/textures
"""
import json
import math
import os
import random
import sys
import urllib.parse
import urllib.request

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageOps

SRC_DIR, OUT_DIR = sys.argv[1], sys.argv[2]
UA = {"User-Agent": "portfolio-scenery-fetch/1.0 (personal static site)"}
TITLE = "Old paper7.jpg"
SIZE = (1100, 1400)


def fetch():
    q = urllib.parse.urlencode({"action": "query", "titles": "File:" + TITLE, "prop": "imageinfo",
                                "iiprop": "url|extmetadata", "iiextmetadatafilter": "LicenseShortName",
                                "format": "json"})
    with urllib.request.urlopen(urllib.request.Request("https://commons.wikimedia.org/w/api.php?" + q, headers=UA),
                                timeout=30) as r:
        ii = next(iter(json.load(r)["query"]["pages"].values()))["imageinfo"][0]
    print(TITLE, ii["extmetadata"]["LicenseShortName"]["value"], ii["descriptionurl"])
    path = os.path.join(SRC_DIR, "old-paper7.jpg")
    if not os.path.exists(path):
        with urllib.request.urlopen(urllib.request.Request(ii["url"], headers=UA), timeout=180) as r, \
                open(path, "wb") as f:
            f.write(r.read())
    return Image.open(path).convert("RGB")


def tone(im, target):
    """Shift each channel so the sheet's average lands on `target`, keeping its stains and grain."""
    stat = [sum(i * n for i, n in enumerate(ch)) / sum(ch) for ch in
            (im.histogram()[0:256], im.histogram()[256:512], im.histogram()[512:768])]
    lut = []
    for c in range(3):
        lut += [max(0, min(255, round(v + target[c] - stat[c]))) for v in range(256)]
    return im.point(lut)


def save(im, name, quality):
    path = os.path.join(OUT_DIR, name + ".webp")
    im.save(path, "WEBP", quality=quality, method=6)
    print(f"{im.size[0]}x{im.size[1]}  {name}.webp {os.path.getsize(path) // 1024} KB")


os.makedirs(SRC_DIR, exist_ok=True)
src = fetch()
w, h = src.size
sheet = src.crop((round(w * .04), round(h * .03), round(w * .96), round(h * .97))).resize(SIZE, Image.LANCZOS)

# Frontier: the real sheet, toned to --parchment (#e8d9b8) and a touch darker, so the vignette in CSS reads as age.
save(tone(sheet, (226, 209, 174)), "paper-aged", 66)

# Tsushima: keep only the grain (the sheet minus a heavy blur of itself), on cool cream.
grey = ImageOps.grayscale(sheet)
grain = ImageChops.subtract(grey, grey.filter(ImageFilter.GaussianBlur(24)), scale=1, offset=128)
grain = grain.point(lambda v: 128 + (v - 128) * 1.4)
# Pulp lies unevenly: soft clouds from the sheet's own blotches, pushed harder
cloud = grey.filter(ImageFilter.GaussianBlur(10))
cloud = ImageOps.autocontrast(cloud, cutoff=2).point(lambda v: 128 + (v - 128) * .35)
washi = Image.new("RGB", SIZE, (232, 226, 211))
washi = ImageChops.overlay(washi, Image.merge("RGB", (cloud, cloud, cloud)))
washi = ImageChops.overlay(washi, Image.merge("RGB", (grain, grain, grain)))

rng = random.Random(7)
fibres = Image.new("L", SIZE, 0)
draw = ImageDraw.Draw(fibres)
for _ in range(1700):
    x, y = rng.uniform(0, SIZE[0]), rng.uniform(0, SIZE[1])
    angle = rng.uniform(0, math.pi)
    length = rng.uniform(25, 140)
    bend = rng.uniform(-.5, .5)
    points = []
    for i in range(12):
        t = i / 11
        a = angle + bend * (t - .5)
        points.append((x + math.cos(a) * length * t, y + math.sin(a) * length * t))
    draw.line(points, fill=rng.randint(80, 190), width=rng.choice((1, 1, 2)))
fibres = fibres.filter(ImageFilter.GaussianBlur(.7))
# Fibres sit inside the sheet: slightly lighter and warmer than the pulp around them
washi = Image.composite(Image.new("RGB", SIZE, (252, 250, 243)), washi, fibres)
# A few darker bark flecks, as in hand-made kozo
dark = Image.new("L", SIZE, 0)
dd = ImageDraw.Draw(dark)
for _ in range(220):
    x, y = rng.uniform(0, SIZE[0]), rng.uniform(0, SIZE[1])
    a = rng.uniform(0, math.pi)
    length = rng.uniform(3, 16)
    dd.line([(x, y), (x + math.cos(a) * length, y + math.sin(a) * length)], fill=rng.randint(60, 150), width=1)
washi = Image.composite(Image.new("RGB", SIZE, (150, 132, 104)), washi, dark.filter(ImageFilter.GaussianBlur(.4)))
save(washi, "paper-washi", 74)
