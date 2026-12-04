# Face-tracked Purple Slime: setup

## The studio app
`start_vtuber.bat` opens **Slime Studio** (`http://localhost:8795/tracker/control.html`):
tabs for **Look, Accessories, Hair, Expressions, Gestures, Effects, Settings**, plus a **live preview** of
exactly what OBS shows. Every change saves automatically and appears in OBS instantly.

- **Accessories:** hats/helmets (cap, beanie, wizard, top hat, cowboy, viking, hard hat, crown, any colour),
  side piece (tiny crown, bow, flower), unicorn horn / demon horns, angel or elemental halos, glasses
  (round, square, shades, goggles), masks (medical, ninja, fox, oni, hockey), coffee / energy cans on the desk or held.
- **Hair:** bangs, spiky, long, twin tails, ponytail, bob, messy, ahoge, slimy (jelly) or normal in any colour.
- **Expressions:** tick which ones are detected automatically + a sensitivity slider (fixes emotion spam).
- **Bongo typing:** a compact gaming keyboard (numbers, QWERTY/WASD, Shift, Ctrl, Space, Enter) + mouse, in front of the slime. A tentacle presses the real key you press
  (it lights up and its label pops up), the other moves the mouse with your cursor.
  **Privacy:** with exact keys on, viewers can read what you type. Untick **"Show exact keys"** in the studio
  (Look tab) before typing passwords: it switches to area-only (left/middle/right).
- **Elements:** Purple, Lava, Ice, Water, Rock, Plant, Lightning, Poison, Holy, Demonic, Void: the whole body
  becomes the material (molten lava with embers, bubbling water, rock with stones, leaves and vines, crackling
  bolts, toxic bubbles, holy light rays, demonic smoke...). The dark jelly core flows like a lava lamp.
