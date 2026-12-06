"""Build the surprise (Ghost of Tsushima) theme's scenery from the 4K screenshots.

The sources are Sucker Punch's official screenshots on the Steam store page of
Ghost of Tsushima DIRECTOR'S CUT (app 2215430). Steam serves them at 3840x2160
when the URL has no size suffix:

    https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2215430/ss_<hash>.jpg

Download them into one folder as full_<hash>.jpg, then run (needs Pillow):

    python tools/ghost_scenery.py DOWNLOAD_DIR assets/img/ghost

    maple-moon    the red maple under the moon      (hero, night: the sunset shot,
                  turned to night by tools/day_for_night.py)
    ginkgo-day    the golden ginkgo over the island (hero, day)
    maple-dusk    the red maple at sunset, as a backdrop by day
    the rest      one backdrop per section, shown behind the page as it scrolls
                  (css/components/world.css and css/themes/ghost.css)

Hero outputs follow tools/scenery.py: -2880, -1920 (plus the JPEG fallback) and
-portrait. Backdrops are cropped to keep the fighters small or out of frame.
"""
import os
import sys

from PIL import Image, ImageFilter

from day_for_night import day_for_night

SRC_DIR, OUT_DIR = sys.argv[1], sys.argv[2]

HEROES = {
    # name: (source hash, horizontal focus 0..1 for the 9:16 phone crop, turn to night)
    "maple-moon": ("21d0dcbd4c37f7d3fadfafad3c6cd729d616ec7d", .66, True),
    "ginkgo-day": ("d60e16422fc1605181e0fedee3e2cfc1e02c750e", .42, False),
}
SCENES = {
    # name: (source hash, crop box in the 3840x2160 frame, output width)
    "maple-dusk": ("21d0dcbd4c37f7d3fadfafad3c6cd729d616ec7d", (0, 0, 3840, 2160), 1920),
    "mongol-camp": ("11409331d57966ef193d66ffcded569d02a4e034", (0, 0, 3840, 2160), 1920),
    "coast-castle": ("b94e296457324be29466facc1fd93a91b6189a9b", (1150, 0, 3840, 1513), 1920),
    "snow-dojo": ("bd593bab36968778b95ed4a1a12ec82d2350d351", (0, 0, 3840, 2160), 1920),
    "misty-grove": ("63cc7ea967bf808c73129792d9ae8e3fdb2962bf", (0, 0, 1560, 2160), 1440),
    "ghost-mask": ("4fe2e0938135765483d8ee5942be5562d8f31912", (0, 0, 3840, 2160), 1920),
    "great-tree": ("51eb1a47a41271abb0aa781de576f704d95b601b", (0, 0, 3840, 2160), 1920),
    "shrine-mist": ("461f13ee2717ddf401e2c0c2320d8e847935e65b", (0, 0, 3840, 2160), 1920),
    "ginkgo-sky": ("d60e16422fc1605181e0fedee3e2cfc1e02c750e", (0, 0, 3840, 1450), 1920),
}
WEBP_Q, JPEG_Q = 72, 80
# Backdrops sit under a dark grade and fog, so they can be lighter on bytes.
SCENE_Q = 62


def load(h):
    im = Image.open(os.path.join(SRC_DIR, f"full_{h}.jpg")).convert("RGB")
    assert im.size == (3840, 2160), im.size
    return im


def shrink(im, width, sharpen=True):
    out = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    return out.filter(ImageFilter.UnsharpMask(radius=1.2, percent=45, threshold=2)) if sharpen else out


def save(im, name, quality=WEBP_Q, jpeg=False):
    path = os.path.join(OUT_DIR, name)
    im.save(path + ".webp", "WEBP", quality=quality, method=6)
    sizes = [f"{name}.webp {os.path.getsize(path + '.webp') // 1024} KB"]
    if jpeg:
        im.save(path + ".jpg", "JPEG", quality=JPEG_Q, optimize=True, progressive=True)
        sizes.append(f".jpg {os.path.getsize(path + '.jpg') // 1024} KB")
    print(f"{im.size[0]}x{im.size[1]}  " + ", ".join(sizes))


os.makedirs(OUT_DIR, exist_ok=True)
for name, (h, focus, night) in HEROES.items():
    im = load(h)
    if night:
        im = day_for_night(im)
    save(shrink(im, 2880), f"{name}-2880")
    save(shrink(im, 1920), f"{name}-1920", jpeg=True)
    w = round(2160 * 9 / 16)
    left = min(max(0, round(3840 * focus - w / 2)), 3840 - w)
    save(shrink(im.crop((left, 0, left + w, 2160)), 1080), f"{name}-portrait")

# Daylight backdrops get a moonlit twin for the night (name-night.webp)
NIGHT = {"coast-castle", "snow-dojo", "ginkgo-sky"}

for name, (h, box, width) in SCENES.items():
    im = shrink(load(h).crop(box), width, sharpen=False)
    save(im, name, quality=SCENE_Q)
    if name in NIGHT:
        save(day_for_night(im), name + "-night", quality=SCENE_Q)
