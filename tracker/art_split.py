"""Split a transparent sprite sheet into one PNG per object.

  python art_split.py <sheet.png> <out_prefix> [min_size]

Objects are found as connected blobs of non-transparent pixels (tiny specks are ignored),
saved left-to-right / top-to-bottom as <out_prefix>_1.png, _2.png ... and the sheet is removed.
"""
import os
import sys
from collections import deque
from PIL import Image


def blobs(alpha, step=4, min_px=40):
    w, h = alpha.width // step, alpha.height // step
    small = alpha.resize((w, h), Image.BOX).load()
    seen, out = set(), []
    for y in range(h):
        for x in range(w):
            if (x, y) in seen or small[x, y] < 60:
                continue
            q, box, n = deque([(x, y)]), [x, y, x, y], 0
            seen.add((x, y))
            while q:
                cx, cy = q.popleft(); n += 1
                box = [min(box[0], cx), min(box[1], cy), max(box[2], cx), max(box[3], cy)]
                for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1), (cx + 1, cy + 1), (cx - 1, cy - 1), (cx + 1, cy - 1), (cx - 1, cy + 1)):
                    if 0 <= nx < w and 0 <= ny < h and (nx, ny) not in seen and small[nx, ny] >= 60:
                        seen.add((nx, ny)); q.append((nx, ny))
            if n >= min_px:
                out.append([b * step for b in box[:2]] + [(b + 1) * step for b in box[2:]])
    return out


def main():
    src, prefix = sys.argv[1], sys.argv[2]
    min_px = int(sys.argv[3]) if len(sys.argv) > 3 else 40
    im = Image.open(src).convert("RGBA")
    boxes = blobs(im.split()[3], min_px=min_px)
    boxes.sort(key=lambda b: (round((b[1] + b[3]) / 2 / (im.height / 3)), b[0]))
    for i, b in enumerate(boxes, 1):
        pad = 6
        crop = im.crop((max(0, b[0] - pad), max(0, b[1] - pad), min(im.width, b[2] + pad), min(im.height, b[3] + pad)))
        crop = crop.crop(crop.getbbox())
        crop.save(f"{prefix}_{i}.png", optimize=True)
        print(f"{prefix}_{i}.png", crop.size)
    os.remove(src)


if __name__ == "__main__":
    main()
