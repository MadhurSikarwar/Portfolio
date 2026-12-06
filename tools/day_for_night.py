"""Day for night: turn a daylight photograph into a moonlit one (needs Pillow and numpy).

The film-makers' trick, done on the pixels: work in linear light, drain most of
the colour (at night the eye sees with rods, so colour fades and leans blue),
drop the exposure, more in the sky than on the ground, and turn the sun and any
glare into a cool moon instead of dimming it with everything else.

    python tools/day_for_night.py IN.webp OUT.webp [WIDTH] [QUALITY]

Used for the night backdrops of both themes (css/components/world.css and
css/themes/ghost.css) and, from tools/ghost_scenery.py, the Tsushima night hero.
"""
import sys

import numpy as np
from PIL import Image


def day_for_night(im, exposure=0.16, sky=0.10, colour=0.28):
    """Return a moonlit copy of im. exposure: overall light; sky: extra light lower in the frame."""
    a = np.asarray(im.convert("RGB"), dtype=np.float32) / 255.0
    lin = a**2.2
    h = lin.shape[0]
    lum = (lin * [0.2126, 0.7152, 0.0722]).sum(-1, keepdims=True)
    # Only the brightest spot (the sun's disk) becomes the moon; a whole glowing sky just goes dark.
    lo = max(0.55, float(np.percentile(lum, 99.3)))
    glow = np.clip((lum - lo) / max(1.0 - lo, 0.05), 0, 1) ** 1.5
    night = lin * colour + lum * np.array([0.62, 0.78, 1.0]) * (1 - colour)
    night = night * (exposure + sky * np.linspace(0, 1, h)[:, None, None])
    moon = np.array([0.80, 0.88, 1.0]) * (0.55 + 0.45 * lum)
    night = night * (1 - glow) + moon * glow * 0.75
    out = np.clip(night, 0, 1) ** (1 / 2.2)
    out = np.clip((out - 0.5) * 1.12 + 0.485, 0, 1)  # deeper shadows, mid-tones kept
    return Image.fromarray((out * 255 + 0.5).astype(np.uint8))


if __name__ == "__main__":
    src, dst = sys.argv[1], sys.argv[2]
    width = int(sys.argv[3]) if len(sys.argv) > 3 else None
    quality = int(sys.argv[4]) if len(sys.argv) > 4 else 62
    im = Image.open(src)
    if width and im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    day_for_night(im).save(dst, "WEBP", quality=quality, method=6)
    print(f"{dst}  {im.size[0]}x{im.size[1]}")
