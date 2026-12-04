# Purple Slime VTuber: Design + PSD Layer Plan (v2)

## The character
- **Round, glassy jelly slime** (dome shape, wider than tall, flat-ish bottom)
- **Purple** theme: light see-through outer jelly + darker inner core
- **Headset + mic** (gamer streamer slime)
- **Tentacle hands** that come out of the sides (typing, waving, holding things)
- Signature forms: normal, **melt / puddle** form
- Expressions (from your sketch): happy ^^, sparkle eyes, angry >< shout, laughing, melt-tired

## Color palette
| Part | Color |
|---|---|
| Outer jelly (light) | `#DCC8F7` |
| Inner core (darker) | `#A47BE3` |
| Outline | `#6E44B8` |
| Highlights / shine | `#FFFFFF` (80-90% opacity) + small `#EEE4FC` dot |
| Face lines / eyes | `#2A1640` (very dark purple, not pure black) |
| Blush | `#FF9EC7` (70% opacity) |
| Headset | `#3A2160` body, `#5B3596` band, `#C9A6FF` cushion accent |
| Mouth inside / tongue | `#2A1640` / `#E0567A` |

## How to get the glassy jelly look (like your references)
1. `jelly_outer`: flat light purple, the whole round shape
2. `jelly_core`: darker purple blob in the **lower 2/3**, with a soft bump on top
   (it should NOT touch the outline on the top; leave a light band around it)
3. `shine_big`: a wide white oval near the top, slightly tilted
4. `shine_side`: a thin white streak on the upper-left edge
5. `shine_dot`: a small light dot on the core, upper-right
6. `rim_light`: a thin lighter line just inside the bottom edge
7. `outline`: on top of everything (or try no outline + darker edge, like the references)

## Canvas setup (Krita / MediBang / Clip Studio)
- Canvas: **3000 x 3000 px**, 300 DPI, transparent background
- Slime fills about 60% of the canvas (leave room for tentacles + headset)
- Every moving part = **own layer**, never merged
- Paint **extra hidden area** under moving parts (jelly color under the eyes,
  core extends a bit under the tentacle roots) so no holes appear when they move
- Save as **.psd**

## Layer structure (top of list = drawn on top)

```
📁 FX                         (hotkey toggles)
   ├─ sparkles
   ├─ sweat_drop
   ├─ anger_marks
   ├─ hearts
   └─ tears_L / tears_R
📁 TENTACLE_R                 (in front of body)
   ├─ tentacle_R_tip
   ├─ tentacle_R_mid
   └─ tentacle_R_root         ← split in 3 parts so it can bend
📁 TENTACLE_L                 (same as right)
📁 HEADSET                    (toggle: on / off)
   ├─ mic_tip
   ├─ mic_boom
   ├─ earcup_R  (+ cushion_R)
   ├─ earcup_L  (+ cushion_L)
   └─ headband                ← behind/over the top of the head
📁 FACE
   ├─ blush_L / blush_R
   ├─ 📁 EYE_L
   │    ├─ eye_L_open_white   (sparkle eyes: light ring)
   │    ├─ eye_L_iris         ← moves when you look around
   │    ├─ eye_L_highlight
   │    ├─ eye_L_lid          ← for blinking
   │    ├─ eye_L_happy  (^ arc)
   │    └─ eye_L_angry  (> shape)
   ├─ 📁 EYE_R  (mirror of left)
   └─ 📁 MOUTH
        ├─ mouth_cat_w        (ω shape, default)
        ├─ mouth_open_outline
        ├─ mouth_tongue
        └─ mouth_inside
📁 BODY
   ├─ shine_dot
   ├─ shine_side
   ├─ shine_big
   ├─ outline
   ├─ rim_light
   ├─ jelly_core              ← darker inner purple
   └─ jelly_outer             ← light outer purple
📁 MELT_FORM                  (hidden; whole slime as a puddle, toggled)
📁 DESK_PROPS                 (optional, can be a VTube Studio Item instead)
   └─ keyboard
📁 GROUND
   └─ shadow_ellipse
```

## Element variants (keep purple as the base!)
Each element = a recolor of `jelly_outer` + `jelly_core` + a few extra pieces.
Draw them as extra layers inside the BODY folder (hidden by default):

| Element | Outer / Core colors | Extra pieces |
|---|---|---|
| Fire | `#FFC9A8` / `#FF7A3D` | flame curl on top, embers |
| Ice | `#E3F4FF` / `#8CCBF2` | crystal spikes, frost marks |
| Water | `#BFE3FF` / `#3E9BE0` (more transparent) | bubbles inside |
| Earth | `#D3EBB5` / `#7CB342` | leaf sprout, moss, pebble |
| Lightning | `#FFF1A8` / `#F5C518` | bolt curl, sparks |
| Shadow / void (bonus, fits purple) | `#5B3596` / `#2A1640` | glowing eyes, wisps |

In Live2D: one parameter per element (0 = off, 1 = on). In VTube Studio: one hotkey each.

## Game costumes
Separate PNGs loaded as **VTube Studio Items** (no re-rigging):
wizard hat, crown, helmet, sword held in a tentacle, controller, potion, etc.

## Rig checklist (Live2D, later)
- [ ] Head X/Y: jelly squishes and leans, face + core slide with it (fake 3D)
- [ ] Body tilt
- [ ] Breathing: gentle squash and stretch loop
- [ ] Eye open/close, eye ball X/Y, happy / angry eye swaps
- [ ] Mouth open + mouth form
- [ ] Tentacles: idle wave + a "typing" animation
- [ ] Physics: jelly wobble, tentacle sway, shine follows movement
- [ ] Toggles: headset, melt form, each element, each FX
