"""Encode real Playwright frames. Requires Pillow."""
from PIL import Image
import sys

frames = []
for i in range(int(sys.argv[1])):
    with Image.open(f".local/frames/{i:03}.png") as shot:
        frames.append(shot.convert("RGB").resize((928,608), Image.Resampling.LANCZOS)
                      .quantize(colors=128, dither=Image.Dither.NONE))
frames[0].save("assets/demos/product.gif", save_all=True, append_images=frames[1:],
               duration=155, loop=0, optimize=True)
