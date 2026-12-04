# Room art prompts (for ChatGPT image generation)

The rooms are built in **layers**, so the slime can sit *between* them and things can move:

```
back plate   (the room)        <- behind everything
seat         (chair / throne)  <- right behind the slime
  🫧 slime
table        (front edge)      <- in front of the slime
```

On top of your pictures I'll keep the **animated bits** in code (flames, light flicker, dust, rain, the owl blinking, the cat, coins…), lined up with your art.
So the pictures should be **calm and still**, and leave room for those.

---

## How to generate (read once)

1. **Size:** pick **Landscape** (ChatGPT gives 1536×1024). I crop it to 16:9, so keep important things away from the very top and bottom edges.
2. **Start every room's chat with the STYLE block below**, and upload a screenshot of the slime (Studio preview) so the line art matches.
3. Make the **day** back plate first. For dusk and night, **edit that same image**:
   > Edit this image: keep the exact same composition, camera, and every object in the same place. Change only the time of day to **night** (moonlight through the windows, cooler blue shadows, warm light only from fire sources).
4. **Seat** and **table** need a **transparent background**. If ChatGPT draws a grey checkerboard instead of real transparency, reply:
   > Make the background truly transparent (alpha channel PNG), not a checkerboard pattern.
5. Save files here, with exactly these names:
   `VTUBE\tracker\rooms\art\<room>\back_day.png`, `back_dusk.png`, `back_night.png`, `seat.png`, `front.png` (+ any sprites).
   Rooms: `library`, `dungeon`, `hall`, `field`, `den`.

### STYLE block (paste at the top of every prompt)

> Cozy fantasy anime illustration for a VTuber stream background. Clean dark-brown line art with soft painterly cel shading, rich atmospheric lighting with gentle bloom on light sources, soft ambient occlusion and contact shadows under every object, subtle texture on stone, wood and fabric, saturated but harmonious colours. Straight-on front view from seated eye level, one-point perspective, symmetrical composition, landscape 16:9. No people, no characters, no animals, no text, no letters, no logos, no watermark, no UI, no frame.

### LAYOUT rule (add to every back plate)

> Keep the centre of the image — the middle third from left to right, between 25% and 80% of the height — calm and uncluttered: only plain wall or background there, because a character sits in that spot. The bottom 20% will be hidden behind a table, so it can be simple floor in shadow.

---

## 📚 Castle Library

**back_day.png**
> [STYLE] [LAYOUT] The interior of an old castle library. One tall gothic arched window in the exact centre of the back wall (from 10% to 60% of the height), with stone tracery and a deep stone window sill, looking out at distant blue mountains and a small castle on a hill under a bright daytime sky; soft volumetric light beams fall diagonally from the window. Purple-grey stone block walls. Two tall dark-wood bookshelves fill the left quarter and right quarter of the image from floor to near the ceiling, packed with leather books in deep red, blue, green and gold, with a few glowing potion bottles and crystals between them; the top of the left bookshelf is a flat ledge (empty). A wooden library ladder leans on the right bookshelf. The upper middle air is empty and dark (no candles, no chandelier). Warm candle-coloured ambient light mixed with cool daylight from the window.

**seat.png**
> [STYLE] A single tall high-backed antique library armchair seen exactly from the front, isolated on a transparent background. Carved dark walnut frame with round finials on both top posts and a small gold scroll ornament at the top centre; the backrest is deep plum-purple tufted velvet with gold buttons. Show only the backrest and the posts down to the bottom edge; the seat cushion is not visible. Centred, symmetrical, the chair fills about 25% of the image width and 70% of the height, bottom edge touching the bottom of the image.

**front.png**
> [STYLE] The front edge of a long antique wooden reading desk spanning the full width of the image, seen straight on, isolated on a transparent background (everything above the desk is transparent). The desk top is a thin strip with a polished edge at 78% of the image height; below it a carved wooden front panel with rectangular inset panels runs to the bottom edge. On the far left of the desk top: a stack of three old books with a small crystal ball on top, and an ink pot with a white feather quill. On the far right: an open magic spellbook with violet glyphs and a three-armed brass candelabra with unlit candles (wicks only, no flames). The middle 60% of the desk top is completely empty.

