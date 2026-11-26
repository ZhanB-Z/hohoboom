"""Make a WebP copy next to every PNG in Media/ (the PNGs stay as they are).

Usage:
    python3 tools/png_to_webp.py [quality]

quality  1-100, default 92; 'lossless' for lossless WebP.
Transparency is kept at full quality. Existing .webp files are skipped, never overwritten.
"""
import sys
from pathlib import Path

from PIL import Image

arg = sys.argv[1] if len(sys.argv) > 1 else "92"
opts = {"lossless": True, "method": 4} if arg == "lossless" else {"quality": int(arg), "alpha_quality": 100, "method": 6}

media = Path(__file__).resolve().parent.parent / "Media"
png_total = webp_total = made = skipped = 0
for src in sorted(media.rglob("*.png")):
    dst = src.with_suffix(".webp")
    if dst.exists():
        skipped += 1
        continue
    Image.open(src).save(dst, "WEBP", **opts)
    png_total += src.stat().st_size
    webp_total += dst.stat().st_size
    made += 1
    print(f"{src.relative_to(media)}  {src.stat().st_size / 1e6:.2f} MB -> {dst.stat().st_size / 1e6:.2f} MB")

print(f"Made {made}, skipped {skipped} (already exist). PNG {png_total / 1e6:.1f} MB -> WebP {webp_total / 1e6:.1f} MB")
