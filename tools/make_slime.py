"""Generate the purple slime VTuber art.

Outputs (in ../slime_output):
  PurpleSlime.psd        layered PSD for Live2D Cubism / Krita
  pngtuber/*.png         ready-made PNGtuber images (closed / open mouth per expression)
  preview_sheet.png      contact sheet of everything
Run:  python tools/make_slime.py
"""
import io
import json
import os
import sys

import resvg_py
from PIL import Image
from psd_tools import PSDImage
from psd_tools.api.layers import Group, PixelLayer

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "slime_output")
SIZE = 3000
ORIGIN = (1500, 2150)
SCALE = 9

# ---------------------------------------------------------------- palette
PURPLE = dict(outer="#DCC8F7", core="#A47BE3", line="#6E44B8")
INK = "#2A1640"
BLUSH = "#FF9EC7"
TONGUE = "#E0567A"

# ---------------------------------------------------------------- shapes (local units)
BODY = "M -88 -2 C -110 -20 -106 -94 -56 -116 C -22 -132 22 -132 56 -116 C 106 -94 110 -20 88 -2 C 60 10 -60 10 -88 -2 Z"
CORE = ("M -82 -6 C -96 -34 -78 -74 -32 -80 C -4 -84 12 -74 32 -78 C 64 -82 90 -60 88 -30 "
        "C 88 -16 82 -8 72 -5 C 40 4 -40 4 -82 -6 Z")
MELT = ("M -125 0 C -132 -12 -116 -24 -94 -26 C -72 -64 72 -64 94 -26 C 116 -24 132 -12 125 0 "
        "C 100 9 78 2 56 7 C 22 11 -22 5 -56 9 C -90 11 -112 7 -125 0 Z")
MELT_CORE = "M -88 -4 C -80 -30 -34 -40 0 -38 C 38 -40 82 -30 90 -4 Q 0 7 -88 -4 Z"


def stroke(d, color, w, extra=""):
    return (f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{w}" '
            f'stroke-linecap="round" stroke-linejoin="round" {extra}/>')


def mirror(d):
    """Mirror a path made only of absolute M/C/Q/L/Z commands across x=0."""
    out, toks = [], d.replace(",", " ").split()
    i = 0
    while i < len(toks):
        t = toks[i]
        if t.isalpha():
            out.append(t)
            i += 1
        else:
            out.append(str(-float(t)).rstrip("0").rstrip(".") if float(t) != 0 else "0")
            out.append(toks[i + 1])
            i += 2
    return " ".join(out)


def star(cx, cy, r, fill="#FFC94D", line="#E08A00"):
    return (f'<path d="M {cx} {cy-r} Q {cx} {cy} {cx+r} {cy} Q {cx} {cy} {cx} {cy+r} '
            f'Q {cx} {cy} {cx-r} {cy} Q {cx} {cy} {cx} {cy-r} Z" fill="{fill}" '
            f'stroke="{line}" stroke-width="1.5" stroke-linejoin="round"/>')


def drop(cx, cy, s=1.0, fill="#9FD8FF"):
    return (f'<path d="M {cx} {cy-9*s} Q {cx+7*s} {cy+1*s} {cx} {cy+5*s} Q {cx-7*s} {cy+1*s} {cx} {cy-9*s} Z" '
            f'fill="{fill}" stroke="{INK}" stroke-width="1.6"/>'
            f'<circle cx="{cx-1.8*s}" cy="{cy}" r="{1.6*s}" fill="#fff"/>')


def heart(cx, cy, s=1.0):
    return (f'<path d="M {cx} {cy+8*s} C {cx-14*s} {cy-2*s} {cx-8*s} {cy-12*s} {cx} {cy-5*s} '
            f'C {cx+8*s} {cy-12*s} {cx+14*s} {cy-2*s} {cx} {cy+8*s} Z" fill="#FF7AA8" stroke="{INK}" stroke-width="1.6"/>')


