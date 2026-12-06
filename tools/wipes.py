"""The masks that carry one world away during a theme change (needs Pillow and numpy).

    python tools/wipes.py assets/img/fx

Each is three screens wide: opaque on one side, clear on the other, and between
them a ragged edge. css/components/motion.css slides it across the outgoing
page (mask-size 300%), so the old world is erased behind that edge.

    wipe-wind   to Tsushima: long streaks, the wind blowing left to right
                (clear on the left)
    wipe-dust   to the frontier: a billowing dust front rolling in from the right
                (clear on the right)
"""
import os
import sys

import numpy as np
from PIL import Image

W, H = 2400, 800


def value_noise(w, h, cells_x, cells_y, rng):
    """Smooth noise in 0..1 from a coarse random grid, cubic-interpolated."""
    grid = rng.random((cells_y + 3, cells_x + 3))
    ys = np.linspace(0, cells_y, h)[:, None]
    xs = np.linspace(0, cells_x, w)[None, :]
    x0, y0 = np.floor(xs).astype(int), np.floor(ys).astype(int)
    fx, fy = xs - x0, ys - y0
    fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    a = grid[y0, x0]
    b = grid[y0, x0 + 1]
    c = grid[y0 + 1, x0]
    d = grid[y0 + 1, x0 + 1]
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy


def fbm(w, h, cells_x, cells_y, octaves, seed):
    rng = np.random.default_rng(seed)
    total, amp, norm = np.zeros((h, w)), 1.0, 0.0
    for o in range(octaves):
        total += value_noise(w, h, cells_x * 2**o, cells_y * 2**o, rng) * amp
        norm += amp
        amp *= 0.5
    return total / norm - 0.5  # about -0.5..0.5


def wipe(noise, slant, band, rag):
    y = np.arange(H)[:, None]
    x = np.arange(W)[None, :]
    # distance across the edge, in units of the band, tilted by the slant
    t = (x - W / 2 + (y - H / 2) * slant) / band + noise * rag
    alpha = np.clip(t + 0.5, 0, 1)
    alpha = alpha * alpha * (3 - 2 * alpha)
    return Image.fromarray(np.dstack([np.full((H, W, 3), 255, np.uint8), (alpha * 255).astype(np.uint8)]), "RGBA")


out = sys.argv[1]
os.makedirs(out, exist_ok=True)
# wind: streaks stretched along the direction of travel
wind = fbm(W, H, 3, 9, 6, seed=7)
wipe(wind, slant=0.35, band=320, rag=2.2).save(os.path.join(out, "wipe-wind.webp"), "WEBP", quality=80, alpha_quality=95, method=6)
# dust: round billows, the edge leaning the other way
dust = fbm(W, H, 10, 6, 5, seed=11)
img = wipe(dust, slant=-0.25, band=300, rag=2.4)
img.transpose(Image.FLIP_LEFT_RIGHT).save(os.path.join(out, "wipe-dust.webp"), "WEBP", quality=80, alpha_quality=95, method=6)
for name in ("wipe-wind", "wipe-dust"):
    print(name, os.path.getsize(os.path.join(out, name + ".webp")) // 1024, "KB")
