# How everything fits together

`start_vtuber.bat` starts whatever isn't running yet: slime server → Slime Link → PhoneBox → Slime Studio → OBS (with webcam access).
Running it again is safe. `stop_vtuber.bat` stops the slime server and Slime Link.

| Program | Port | Job |
|---|---|---|
| Slime server (`tracker/server.py`) | 8795 | the slime, Studio, OBS page |
| Slime Link (`link/link.py`) | 8790 | status page; YouTube chat → phone and slime; YouTube title/tags → Kick |
| Slime Link phone API | 8791 | only through the USB cable (`adb reverse`), locked with a key |
| PhoneBox | 8765 | shows the Stream page on the phone |
| Test Lab | 8796 | separate |

Slime Link replaces Stream Prep (both use 8790: don't run the two together). It reuses Stream Prep's sign-ins in
`%LOCALAPPDATA%\StreamPrep` (an app-data folder: keep it). Its Python environment is `%LOCALAPPDATA%\SlimeLink\venv`;
the launcher installs it on the first start if it is missing. The old Stream Prep project is retired.

## Going live
1. Prepare title, thumbnail, tags and the rest in **YouTube Studio**.
2. Run `start_vtuber.bat` (or ▶ Start everything on the phone), go live in OBS (YouTube + the multi-RTMP copy to Kick).
3. Within about a minute Kick gets the same title and tags. Edit them on YouTube while live and Kick follows.
   A description line like `Game: GTA V` also sets Kick's category (it must be the exact Kick name).
   Kick has no way for apps to upload a thumbnail. Turn the copying off at http://localhost:8790.

## The phone's Stream page
Live OBS picture (what viewers get, without YouTube's delay), stream health, YouTube chat, and six buttons:
**Keys** (hide/show what you type; red = viewers can read it) · **Room** · **Look** · **Hype!** · **Surprise** · **Fix face** (recalibrate).
Below them, **✂️ Clip last 3 min** (works even when the slime is off):
- OBS saves its replay buffer, the last 3 minutes, to the OBS recordings folder as "Replay …mp4".
- Slime Link appends the moment to `D:\GreEeD\studio\media\clips\markers.jsonl`: time, stream time, YouTube video id, the replay file or why it failed, and the chat from those 3 minutes. A press is always logged, even if OBS is closed.
- While you are live, Slime Link keeps the replay buffer running, starting it if needed. It never changes OBS settings: the 3-minute length is set once in OBS (Settings → Output → Replay Buffer).
- Studio reads the log: `greeed marks` lists the marks, and `greeed marks grab N` cuts the moment from the VOD.
- Code: `link/clips.py`, tests in `link/test_clips.py` (`python -m pytest link/test_clips.py` with any Python that has pytest).
- Optional: set `"link": {"clip_log": "<path>"}` in Slime Link's config to log somewhere else.
After editing `link/phone-widget.html` run `install_phone_page.py` again with the same Python as Slime Link (PhoneBox's settings are backed up first).

## Good to know
- YouTube sign-in expires about every 7 days while the Google app is in "Testing": http://localhost:8790 → Connect YouTube.
- YouTube chat can be up to ~10 s late; that keeps it inside the free daily limit.
- Kick chat isn't read (Kick sends it only to public web servers).
- The slime server answers only this PC. Don't open it to the network: it also carries key presses.

## Chat bot (YouTube)
http://localhost:8790/bot: switch it on/off, edit commands and reminders, set limits. It posts as your channel and only while you are live.
`!commands` lists everything, including what the current room can do. Info commands: `!uptime !title !specs !slime !sub`, plus your own.
Each message costs 50 of YouTube's 10,000 free daily units (reading chat uses about 1,800 an hour), so the bot has a daily allowance,
keeps some for commands, and reads chat less often near the limit. Settings are in `%LOCALAPPDATA%\StreamPrep\bot.json`.

Since 2026-12-01 Kick is off: the OBS plugin is disabled and the title copying is switched off.