# ---------------------------------------------------------------- body pieces
def body_set(c, prefix=""):
    """Returns layers bottom->top for one coloured jelly body."""
    return [
        (prefix + "jelly_outer", f'<path d="{BODY}" fill="{c["outer"]}"/>'),
        (prefix + "jelly_core", f'<path d="{CORE}" fill="{c["core"]}" {c.get("core_extra","")}/>'),
        (prefix + "rim_light", stroke("M -72 -4 Q 0 8 72 -4", "#FFFFFF", 3, 'opacity="0.55"')),
        (prefix + "outline", f'<path d="{BODY}" fill="none" stroke="{c["line"]}" stroke-width="3.5" stroke-linejoin="round"/>'),
        (prefix + "shine_big", '<ellipse cx="-30" cy="-110" rx="32" ry="8" fill="#fff" opacity="0.88" transform="rotate(-8 -30 -110)"/>'),
        (prefix + "shine_side", '<ellipse cx="-80" cy="-64" rx="5" ry="14" fill="#fff" opacity="0.8" transform="rotate(25 -80 -64)"/>'),
        (prefix + "shine_dot", '<circle cx="44" cy="-58" r="6" fill="#fff" opacity="0.75"/><circle cx="55" cy="-47" r="3" fill="#fff" opacity="0.6"/>'),
    ]


def tentacle(d, c):
    return stroke(d, c["line"], 20) + stroke(d, c["outer"], 13.5) + stroke(d, "#fff", 3, 'opacity="0.45" stroke-dasharray="0 6 30 400"')


TENT_IDLE_L = "M -80 -44 C -114 -44 -132 -30 -128 -12 C -126 -2 -116 0 -114 -8"
TENT_TYPE_L = "M -80 -30 C -118 -10 -104 24 -60 32"

# ---------------------------------------------------------------- face pieces
EYE_X = 32
EYE_Y = -54


def eye_open(side):
    x = -EYE_X if side == "L" else EYE_X
    return {
        "white": f'<circle cx="{x}" cy="{EYE_Y}" r="17" fill="#F6F0FF" stroke="{INK}" stroke-width="3.5"/>',
        "iris": f'<circle cx="{x}" cy="{EYE_Y+2}" r="10" fill="#7B4FC4"/><circle cx="{x}" cy="{EYE_Y+2}" r="4.5" fill="{INK}"/>',
        "highlight": f'<circle cx="{x-3.5}" cy="{EYE_Y-3}" r="3.8" fill="#fff"/><circle cx="{x+4}" cy="{EYE_Y+6}" r="1.7" fill="#fff"/>',
    }


def eye_line(kind, side):
    s = -1 if side == "L" else 1
    x = EYE_X * s
    if kind == "closed":
        d = f"M {x-14} {EYE_Y+2} Q {x} {EYE_Y+8} {x+14} {EYE_Y+2}"
    elif kind == "happy":
        d = f"M {x-13} {EYE_Y+3} Q {x} {EYE_Y-12} {x+13} {EYE_Y+3}"
    else:  # angry  > <
        d = f"M {x+14*s} {EYE_Y-10} L {x-12*s} {EYE_Y} L {x+14*s} {EYE_Y+10}"
    return stroke(d, INK, 4)


def star_points(cx, cy, r_out, r_in, n=5, rot=-90):
    import math
    pts = []
    for i in range(n * 2):
        r = r_out if i % 2 == 0 else r_in
        ang = math.radians(rot + i * 180 / n)
        pts.append(f"{cx + r * math.cos(ang):.2f},{cy + r * math.sin(ang):.2f}")
    return " ".join(pts)


def spiral_path(cx, cy, turns=2.2, r_max=15):
    import math
    pts, steps = [], 60
    for i in range(steps + 1):
        th = i / steps * turns * 2 * math.pi
        r = 1.5 + (r_max - 1.5) * i / steps
        pts.append(f"{cx + r * math.cos(th):.2f} {cy + r * math.sin(th):.2f}")
    return "M " + " L ".join(pts)


