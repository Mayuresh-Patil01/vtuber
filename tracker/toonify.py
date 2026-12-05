"""Make toon versions of the painted pieces in items/ -> items_toon/ (used only by the Toon body).

  py -3 toonify.py            (needs Pillow)

Each piece gets flat cel colours (painterly texture smoothed away, a few colour bands), its dark line art kept as ink,
and a thick ink outline like the Toon body's. The outline makes the picture bigger, so items_toon/pad.json says how much,
and painted.js grows the piece's box by that much so it still sits in the same place.
"""
import json
import os

from PIL import Image, ImageFilter
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SRC, OUT = os.path.join(HERE, "items"), os.path.join(HERE, "items_toon")
INK = (18, 11, 20)
SKIP = {"body", "body_ball"}                 # the body itself is drawn by the Toon style


def toon(im, name):
    im = im.convert("RGBA")
    w, h = im.size
    a = np.asarray(im.split()[3]).astype(np.float32)
    glow = name.startswith("halo_")
    if glow:                                 # glowing rings: keep only the solid part
        a = np.where(a > 110, 255.0, 0.0)
    # remove loose specks (sparkles, glow dust) so only the piece itself gets an outline
    o = max(3, (max(w, h) // (60 if glow else 160)) | 1)
    m0 = Image.fromarray(((a > 60) * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(o)).filter(ImageFilter.MaxFilter(o))
    a = np.minimum(a, np.asarray(m0.filter(ImageFilter.MaxFilter(3))).astype(np.float32))
    solid = a > 60
    rgb = np.asarray(im.convert("RGB")).astype(np.float32)
    grey = np.abs(rgb[..., 0] - rgb[..., 1]).max() < 3 and np.abs(rgb[..., 1] - rgb[..., 2]).max() < 3
    lum = rgb @ np.array([0.3, 0.59, 0.11])
    # 1) smooth away the painted texture (only inside the piece)
    k = max(3, (max(w, h) // (50 if grey else 70)) | 1)
    fill = rgb.copy()
    fill[~solid] = rgb[solid].mean(0) if solid.any() else 0
    smooth = np.asarray(Image.fromarray(fill.astype(np.uint8)).filter(ImageFilter.MedianFilter(k))).astype(np.float32)
    # 2) a few flat colour bands
    if grey:
        l = smooth[..., 0]
        lv = np.clip(np.round(l / 255 * 3) / 3 * 255, 0, 255)
        flat = np.dstack([lv, lv, lv])
    else:
        q = Image.fromarray(smooth.astype(np.uint8)).quantize(colors=7, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
        flat = np.asarray(q.convert("RGB").filter(ImageFilter.ModeFilter(k))).astype(np.float32)
    # 3) keep the dark line art as ink
    lines = (lum < 58) & solid
    lines = np.asarray(Image.fromarray((lines * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))) > 0
    flat[lines & solid] = INK
    # 4) thick ink outline around the whole piece, on a bigger canvas
    t = max(4, round(0.03 * max(w, h)))
    pad = t + 2
    W, H = w + 2 * pad, h + 2 * pad
    A = np.zeros((H, W), np.float32)
    A[pad:pad + h, pad:pad + w] = a
    m = Image.fromarray((A > 60).astype(np.uint8) * 255)
    ring = np.asarray(m.filter(ImageFilter.MaxFilter(2 * t + 1)).filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32)
    out = np.zeros((H, W, 4), np.float32)
    out[..., :3] = INK
    out[..., 3] = ring
    inner = A / 255.0
    out[pad:pad + h, pad:pad + w, :3] = flat * inner[pad:pad + h, pad:pad + w, None] + np.array(INK) * (1 - inner[pad:pad + h, pad:pad + w, None])
    out[..., 3] = np.maximum(out[..., 3], A)
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "RGBA"), [pad / w, pad / h]


def main():
    os.makedirs(OUT, exist_ok=True)
    pads = {}
    for f in sorted(os.listdir(SRC)):
        name, ext = os.path.splitext(f)
        if ext != ".png" or name in SKIP:
            continue
        im, pad = toon(Image.open(os.path.join(SRC, f)), name)
        im.save(os.path.join(OUT, f), optimize=True)
        pads[name] = [round(p, 4) for p in pad]
    json.dump(pads, open(os.path.join(OUT, "pad.json"), "w"), indent=0)
    print(len(pads), "pieces ->", OUT)


if __name__ == "__main__":
    main()
