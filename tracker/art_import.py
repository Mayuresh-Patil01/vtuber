"""Import a generated image into a room's art folder.

  python art_import.py <image> <room> <name> [--key]

- Back plates are cropped/scaled to exactly 1920x1080 (like CSS "cover").
- --key removes a flat green (--magenta: a flat magenta #FF00FF, for green objects) (#00FF00-ish) background -> transparent PNG (for seats, tables, sprites),
  with soft edges and green spill removed. Layers are scaled to 1920 wide too.
"""
import os
import sys
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))


def cover(im, w=1920, h=1080):
    k = max(w / im.width, h / im.height)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    x, y = (im.width - w) // 2, (im.height - h) // 2
    return im.crop((x, y, x + w, y + h))


def unkey(im, magenta=False):
    im = im.convert("RGBA")
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if magenta:                           # magenta screen (for green things like leaves)
                m = min(r, b) - g
                if m > 70 and r > 120 and b > 120:
                    px[x, y] = (r, g, b, 0)
                elif m > 22:
                    alpha = max(0, min(255, int(255 * (1 - (m - 22) / 48))))
                    px[x, y] = (min(r, g + 20), g, min(b, g + 20), min(a, alpha))
                continue
            green = g - max(r, b)                 # how much greener than the other channels
            if green > 60 and g > 120:
                px[x, y] = (r, g, b, 0)
            elif green > 18:                      # edge: partly transparent, remove the green tint
                alpha = max(0, min(255, int(255 * (1 - (green - 18) / 42))))
                px[x, y] = (r, max(r, b), b, min(a, alpha))
            elif green > 0:
                px[x, y] = (r, max(r, b, g - green), b, a)
    return im


def main():
    src, room, name = sys.argv[1:4]
    key = "--key" in sys.argv or "--magenta" in sys.argv
    im = Image.open(src)
    if key:
        im = unkey(im, "--magenta" in sys.argv)
        a = im.split()[3]                          # Gemini's little sparkle mark in the bottom-right corner
        a.paste(0, (int(im.width * 0.93), int(im.height * 0.88), im.width, im.height))
        im.putalpha(a)
        im = cover(im) if im.width / im.height > 1.6 else im
    else:
        im = cover(im.convert("RGB"))
    out = os.path.join(HERE, "rooms", "art", room)
    os.makedirs(out, exist_ok=True)
    path = os.path.join(out, name if name.endswith(".png") else name + ".png")
    im.save(path, optimize=True)
    print("saved", path, im.size, im.mode)


if __name__ == "__main__":
    main()