def eye_extra(kind, side):
    """Extra eye shapes used by the live tracker's emotions."""
    s = -1 if side == "L" else 1
    x, y = EYE_X * s, EYE_Y
    if kind == "halflid":   # smug
        return (f'<path d="M {x-15} {y-1} Q {x} {y-3} {x+15} {y-1} Q {x+13} {y+13} {x} {y+13} Q {x-13} {y+13} {x-15} {y-1} Z" '
                f'fill="#7B4FC4" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
                f'<circle cx="{x}" cy="{y+6}" r="4" fill="{INK}"/><circle cx="{x-4}" cy="{y+3}" r="2" fill="#fff"/>'
                + stroke(f"M {x-18} {y-1} Q {x} {y-5} {x+18} {y-2}", INK, 4.5))
    if kind == "star":      # starstruck
        return (f'<polygon points="{star_points(x, y, 17, 7.5)}" fill="#FFD84D" stroke="{INK}" stroke-width="2.6" stroke-linejoin="round"/>'
                f'<circle cx="{x-3}" cy="{y-4}" r="2.6" fill="#fff"/>')
    if kind == "spiral":    # dizzy
        return stroke(spiral_path(x, y), INK, 3)
    if kind == "shock":     # shocked: big white, tiny pupil
        return (f'<circle cx="{x}" cy="{y}" r="17" fill="#FFFFFF" stroke="{INK}" stroke-width="3.5"/>'
                f'<circle cx="{x}" cy="{y}" r="3.5" fill="{INK}"/>')
    raise ValueError(kind)


EYE_EXTRAS = ("halflid", "star", "spiral", "shock")

MOUTH = {
    "mouth_w": stroke("M -9 -34 Q -4.5 -27 0 -34 Q 4.5 -27 9 -34", INK, 3),
    "mouth_talk": (f'<path d="M -11 -37 Q 0 -39 11 -37 Q 11 -19 0 -19 Q -11 -19 -11 -37 Z" fill="{INK}" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>'
                   f'<ellipse cx="0" cy="-24" rx="6" ry="3.4" fill="{TONGUE}"/>'),
    "mouth_shout": (f'<ellipse cx="0" cy="-29" rx="11" ry="13" fill="{INK}"/>'
                    f'<ellipse cx="0" cy="-22" rx="6.5" ry="4" fill="{TONGUE}"/>'),
    "mouth_grin": (f'<path d="M -21 -38 Q 0 -8 21 -38 Z" fill="{INK}" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
                   + stroke("M -10 -24 Q 0 -18 10 -24", TONGUE, 4.5)),
    "mouth_o": f'<ellipse cx="0" cy="-31" rx="6" ry="5" fill="{INK}"/>',
    "mouth_kiss": stroke("M -3 -41 Q 6 -38 0 -34.5 Q 6 -31 -3 -28", INK, 3),
    "mouth_frown": stroke("M -10 -27 Q 0 -36 10 -27", INK, 3),
    "mouth_smug": stroke("M -11 -32 Q 1 -28 12 -38", INK, 3),
    "mouth_flat": stroke("M -9 -32 L 9 -32", INK, 3),
    "mouth_tongue": (f'<path d="M -7 -34 L 7 -34 L 7 -23 Q 7 -16 0 -16 Q -7 -16 -7 -23 Z" fill="{TONGUE}" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>'
                     + stroke("M 0 -31 L 0 -22", "#B83A5E", 1.6)
                     + stroke("M -12 -36 Q 0 -29 12 -36", INK, 3)),
    "mouth_yawn": (f'<ellipse cx="0" cy="-28" rx="9" ry="15" fill="{INK}"/>'
                   f'<ellipse cx="0" cy="-19" rx="5.5" ry="4" fill="{TONGUE}"/>'),
    "mouth_wavy": stroke("M -13 -32 q 3.25 -4 6.5 0 q 3.25 4 6.5 0 q 3.25 -4 6.5 0 q 3.25 4 6.5 0", INK, 2.6),
}

