"""Build the site's scenery images from the 4K RDR2 screenshots.

The sources are Rockstar's official screenshots on the game's Steam store page
(app 1174180). Steam serves them at 3840x2160 when the URL has no size suffix:

    https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1174180/ss_<hash>.jpg

    camp-night   ss_66b553f4c209476d3e4ce25fa4714002cc914c4f   (hero, night)
    fields-day   ss_d1a8f5a69155c3186c65d1da90491fcfd43663d9   (hero, day)
    mountain     ss_668dafe477743f8b50b818d5bbfcec669e9ba93e   (behind the bounty board)
    forest       ss_4ce07ae360b166f0f650e9a895a3b4b7bf15e34f   (behind the papers)

The hero shots are cropped again for two section backdrops (fields-sunset, bayou-lamps).

Download them into one folder, then run (needs Pillow):

    python tools/scenery.py DOWNLOAD_DIR assets/img/scenery

Outputs, per hero scene: -2880 (wide or high-density desktops), -1920 (other
desktops, plus the JPEG fallback) and -portrait (phones, a 9:16 crop around the
same point CSS centres on). The band images are landscape-only crops that keep
the characters out of frame.
"""
import os
import sys

from PIL import Image, ImageFilter

SRC_DIR, OUT_DIR = sys.argv[1], sys.argv[2]

HEROES = {
    # name: (source hash, horizontal focus 0..1, matching background-position in hero.css)
    "camp-night": ("66b553f4c209476d3e4ce25fa4714002cc914c4f", .60),
    "fields-day": ("d1a8f5a69155c3186c65d1da90491fcfd43663d9", .50),
}
BANDS = {
    # name: (source hash, crop box in the 3840x2160 frame)
    "mountain-pass": ("668dafe477743f8b50b818d5bbfcec669e9ba93e", (0, 0, 1400, 2160)),
    "forest-fence": ("4ce07ae360b166f0f650e9a895a3b4b7bf15e34f", (2450, 0, 3840, 2160)),
}
WEBP_Q, JPEG_Q = 80, 84
# The sunlit fields are full of fine grass detail, so they cost far more bytes than
# the night scenes; their image also downloads in the background at night.
QUALITY = {"fields-day": (68, 78)}


def load(h):
    im = Image.open(os.path.join(SRC_DIR, f"full_{h}.jpg")).convert("RGB")
    assert im.size == (3840, 2160), im.size
    return im


def shrink(im, width):
    """Lanczos downscale plus a light unsharp mask to restore edge crispness."""
    h = round(im.height * width / im.width)
    out = im.resize((width, h), Image.LANCZOS)
    return out.filter(ImageFilter.UnsharpMask(radius=1.2, percent=45, threshold=2))


def save(im, name, jpeg=False):
    path = os.path.join(OUT_DIR, name)
    webp_q, jpeg_q = next((q for key, q in QUALITY.items() if name.startswith(key)), (WEBP_Q, JPEG_Q))
    im.save(path + ".webp", "WEBP", quality=webp_q, method=6)
    sizes = [f"{name}.webp {os.path.getsize(path + '.webp') // 1024} KB"]
    if jpeg:
        im.save(path + ".jpg", "JPEG", quality=jpeg_q, optimize=True, progressive=True)
        sizes.append(f".jpg {os.path.getsize(path + '.jpg') // 1024} KB")
    print(f"{im.size[0]}x{im.size[1]}  " + ", ".join(sizes))


for name, (h, focus) in HEROES.items():
    im = load(h)
    save(shrink(im, 2880), f"{name}-2880")
    save(shrink(im, 1920), f"{name}-1920", jpeg=True)
    # Phones are portrait: crop 9:16 around the focus point, then size for ~3x screens.
    w = round(2160 * 9 / 16)
    left = min(max(0, round(3840 * focus - w / 2)), 3840 - w)
    save(shrink(im.crop((left, 0, left + w, 2160)), 1080), f"{name}-portrait")

for name, (h, box) in BANDS.items():
    save(load(h).crop(box), name, jpeg=True)

# Backdrops behind later sections (css/components/world.css): the parts of the hero
# shots the hero never shows in full, the riders and the canoe left out of frame.
SCENES = {
    "fields-sunset": ("d1a8f5a69155c3186c65d1da90491fcfd43663d9", (1900, 0, 3840, 1600)),
    "bayou-lamps": ("66b553f4c209476d3e4ce25fa4714002cc914c4f", (1500, 0, 3840, 1700)),
}
for name, (h, box) in SCENES.items():
    im = load(h).crop(box)
    im = im.resize((1920, round(im.height * 1920 / im.width)), Image.LANCZOS)
    im.save(os.path.join(OUT_DIR, name + ".webp"), "WEBP", quality=64, method=6)
    print(f"{im.size[0]}x{im.size[1]}  {name}.webp {os.path.getsize(os.path.join(OUT_DIR, name + '.webp')) // 1024} KB")
