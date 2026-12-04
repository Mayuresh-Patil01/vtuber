"""Cut painted item sheets (2-4 items in a row on a flat screen) into single transparent PNGs in tracker/items/.

  python sheet_cut.py <sheets folder> <plan.json>

plan.json: [{"file": "raw01.png", "mode": "green|magenta|black", "items": [{"name": "hat_cap", "box": [x0, y0, x1, y1], ...}]}]
box is a fraction of the sheet. Options per item: gray (recolorable: keep only brightness), size (longest side, px),
open (px: removes hairlines), mirror (use the left half twice), top (soft fade height at the top, fraction).
"""
import json
import os
import sys

import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "items")


def cut(im, mode):
    a = np.asarray(im.convert("RGB")).astype(float)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    if mode == "black":                                  # glowing things: brightness becomes transparency
        al = a.max(2)
        rgb = a / np.maximum(al, 1)[..., None] * 255
        return np.dstack([rgb, np.clip((al - 22) * 255 / 190, 0, 255)])
    k = g - np.maximum(r, b) if mode == "green" else np.minimum(r, b) - g
    lo, hi = (14, 95) if mode == "green" else (30, 120)
    al = np.clip((hi - k) / (hi - lo), 0, 1)
    if mode == "green":
        g = np.where(k > 0, np.maximum(r, b), g)          # remove the green spill
    else:
        c = np.where(k > 0, k, 0)
        r, b = r - c * 0.9, b - c * 0.9
    return np.dstack([r, np.clip(g, 0, 255), b, al * 255])


def main():
    src, plan = sys.argv[1:3]
    os.makedirs(OUT, exist_ok=True)
    meta = {}
    for sheet in json.load(open(plan)):
        im = Image.open(os.path.join(src, sheet["file"]))
        W, H = im.size
        for it in sheet["items"]:
            x0, y0, x1, y1 = it["box"]
            p = cut(im.crop((int(x0 * W), int(y0 * H), int(x1 * W), int(y1 * H))), sheet["mode"])
            if it.get("open"):
                n = it["open"]
                al = Image.fromarray(p[..., 3].astype("uint8"))
                al2 = al.filter(ImageFilter.MinFilter(n)).filter(ImageFilter.MaxFilter(n + 2))
                p[..., 3] = np.minimum(p[..., 3], np.asarray(al2))
            if it.get("mirror"):
                ys, xs = np.where(p[..., 3] > 90)
                mid = int(it["mirror"] * p.shape[1])
                left = p[:, :mid]
                p = np.concatenate([left, left[:, ::-1]], 1)
            if it.get("gray"):
                l = p[..., :3] @ np.array([0.3, 0.59, 0.11])
                hi = np.percentile(l[p[..., 3] > 200], 97)
                l = np.clip(l / max(hi, 1) * 255, 0, 255)
                p[..., 0] = p[..., 1] = p[..., 2] = l
            ys, xs = np.where(p[..., 3] > 60)
            p = p[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
            o = Image.fromarray(np.clip(p, 0, 255).astype("uint8"), "RGBA")
            if it.get("arc"):                             # hat brim: cut the bottom edge along a curve, higher in the middle
                q = np.asarray(o).copy()
                u = np.linspace(-1, 1, o.width)
                edge = o.height * (1 - it["arc"] * (1 - u ** 2))
                q[np.arange(o.height)[:, None] > edge[None, :], 3] = 0
                o = Image.fromarray(q)
            if it.get("squash"):                          # shorten the hanging part, keep the top as painted
                f, k = it["squash"]
                y = round(o.height * f)
                low = o.crop((0, y, o.width, o.height)).resize((o.width, round((o.height - y) * k)), Image.LANCZOS)
                n = Image.new("RGBA", (o.width, y + low.height))
                n.paste(o.crop((0, 0, o.width, y)), (0, 0))
                n.paste(low, (0, y))
                o = n
            s = it.get("size", 420) / max(o.size)
            if s < 1:
                o = o.resize((max(1, round(o.width * s)), max(1, round(o.height * s))), Image.LANCZOS)
            o.save(os.path.join(OUT, it["name"] + ".png"), optimize=True)
            meta[it["name"]] = [o.width, o.height]
            print(it["name"], o.size)


if __name__ == "__main__":
    main()