# ---------------------------------------------------------------- headset / props / fx
BAND = "M -98 -66 C -102 -162 102 -162 98 -66"
HEADSET = [
    ("headband", stroke(BAND, INK, 10) + stroke(BAND, "#5B3596", 6) + stroke("M -64 -128 C -30 -142 30 -142 64 -128", "#C9A6FF", 2, 'opacity="0.7"')),
    ("earcup_L", f'<rect x="-120" y="-88" width="26" height="46" rx="10" fill="#3A2160" stroke="{INK}" stroke-width="2.5"/><rect x="-96" y="-82" width="7" height="34" rx="3.5" fill="#C9A6FF"/>'),
    ("earcup_R", f'<rect x="94" y="-88" width="26" height="46" rx="10" fill="#3A2160" stroke="{INK}" stroke-width="2.5"/><rect x="89" y="-82" width="7" height="34" rx="3.5" fill="#C9A6FF"/>'),
    ("mic_boom", stroke("M -110 -44 Q -100 -14 -50 -24", INK, 4.5)),
    ("mic_tip", f'<circle cx="-47" cy="-24" r="7" fill="{INK}"/><circle cx="-49" cy="-26" r="2" fill="#C9A6FF"/>'),
]

KEYBOARD = (f'<polygon points="-80,18 80,18 96,50 -96,50" fill="#3A2160" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
            f'<line x1="-76" y1="27" x2="76" y2="27" stroke="#C9A6FF" stroke-width="5" stroke-dasharray="9 4"/>'
            f'<line x1="-82" y1="36" x2="82" y2="36" stroke="#C9A6FF" stroke-width="5" stroke-dasharray="9 4"/>'
            f'<rect x="-32" y="41" width="64" height="5" rx="2" fill="#C9A6FF"/>')

FX = {
    "fx_sparkles": star(-96, -118, 11) + star(-74, -140, 6) + star(98, -112, 9) + star(110, -88, 5),
    "fx_sweat": drop(76, -98, 1.6),
    "fx_anger": stroke("M 52 -116 q 8 2 8 10 M 70 -116 q -8 2 -8 10 M 52 -96 q 8 -2 8 -10 M 70 -96 q -8 -2 -8 -10", "#E0304F", 3.5),
    "fx_hearts": heart(-98, -112, 1.1) + heart(100, -120, 0.8) + heart(112, -92, 0.6),
    "fx_tears": drop(-30, -34, 1.1) + drop(30, -34, 1.1),
    "fx_zzz": stroke("M 66 -112 h 10 l -10 12 h 10", INK, 2.6) + stroke("M 84 -132 h 7 l -7 9 h 7", INK, 2.2)
              + stroke("M 98 -148 h 5 l -5 6 h 5", INK, 1.8),
    "fx_dizzy": stroke("M -46 -138 A 46 9 0 1 0 46 -138 A 46 9 0 1 0 -46 -138", "#C9A6FF", 1.8, 'stroke-dasharray="4 5"')
                + star(-40, -136, 6) + star(6, -129, 7) + star(42, -142, 5),
    "fx_shock": stroke("M 72 -116 l 9 -13 M 84 -106 l 14 -6 M 62 -122 l 3 -15", "#E0304F", 3.5)
                + stroke("M -72 -116 l -9 -13 M -84 -106 l -14 -6 M -62 -122 l -3 -15", "#E0304F", 3.5),
    "fx_cry": stroke("M -32 -40 Q -35 -22 -31 -4", "#7FC8FF", 7) + stroke("M 32 -40 Q 35 -22 31 -4", "#7FC8FF", 7)
              + stroke("M -33 -36 Q -35 -24 -33 -14", "#E3F4FF", 2.2) + stroke("M 31 -36 Q 33 -24 31 -14", "#E3F4FF", 2.2),
    "fx_question": stroke("M 72 -128 Q 72 -140 82 -140 Q 92 -140 92 -130 Q 92 -122 83 -119 L 83 -111", INK, 3.5)
                   + f'<circle cx="83" cy="-103" r="2.6" fill="{INK}"/>',
    "fx_puff": f'<ellipse cx="-52" cy="-32" rx="16" ry="9" fill="{BLUSH}" opacity="0.85"/>'
               f'<ellipse cx="52" cy="-32" rx="16" ry="9" fill="{BLUSH}" opacity="0.85"/>',
}

