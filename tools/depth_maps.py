"""
Depth maps for the hero photographs, for the 2.5D parallax in js/modules/depth.js.

For each hero picture, a grey map the same shape as the picture: white is near,
black is far. Made with Depth Anything V2 (a monocular depth model, run locally
through Hugging Face transformers), then prepared for a parallax shader:

  * stretched between the 1st and 99th percentile, so every scene uses the
    whole range;
  * near things are grown a few pixels (a grey dilation) so when the view
    shifts, the edge that tears is in the background, where it can't be seen,
    rather than through the middle of a tree;
  * blurred, because a shader that follows hard depth steps produces seams.

The wide pictures (-1920, -2880) share one map; the upright phone crop has its own.

Usage: python tools/depth_maps.py            (needs torch and transformers;
                                               the model downloads once, ~390 MB)
"""

import os
import sys

import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "img")
HEROES = ["scenery/camp-night", "scenery/fields-day", "ghost/maple-moon", "ghost/ginkgo-day"]
MODEL = "depth-anything/Depth-Anything-V2-Base-hf"
# (source suffix, output suffix, output width)
VARIANTS = [("-1920.webp", "-depth.webp", 1024), ("-portrait.webp", "-portrait-depth.webp", 540)]


def prepare(depth, width):
    """Raw model depth (larger = nearer) -> a smooth 8-bit map at `width`."""
    lo, hi = np.percentile(depth, [1, 99])
    d = np.clip((depth - lo) / max(hi - lo, 1e-6), 0, 1)
    im = Image.fromarray((d * 255).astype(np.uint8), "L")
    im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    grow = max(3, round(width / 110)) | 1  # odd kernel, ~9px at 1024 wide
    im = im.filter(ImageFilter.MaxFilter(grow))
    return im.filter(ImageFilter.GaussianBlur(width / 260))


def main():
    import torch
    from transformers import pipeline

    device = 0 if torch.cuda.is_available() else -1
    pipe = pipeline(task="depth-estimation", model=MODEL, device=device)
    for name in HEROES:
        for source, out, width in VARIANTS:
            path = os.path.join(ROOT, name + source)
            if not os.path.exists(path):
                print("missing", path, file=sys.stderr)
                continue
            image = Image.open(path).convert("RGB")
            depth = pipe(image)["predicted_depth"].squeeze().float().cpu().numpy()
            # the model works at its own resolution: bring it back to the picture's shape first
            depth = np.asarray(Image.fromarray(depth).resize(image.size, Image.BICUBIC))
            im = prepare(depth, width)
            target = os.path.join(ROOT, name + out)
            im.save(target, "WEBP", quality=88, method=6)
            print(f"{im.size[0]}x{im.size[1]}  {name + out}  {os.path.getsize(target) // 1024} KB")


if __name__ == "__main__":
    main()