---

## 🗝️ Dungeon

**back_day.png** (the dungeon has no window, so one version is enough — name it `back_day.png`)
> [STYLE] [LAYOUT] A torch-lit medieval dungeon vault. Thick grey-purple stone block walls with moss at the bottom, cracks and dark water stains; heavy wooden ceiling beams across the top. In the exact centre of the back wall: a stone archway (from 13% to 80% of the height) closed by a barred iron cell door, with pitch-black darkness behind the bars. Two empty iron wall torch sconces at 27% and 73% of the width, at 37% of the height (wooden torch heads with no fire). Iron chains hang from the ceiling at 20% and 80% of the width. Bottom-left: two wooden barrels with iron hoops and a wooden crate stacked on top. Bottom-right: a pile of gold coins and colourful gems. Dusty cobwebs in both upper corners. Warm orange light pools around the sconces, cold blue-purple shadows elsewhere.

**seat.png**
> [STYLE] A rickety old wooden chair seen exactly from the front, isolated on a transparent background: two rough square posts with round tops, four uneven horizontal planks as the backrest with iron nails and one crack. Only the backrest and posts down to the bottom edge. Centred, about 25% of the image width and 60% of the height, touching the bottom edge.

**front.png**
> [STYLE] The front edge of a rough wooden dungeon table spanning the full width, seen straight on, transparent above it. Thick dark planks with gaps and iron nails; table top edge at 78% of the image height. Far left of the table: a small iron lantern (unlit glass) and a pewter tankard. Far right: two dice, a dagger stuck point-down in the wood, and a rolled treasure map. The middle 60% of the tabletop is empty.

**Extra sprites (transparent):** `chest_closed.png`, `chest_open.png` (same wooden treasure chest with gold bands, front view, the open one glowing gold inside).

---

## 🏰 Great Hall

**back_day.png** (+ dusk / night edits)
> [STYLE] [LAYOUT] The grand throne hall of a fantasy castle. A huge round stained-glass rose window at the top centre (from 5% to 40% of the height) in red, blue, gold and violet glass, casting soft coloured light beams down into the hall. Two tall narrow gothic lancet windows at 21% and 79% of the width showing a blue daytime sky and far mountains. Four massive carved stone pillars at 9%, 34%, 66% and 91% of the width. Warm beige-grey stone walls. Two iron ring chandeliers with candles hang at 21% and 79% of the width near the top. Do NOT draw banners or flags. Warm golden ambient light.

**seat.png**
> [STYLE] A grand royal throne seen exactly from the front, isolated on a transparent background: tall pointed backrest with an ornate gold frame, a small gold crown and a blue gemstone at the top, deep crimson velvet panel in the middle, gold armrests on both sides. Only the backrest and armrests down to the bottom edge. Centred, about 30% of the image width and 80% of the height, touching the bottom edge.

**front.png**
> [STYLE] The front of a royal banquet table spanning the full width, seen straight on, transparent above it. Rich crimson tablecloth with gold trim and gold tassels along the hem, draping in soft folds to the bottom edge; table top at 78% of the image height. Far left: a golden bowl of apples, oranges and grapes, and a golden goblet. Far right: a golden goblet and a three-armed gold candelabra with lit candles. The middle 60% of the table is empty.

**Extra sprites (transparent):** `banner.png` (one tall hanging crimson banner with gold trim and a gold crowned-slime-blob emblem, on a gold rod, front view), `roast.png` (roast chicken on a white plate), `cake.png` (small pink layered cake with cherries and one candle).

---

## 🌄 Fantasy Field

**back_day.png** (+ dusk / night edits)
> [STYLE] [LAYOUT] A sunny fantasy landscape seen from a hilltop. Bright blue sky with big soft shaded clouds. Distant snow-capped mountains in pale blue haze. Two small floating rock islands with grass and a tree on top: one at upper-left (20% width) and one at upper-right (78% width), each with a thin waterfall spilling off its edge. A fairytale castle with purple conical roofs on a green hill at 70% of the width, mid-distance. Rolling green hills with a winding dirt path and small round trees. Lush grass with tiny wildflowers in the lower part. Leave the far left 12% and far right 12% simpler (big trees will be placed there).