# ---------------------------------------------------------------- elements
ELEMENTS = {
    "fire": (dict(outer="#FFD3B5", core="#FF7A3D", line="#B4441A"),
             f'<path d="M -26 -112 C -34 -140 -16 -146 -14 -160 C -6 -146 0 -152 2 -178 C 12 -154 22 -152 28 -166 '
             f'C 34 -142 30 -124 22 -110 Z" fill="#FF5A36" stroke="#9A3412" stroke-width="3" stroke-linejoin="round"/>'
             f'<path d="M -12 -114 C -16 -132 -4 -138 2 -156 C 8 -138 16 -132 12 -114 Z" fill="#FFD84D"/>'
             f'<circle cx="-70" cy="-120" r="3.5" fill="#FFB020"/><circle cx="74" cy="-128" r="3" fill="#FF5A36"/><circle cx="-92" cy="-96" r="2.5" fill="#FF5A36"/>'),
    "ice": (dict(outer="#E8F7FF", core="#8CCBF2", line="#3B82B6"),
            ''.join(f'<polygon points="{p}" fill="#F2FBFF" stroke="#3B82B6" stroke-width="2.5" stroke-linejoin="round"/>'
                    for p in ["-48,-96 -64,-134 -30,-108", "-8,-124 2,-168 14,-123", "34,-110 62,-138 52,-94"])
            + stroke("M -60 -20 l 6 6 m 0 -6 l -6 6 M 56 -34 l 6 6 m 0 -6 l -6 6 M 20 -12 l 5 5 m 0 -5 l -5 5", "#FFFFFF", 2.2)),
    "water": (dict(outer="#C8E8FF", core="#3E9BE0", line="#1D4F91", core_extra='opacity="0.8"'),
              ''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="none" stroke="#fff" stroke-width="2.2" opacity="0.85"/>'
                      for x, y, r in [(-48, -16, 7), (40, -64, 5), (56, -16, 4), (-10, -86, 3.5), (12, -10, 3)])
              + stroke("M -64 -8 Q -42 -15 -20 -8 Q 2 -1 24 -8 Q 46 -14 64 -8", "#fff", 2.2, 'opacity="0.6"')),
    "earth": (dict(outer="#D8EEBC", core="#7CB342", line="#3F6212"),
              stroke("M 0 -124 C -2 -136 -2 -142 -4 -150", "#3F6212", 3)
              + '<path d="M -4 -148 C -22 -158 -32 -144 -24 -136 C -14 -133 -6 -140 -4 -148 Z" fill="#4CAF50" stroke="#2E5E14" stroke-width="2"/>'
              + '<path d="M -4 -144 C 12 -158 28 -146 20 -136 C 10 -132 0 -138 -4 -144 Z" fill="#66BB6A" stroke="#2E5E14" stroke-width="2"/>'
              + '<ellipse cx="-44" cy="-10" rx="16" ry="6" fill="#557F2A"/><ellipse cx="50" cy="-36" rx="10" ry="5" fill="#557F2A"/>'
              + '<ellipse cx="34" cy="-8" rx="8" ry="5.5" fill="#8D7B68" stroke="#4A3F35" stroke-width="1.6"/>'),
    "lightning": (dict(outer="#FFF4B8", core="#F5C518", line="#A16207"),
                  '<polygon points="6,-116 -12,-140 2,-140 -10,-168 22,-134 7,-134 19,-116" fill="#FFF3A0" stroke="#A16207" stroke-width="2.5" stroke-linejoin="round"/>'
                  + stroke("M -100 -60 l -12 -7 l 7 -3 l -10 -10", "#EAB308", 3)
                  + stroke("M 100 -54 l 12 -7 l -7 -3 l 10 -10", "#EAB308", 3)),
    "void": (dict(outer="#6B47A8", core="#2A1640", line="#1A0D2E"),
             ''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#F3E8FF" opacity="{o}"/>'
                     for x, y, r, o in [(-40, -30, 2.2, .9), (-12, -56, 1.5, .8), (20, -20, 2.6, .95), (52, -44, 1.6, .7),
                                        (-58, -14, 1.4, .7), (6, -40, 1.2, .6), (36, -60, 1.3, .7), (-26, -12, 1.5, .8)])
             + star(-6, -22, 5, "#F3E8FF", "#C9A6FF") + star(44, -26, 3.5, "#F3E8FF", "#C9A6FF")
             + stroke("M -92 -80 Q -110 -100 -98 -122", "#C9A6FF", 3, 'opacity="0.7"')
             + stroke("M 94 -84 Q 114 -106 100 -128", "#C9A6FF", 3, 'opacity="0.7"')),
}