- **Hair:** slimy hair is made of the slime itself and merges into the head (it takes the element's colours).

## Chat interaction
Slime Studio -> **Chat** tab.
- **Twitch**: type your channel name and press Connect (no login needed).
- **YouTube / TikTok / Kick**: install the free **Streamer.bot**, log in to your accounts there, make an Action with a
  **Fetch URL** sub-action `http://localhost:8795/chat?user=%user%&message=%rawInput%` and trigger it on each platform's Chat Message.
- Commands: `!pat !squish !stretch !boop (or !poke) !spin !jump !bonk`, `!tomato !heart !star`, `!confetti !fireworks !hearts !sparkles`,
  `!hat <name|off>`, `!glasses`, `!mask`, `!wings`, `!horns`, `!halo`, `!hair`, `!eyes`, `!element`, `!look <name>`, `!slime` (help).
- Outfit changes from chat are temporary (default 60 s) and every command has cooldowns; set both in the Chat tab.
  Each command shows a small "name did X" bubble above the slime. The Chat tab also has a "Try it" box.

## Looks
Slime Studio -> **Looks**: Mage, Knight, Demon Lord, Angel, Rogue, Thief, Assassin, Druid, Cyberpunk, Cowboy, Fairy,
Vampire, Lava Lord, Ice Princess, Gamer + seasonal (Halloween, Witch, Christmas, Birthday, New Year).
"Save current look" keeps your own (right-click a saved look to delete). Built-in looks live in `tracker/presets.json`.

## Rooms (the slime inside a fantasy world)
- Studio → **Looks** → **🏰 Room**, then pick a room (or "No room" to go back to just the slime).
- OBS: the slime Browser Source must be **1920 × 1080**, URL `http://127.0.0.1:8795/tracker/?scene`, stretched over the whole screen.
  Without `?scene` the source shows only the slime as before.
- The slime sits on a seat behind a table in every room. Only the **🎮 Gamer Den** keeps the keyboard, mouse and lean-in zoom;
  everywhere else they're off (the slime stays the same size).
- Everything moves a little with your head (depth), and windows follow your real clock (or pick Day / Dusk / Night).

| Room | What's there | Commands (Studio buttons or chat) |
|---|---|---|
| 📚 Castle Library | velvet armchair, the slime reads a thick book and turns pages, candles and books floating all around the room, owl | `!book` `!page` `!candles` `!owl` `!chaos` |
| 🗝️ Dungeon | rickety chair, barred cell, flickering torches, chains, barrels, treasure, dripping water, rat | `!torch` `!chest` `!rat` `!eyes` |
| 🏰 Great Hall | dark throne room: the slime sits on a throne at the top of the stairs, blue-flame braziers, mist | `!fanfare` `!knight` `!flames` |
| 🌄 Fantasy Field | the slime sits on a picnic mat in the grass; floating islands, waterfalls, castle, trees, butterflies, fireflies at night | `!rain` `!rainbow` `!wind` `!bunny` `!butterflies` |
| 🎮 Gamer Den | gaming chair, RGB lights, neon GG sign, fairy lights, sleepy cat, potion fridge | `!rgb` `!gg` `!cat` `!lights` |

All rooms: `!day` `!dusk` `!night` change the window for 5 minutes.

**Painted art:** each room loads its painted layers from `tracker/rooms/art/<room>/` (`back_day/dusk/night.png`, `seat.png`, `front.png`, plus extras like the banner, feast, trees and cat).
oomsrt\<room>\` (`back_day/dusk/night.png`, `seat.png`, `front.png`, plus extras like the banner, feast, trees and cat).
The moving bits (flames, lights, dust, owl, books, rain, butterflies…) are drawn on top in code. Delete a file and that layer falls back to the drawn version.
To add a new image: `python tracker/art_import.py <image> <room> <name>` (add `--key` for a green-screen cut-out, `--magenta` for a magenta one).

## Little extras
- Hats, horns, glasses and halos **bounce** and lag when you move; wings flap.
- **Idle personality**: when you're quiet and still it looks around, stretches, bounces, hums or sips its drink.
- **Sound effects** (squish, boing, pop, splat...) play from the OBS source; tick "Control audio via OBS" on it. Volume in Settings.
- **Mouth lip-sync** follows your vowels (wide "ee" vs round "oo") from the mic.

## Teach the slime YOUR faces (recommended)
Studio -> Expressions tab (or the Test Lab): click **Teach neutral** with a relaxed face, then **Teach** next to any
expression and hold your version of it for 2 seconds after "Hold it!". The slime then copies whichever taught face
you're closest to, instead of generic thresholds. You can also teach love, cry, nervous, sleepy, wink and starstruck.
Re-teach anytime; "Forget this person's faces" goes back to the built-in detection.

**Someone else using the slime?** Pick **Whose face → ➕ New person**, then they teach neutral + their faces.
Everyone's taught faces are kept separately; switch with the "Whose face" picker (Studio or Test Lab).
Tip: teach every expression you plan to use. The slime picks the taught face you're closest to, so
similar faces (happy / laugh, surprised / shocked) are told apart best when both are taught.

## New in this version
- **Setup tab** in Slime Studio shows live status: server, OBS slime page, face found, calibrated, microphone.
- **Expressions tab → Live check**: every automatic expression with *what to do* and a live bar (full/green = triggers). Switch off ones you don't want.
- **Eye styles** (Look tab): round, big anime, cat, dot, slime slits.
- **Play with the slime** (Home tab): a big hand pats the head, a finger pokes a dent into the side, two hands squish it from the sides, a squeaky rubber hammer bonks it flat (it rebounds, dizzy). You can also throw a tomato / heart / star.
- **Customize tab**: pick a part from the buttons at the top (each shows what is on now); only that part opens below.
- **Hair**: "Slimy" hair is made of slime. "Wig" is anime hair worn on the head: the fringe goes over the face and the back hangs behind.
- **AFK**: the slime falls asleep when you leave the camera for ~8 seconds (Settings).
- **Test Lab**: `testlab\start_testlab.bat` in this folder shows your camera + slime side by side with a checklist and a copyable report. Close OBS first.

## Every stream
1. **Close OBS** if it's open.
2. Double-click **`start_vtuber.bat`** (in this vtuber folder, `D:\GreEeD\vtuber`). It:
   - starts the slime server (a small minimized window; keep it open)
   - opens the control panel in your browser
   - starts OBS with webcam access turned on
3. Look at your webcam **normally, with a neutral face**, for 1 second when the slime appears.
   It learns your neutral head position *and* your neutral face (so smiles, frowns etc. are
   measured against YOUR face, glasses included). Press **Recalibrate** any time it feels off.

## One-time OBS setup
1. In your **game** scene: **+** > **Browser**, name it `Slime`.
2. URL `http://localhost:8795/tracker/`, Width `1080`, Height `860`.
   Untick **Shutdown source when not visible** and **Refresh browser when scene becomes active**.
3. Drag/resize the slime into a corner. Hide the old `Game Capture 2` (veadotube).

After updates: double-click the Slime source > **Refresh cache of current page**.

## What happens automatically
| You do | Slime does |
|---|---|
| Turn / tilt / nod your head | Leans, turns (fake 3D), nods and sloshes like jelly |
| Lean back / come closer to the camera | Slime moves back (smaller) / comes forward (bigger) |
| Shake your head really hard | Gets **dizzy** (spiral eyes) for a moment |
| Blink | Animated blink (lid closes and opens); also blinks on its own now and then, with little eye movements |
| Talk | Mouth moves with your **mic** (adapts to background noise automatically) |
| Open your mouth wide (no sound) | Camera opens the mouth too |
| Smile | Happy ^^ |
| Smile + mouth open | Laughs, bounces, cheers with its tentacles |
| One-sided smile | Smug |
| Frown with brows down | Angry > < with anger mark |
| Raised brows + open mouth / wide eyes | Surprised |
| Sad mouth (corners down) | Sad with tears |
| Pucker lips | Kiss with hearts |
| Puff your cheeks | Puffs up bigger |
| Wide-open eyes | Slime eyes get bigger |
| Big mouth open + wide eyes | Shocked |
| Yawn (big mouth, squinty eyes) | Yawns and stretches |
| One eyebrow raised | Confused, with a question mark |
| Squint | Suspicious |
| Peace sign / thumbs up / middle finger to the camera | A tentacle brings a jelly hand in front of its body with the same sign (middle finger pushed towards the camera) and holds it until you lower your hand |
| Flat hand at your forehead | Salutes (stays until you lower your hand) |
| Stick your tongue out | Cheeky wink + tongue out |
| Type or use the mouse | Tentacles slide out to the keyboard and tap along |
| Stop typing ~1.5 s | Tentacles melt back into the body |

## Controls
- **Control panel:** `http://localhost:8795/tracker/control.html`
- There are no keyboard shortcuts: everything (expressions, effects, looks, privacy toggle) is in the studio app.

Privacy: typing detection only sends "a key was pressed", never which key. Everything stays on your PC.

## Troubleshooting
- **Red error box / no movement in OBS:** OBS wasn't started by `start_vtuber.bat`. Close OBS and use the bat.
- **Webcam busy:** only one app can use the webcam. Close other camera apps.
- **An emotion triggers too easily / not at all:** open `http://localhost:8795/tracker/?debug` in Chrome
  and watch the numbers (smile, browDown, ...) while you make the face; tell Claude the values.
- **Mouth moves from background noise:** control panel > *Mic less sensitive*. **Not enough:** *Mic more sensitive*.
  The debug view shows `mic NOT AVAILABLE` if OBS couldn't open your mic (then the camera drives the mouth).
- **Hand signs not picked up:** keep the whole hand in the webcam view, palm/back facing the camera, fingers clearly apart.
  The debug view shows what it sees per hand (e.g. `hand R: peace -> peace`).
- **Tongue-out not detected:** it works by colour under your lip, so it needs decent light. Recalibrate (studio app, top bar)
  with your mouth closed, then try again. Debug shows the `tongue` value; tell Claude what it reads.
- **Slime turns the wrong way:** open the tracker page and press **F10** (mirror flip).
- **Try it without a camera:** `http://localhost:8795/tracker/?demo&debug`
- Needs internet each session (the face-tracking model loads from Google's CDN).