**trees.png** (extra layer, transparent)
> [STYLE] Two large leafy fantasy trees framing a scene, isolated on a transparent background: one tree on the far left edge and one on the far right edge, trunks rising from the bottom, big rounded canopies reaching in from the top corners. The whole middle 75% of the image is completely transparent.

**seat.png**
> [STYLE] A rustic light-wood garden chair seen exactly from the front, isolated on a transparent background: curved top rail, vertical round spindles, two posts with round tops. Only the backrest and posts down to the bottom edge. Centred, about 25% of the image width and 60% of the height, touching the bottom edge.

**front.png**
> [STYLE] The front of a picnic table spanning the full width, seen straight on, transparent above it. Covered with a red-and-white checked tablecloth that hangs down with a scalloped hem; below the cloth, a strip of tall grass along the bottom edge. Table top at 78% of the image height. Far left: a woven picnic basket with a red cloth and an apple. Far right: a white teapot, a teacup and a glass jar of wildflowers. The middle 60% of the table is empty.

---

## 🎮 Gamer Den

**back_night.png** (+ a `back_day.png` edit if you like)
> [STYLE] [LAYOUT] A cosy fantasy tower bedroom turned into a gaming den, at night. Warm dark purple-brown wooden plank walls with thick wooden support beams. A round porthole window on the right (centred at 78% of the width, 28% of the height) showing a starry night sky, a full moon and a distant castle. A dark purple tapestry with a gold dragon silhouette hangs at 65% of the width. On the left wall: two wooden shelves with a gold trophy, a small sword, a crystal ball, potted plant, books and small cute slime figurines; above them an empty patch of wall (a neon sign goes there). Bottom-left: the corner of a bed with a lavender blanket, pillows and a purple slime plushie. Bottom-right: a small glass-door mini fridge full of glowing colourful potion cans. Strings of warm fairy lights along the top. Moody: mostly dark, lit by warm fairy lights and a soft purple glow.

**seat.png**
> [STYLE] A gaming chair seen exactly from the front, isolated on a transparent background: tall black racing-style backrest with purple centre panel, purple stitching, a black headrest pillow with a small purple slime-drop logo, side wings. Only the backrest down to the bottom edge. Centred, about 25% of the image width and 70% of the height, touching the bottom edge.

**front.png**
> [STYLE] The front edge of a dark modern wooden gaming desk spanning the full width, seen straight on, transparent above it. A thin dark desk top at 78% of the image height with a glowing RGB light strip along its front edge; dark front panel below. Far left: a white mug with a purple slime logo, steaming. Far right: a pink energy potion can and a cute blue slime plushie with little ears. The middle 60% of the desk is empty (the slime's keyboard and mouse go there).

**Extra sprites (transparent):** `cat_sleep.png`, `cat_awake.png` (an orange tabby cat curled up asleep / the same cat lifting its head with green eyes open, side view).

---

## Nice-to-have sprites (any room, transparent PNG)

These replace my drawn versions if you make them; skip any you like.

| File | Prompt idea |
|---|---|
| `owl_open.png`, `owl_blink.png` | small cute brown owl sitting, front view, eyes open / eyes closed |
| `book_fly.png` | an open old book with pages spread like wings, front view |
| `rat.png` | small grey cartoon rat running, side view facing right |
| `bunny.png` | small white bunny mid-hop, side view facing left |
| `knight.png` | tiny cute armoured knight with red plume walking, side view facing right |
| `butterfly.png` | single colourful butterfly, top view, wings open |

---

## What I need back from you

- The files, saved in `tracker\rooms\art\<room>\` with the names above (any you don't make, I keep my drawn version).
- Tell me when they're in. I'll load them as the layers, line up the animated bits (flames on the torches and candles, owl on the shelf, window light, rain, etc.) and adjust the shading overlays so they don't fight the painting.