# ---------------------------------------------------------------- melt form
MELT_LAYERS = [
    ("melt_shadow", '<ellipse cx="0" cy="8" rx="128" ry="8" fill="#000" opacity="0.15"/>'),
    ("melt_outer", f'<path d="{MELT}" fill="{PURPLE["outer"]}"/>'),
    ("melt_core", f'<path d="{MELT_CORE}" fill="{PURPLE["core"]}"/>'),
    ("melt_outline", f'<path d="{MELT}" fill="none" stroke="{PURPLE["line"]}" stroke-width="3.5" stroke-linejoin="round"/>'),
    ("melt_shine", '<ellipse cx="-34" cy="-46" rx="26" ry="5" fill="#fff" opacity="0.88"/><circle cx="46" cy="-34" r="4" fill="#fff" opacity="0.7"/>'),
    ("melt_face", stroke("M -36 -34 L -16 -27 L -36 -20", INK, 3.5) + stroke("M 36 -34 L 16 -27 L 36 -20", INK, 3.5)
     + f'<ellipse cx="0" cy="-14" rx="6" ry="5" fill="{INK}"/>' + drop(64, -60, 1.4)),
]


def tentacle_layers(kind, d):
    """Purple tentacles (visible) + one hidden recoloured pair per element."""
    out = [(f"tentacle_{kind}_L", tentacle(d, PURPLE), True), (f"tentacle_{kind}_R", tentacle(mirror(d), PURPLE), True)]
    for el, (colors, _) in ELEMENTS.items():
        out += [(f"tentacle_{kind}_L_{el}", tentacle(d, colors), False),
                (f"tentacle_{kind}_R_{el}", tentacle(mirror(d), colors), False)]
    return out


