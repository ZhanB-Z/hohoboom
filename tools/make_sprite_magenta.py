"""Cut a character out of a magenta (pink) background and save a transparent PNG.

Usage:
    python3 tools/make_sprite_magenta.py <input.png> <output.png> [scale]

scale  resize factor, default 0.45 (use the same for all poses of one character)

The output is never overwritten: if the file exists, the script stops.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

if len(sys.argv) not in (3, 4):
    sys.exit(__doc__)

src, dst = Path(sys.argv[1]).expanduser(), Path(sys.argv[2]).expanduser()
scale = float(sys.argv[3]) if len(sys.argv) > 3 else .45
if dst.exists():
    sys.exit(f"File exists, not overwriting: {dst}")

rgb = np.asarray(Image.open(src).convert("RGB")).astype(np.float32)
r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]

# how pink a pixel is: red and blue together above green
spill = np.clip(np.minimum(r, b) - g, 0, 255)
m = spill / 255.0
alpha = 1.0 - np.clip((m - 0.30) / 0.45, 0, 1)   # pure background -> 0, normal colours -> 1

# remove the pink tint from the edges; red, gold, white and black have almost no spill and stay as they are
out = np.dstack([r - spill, g, b - spill, alpha * 255]).clip(0, 255).astype(np.uint8)
img = Image.fromarray(out)   # 4 channels -> RGBA

bbox = img.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
pad = 8
box = (max(bbox[0] - pad, 0), max(bbox[1] - pad, 0), min(bbox[2] + pad, img.width), min(bbox[3] + pad, img.height))
img = img.crop(box)
if scale != 1:
    img = img.resize((round(img.width * scale), round(img.height * scale)), Image.LANCZOS)
dst.parent.mkdir(parents=True, exist_ok=True)
img.save(dst, optimize=True)
print(f"Saved: {dst}  size {img.width}x{img.height}  scale {scale}  crop {box}")
