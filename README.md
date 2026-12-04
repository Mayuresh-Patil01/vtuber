# Slime VTuber

**Start:** double-click `start_vtuber.bat` (with OBS closed). It starts the slime server, opens Slime Studio and starts OBS with
webcam access. Keep the minimized "Slime server" window open while you stream.

| What | Where |
|---|---|
| Slime Studio (change everything) | http://127.0.0.1:8795/tracker/control.html |
| OBS Browser Source, 1920 × 1080 | `http://127.0.0.1:8795/tracker/?scene` |
| Old drawn art instead of painted | add `&drawn` to the OBS URL |
| Is it running? | http://127.0.0.1:8795/health |

**Stop:** `stop_vtuber.bat`. Status of everything (YouTube, Kick, phone): http://localhost:8790

Full guide: [SETUP.md](SETUP.md). Going live, Kick and the phone: [INTEGRATION.md](INTEGRATION.md).

## Needs
Windows, Python 3 (tick "Add to PATH"), OBS Studio, a webcam, and internet (face tracking loads from a CDN when the page opens).
Optional: `python -m pip install keyboard` so the slime types when you type.

## Files
```
start_vtuber.bat      one-click launcher   ("start_vtuber.bat server" = server only, for other launchers)
tracker/
  server.py           local server: settings, commands, chat, phone API. Only answers this PC.
  app.js              tracking, jelly physics, expressions, drawing
  accessories.js      drawn accessories        painted.js  painted accessories, eyes, body + where each piece sits
  items/*.png         painted pieces           sheet_cut.py  cuts painted sheets into items/
  scene.js, scene_kit.js, rooms/               the five rooms and their art
  control.html        Slime Studio
  presets.json        built-in looks
  config.json         YOUR settings and taught faces   (config.json.backup = copy from the last start)
link/                 Slime Link: YouTube chat, Kick title, phone page
slime_output/         the base slime drawing
```

## Backup
Copy `tracker/config.json` somewhere safe: it holds your taught faces, saved looks and settings. If it ever gets damaged, the
server keeps the broken file, and loads `config.json.backup` by itself.

## If something is wrong
- **Face not tracked:** start OBS through the bat, and close other apps using the webcam. The page retries every 15 seconds.
- **"Port 8795 is already in use":** the slime server is already running. That's fine.
- **Changes don't show in OBS:** right-click the Browser Source → *Refresh cache of current page*.