# ---------------------------------------------------------------- the full layer tree
def build_tree():
    """Bottom -> top. Each entry: (group_name, [(layer_name, svg, visible)], group_visible)."""
    eL, eR = eye_open("L"), eye_open("R")
    tree = [
        ("GROUND", [("shadow", '<ellipse cx="0" cy="8" rx="86" ry="9" fill="#000" opacity="0.15"/>', True)], True),
        ("MELT_FORM", [(n, s, True) for n, s in MELT_LAYERS], False),
        ("KEYBOARD", [("keyboard", KEYBOARD, True)], True),
        ("TENTACLES_TYPING", tentacle_layers("type", TENT_TYPE_L), True),
        ("TENTACLES_IDLE", tentacle_layers("idle", TENT_IDLE_L), False),
        ("BODY", [(n, s, True) for n, s in body_set(PURPLE)], True),
    ]
    for name, (colors, extras) in ELEMENTS.items():
        layers = [(n, s, True) for n, s in body_set(colors, f"{name}_")] + [(f"{name}_extras", extras, True)]
        tree.append((f"ELEMENT_{name.upper()}", layers, False))
    face = [
        ("blush_L", f'<ellipse cx="-54" cy="-36" rx="11" ry="5.5" fill="{BLUSH}" opacity="0.7"/>', True),
        ("blush_R", f'<ellipse cx="54" cy="-36" rx="11" ry="5.5" fill="{BLUSH}" opacity="0.7"/>', True),
    ]
    for side, e in (("L", eL), ("R", eR)):
        face += [(f"eye_{side}_white", e["white"], True), (f"eye_{side}_iris", e["iris"], True),
                 (f"eye_{side}_highlight", e["highlight"], True)]
        for kind in ("closed", "happy", "angry"):
            face.append((f"eye_{side}_{kind}", eye_line(kind, side), False))
        for kind in EYE_EXTRAS:
            face.append((f"eye_{side}_{kind}", eye_extra(kind, side), False))
    for n, s in MOUTH.items():
        face.append((n, s, n == "mouth_w"))
    tree.append(("FACE", face, True))
    tree.append(("HEADSET", [(n, s, True) for n, s in HEADSET], True))
    tree.append(("FX", [(n, s, False) for n, s in FX.items()], True))
    return tree


# ---------------------------------------------------------------- rendering
def render(fragments):
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{SIZE}" height="{SIZE}" viewBox="0 0 {SIZE} {SIZE}">'
           f'<g transform="translate({ORIGIN[0]},{ORIGIN[1]}) scale({SCALE})">{"".join(fragments)}</g></svg>')
    return Image.open(io.BytesIO(bytes(resvg_py.svg_to_bytes(svg_string=svg)))).convert("RGBA")


def compose(tree, show=None, hide=None):
    """Render a combination. show/hide override visibility by group or layer name."""
    show, hide = set(show or []), set(hide or [])
    frags = []
    for gname, layers, gvis in tree:
        g_on = (gvis or gname in show) and gname not in hide
        if not g_on:
            continue
        for lname, svg, lvis in layers:
            if (lvis or lname in show) and lname not in hide:
                frags.append(svg)
    return render(frags)


def write_json(tree, path):
    """Layer data for the live face tracker (tracker/app.js)."""
    data = [{"group": g, "visible": gv, "layers": [{"name": n, "svg": s, "visible": v} for n, s, v in layers]}
            for g, layers, gv in tree]
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f)


def write_psd(tree, path):
    psd = PSDImage.new("RGBA", (SIZE, SIZE))
    for gname, layers, gvis in tree:
        group = Group.new(psd, name=gname, open_folder=False)
        for lname, svg, lvis in layers:
            img = render([svg])
            bbox = img.getbbox()
            if not bbox:
                continue
            crop = img.crop(bbox)
            layer = PixelLayer.frompil(crop, group, name=lname, top=bbox[1], left=bbox[0])
            layer.visible = lvis
        group.visible = gvis
    psd.save(path)


# PNGtuber expression recipes: name -> (show, hide)
EYES_OPEN = ["eye_L_white", "eye_L_iris", "eye_L_highlight", "eye_R_white", "eye_R_iris", "eye_R_highlight"]


def eyes(kind):
    return [f"eye_L_{kind}", f"eye_R_{kind}"]


EXPRESSIONS = {
    "neutral": ([], [], "mouth_talk"),
    "blink": (eyes("closed"), EYES_OPEN, "mouth_talk"),
    "happy": (eyes("happy") + ["fx_sparkles"], EYES_OPEN, "mouth_talk"),
    "angry": (eyes("angry") + ["fx_anger", "mouth_o"], EYES_OPEN + ["mouth_w", "blush_L", "blush_R"], "mouth_shout"),
    "laugh": (eyes("happy") + ["mouth_grin"], EYES_OPEN + ["mouth_w"], "mouth_grin"),
    "love": (eyes("happy") + ["fx_hearts"], EYES_OPEN, "mouth_talk"),
    "sad": (eyes("closed") + ["fx_tears", "mouth_o"], EYES_OPEN + ["mouth_w"], "mouth_shout"),
    "nervous": (["fx_sweat", "mouth_o"], ["mouth_w"], "mouth_talk"),
}

CROP = (240, 450, 2760, 2650)  # fixed crop so every image lines up


def export_png(img, path):
    img.crop(CROP).resize((1260, 1100), Image.LANCZOS).save(path)


def main():
    os.makedirs(os.path.join(OUT, "pngtuber"), exist_ok=True)
    os.makedirs(os.path.join(OUT, "pngtuber", "elements"), exist_ok=True)
    tree = build_tree()
    write_json(tree, os.path.join(OUT, "layers.json"))
    if "--json-only" in sys.argv:
        print("wrote layers.json")
        return

    print("writing PSD ...")
    write_psd(tree, os.path.join(OUT, "PurpleSlime.psd"))

    thumbs = []
    for name, (show, hide, talk_mouth) in EXPRESSIONS.items():
        closed = compose(tree, show, hide)
        mouth_hide = [m for m in MOUTH if m != talk_mouth]
        opened = compose(tree, [s for s in show if s not in MOUTH] + [talk_mouth], hide + mouth_hide)
        export_png(closed, os.path.join(OUT, "pngtuber", f"{name}_closed.png"))
        export_png(opened, os.path.join(OUT, "pngtuber", f"{name}_open.png"))
        thumbs += [(f"{name} closed", closed), (f"{name} open", opened)]
        print("  ", name)

    melt = compose(tree, ["MELT_FORM"], ["BODY", "FACE", "HEADSET", "TENTACLES_TYPING", "KEYBOARD", "GROUND"])
    export_png(melt, os.path.join(OUT, "pngtuber", "melt.png"))
    thumbs.append(("melt", melt))

    idle = compose(tree, ["TENTACLES_IDLE"], ["TENTACLES_TYPING", "KEYBOARD"])
    export_png(idle, os.path.join(OUT, "pngtuber", "idle_no_desk.png"))
    thumbs.append(("idle no desk", idle))

    for el in ELEMENTS:
        g = f"ELEMENT_{el.upper()}"
        for state, extra_show, extra_hide in (("closed", [], []), ("open", ["mouth_talk"], ["mouth_w"])):
            img = compose(tree, [g, f"tentacle_type_L_{el}", f"tentacle_type_R_{el}"] + extra_show,
                          ["BODY", "tentacle_type_L", "tentacle_type_R"] + extra_hide)
            export_png(img, os.path.join(OUT, "pngtuber", "elements", f"{el}_{state}.png"))
            if state == "closed":
                thumbs.append((el, img))
        print("  ", el)

    # contact sheet
    cols, tw, th = 6, 390, 367
    rows = (len(thumbs) + cols - 1) // cols
    sheet = Image.new("RGBA", (cols * tw, rows * th), (40, 30, 56, 255))
    for i, (_, img) in enumerate(thumbs):
        t = img.crop(CROP).resize((tw, th), Image.LANCZOS)
        sheet.alpha_composite(t, ((i % cols) * tw, (i // cols) * th))
    sheet.save(os.path.join(OUT, "preview_sheet.png"))
    print("done ->", os.path.abspath(OUT))


if __name__ == "__main__":
    main()
