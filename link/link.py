"""Slime Link: joins the slime, YouTube, Kick, OBS and the phone (PhoneBox).

- YouTube chat  -> phone, and "!commands" -> slime
- YouTube title + tags of the live stream -> Kick (while you are live, whenever you change them)
- OBS program preview + slime buttons + ✂️ Clip (OBS replay buffer + clip log) -> phone, over the USB cable only

http://localhost:8790  status page on this PC (also where Kick sends its sign-in back)
http://127.0.0.1:8791  phone API; `adb reverse` makes it reachable from the phone's own localhost. Needs the access key.
"""
import base64
import collections
import datetime as dt
import hmac
import json
import logging
import os
import random
import re
import socket
import subprocess
import sys
import threading
import time
import urllib.parse
import webbrowser

import requests
from flask import Flask, Response, abort, jsonify, redirect, request
from werkzeug.serving import make_server

import bot
import clips
import kick_client
import obs_client
import store
import youtube_client

PORT, PHONE_PORT = 8790, 8791
SLIME = os.environ.get("SLIME_URL", "http://127.0.0.1:8795")
KICK_TITLE_MAX = 140


# ------------------------------------------------------------------ slime
def slime(path, **params):
    r = requests.get(SLIME + path, params=params, timeout=3)
    r.raise_for_status()
    return r.json() if r.content else None


_actions = {"at": 0.0, "list": []}


def actions():
    if time.time() - _actions["at"] > 4:
        _actions.update(at=time.time(), list=slime("/actions"))
    return _actions["list"]


def press(action_id):
    """Only things the slime itself lists as buttons can be pressed from the phone."""
    if action_id not in {a["id"] for a in actions()}:
        abort(400, "Unknown button.")
    slime("/cmd", c=action_id)
    _actions["at"] = 0


_hype_lock = threading.Lock()


def hype():
    """Confetti + starry eyes for a few seconds."""
    if not _hype_lock.acquire(blocking=False):
        return

    def run():
        try:
            slime("/cmd", c="expr:auto")
            slime("/cmd", c="expr:starstruck")
            for fx in ("fx:confetti", "fx:fireworks", "fx:confetti"):
                slime("/cmd", c=fx)
                time.sleep(1.4)
            slime("/cmd", c="expr:auto")
        except requests.RequestException:
            pass
        finally:
            _hype_lock.release()
    threading.Thread(target=run, daemon=True).start()


def slime_state():
    try:
        h, c = slime("/health"), slime("/config")
        return {"up": True, "obs": h["obs"], "face": h["face"], "scene": c.get("scene"), "keysHidden": not c.get("exactKeys", True)}
    except (requests.RequestException, ValueError, KeyError):
        return {"up": False}


# ------------------------------------------------------------------ chat
_lock = threading.Lock()
_messages = collections.deque(maxlen=150)
_seq = 0
BOOT = int(time.time())               # tells the phone when this program was restarted
live_video = {}                       # the YouTube live stream (id, start time), kept after it ends for clip marks
status = {"youtube": "starting", "kick": "waiting for you to go live", "bot": "waiting for you to go live"}


def add(kind, user, text):
    global _seq
    text = (text or "").strip()
    if text:
        with _lock:
            _seq += 1
            _messages.append({"id": _seq, "p": kind, "u": user or "?", "t": text[:500], "at": time.time()})


_outbox = collections.deque(maxlen=60)
_outbox_ready = threading.Event()


def forward(user, text, at=None, boss=False):
    if text and text.lstrip().startswith("!"):
        _outbox.append({"user": user or "viewer", "message": text[:200], "at": f"{at:.1f}" if at else "", "boss": "1" if boss else "0"})
        _outbox_ready.set()


def outbox_loop():
    """Chat arrives in batches: hand the commands to the slime one by one, a moment apart."""
    while True:
        _outbox_ready.wait()
        _outbox_ready.clear()
        while _outbox:
            q = _outbox.popleft()
            try:
                slime("/chat", **{k: v for k, v in q.items() if v})
            except (requests.RequestException, ValueError):
                pass
            time.sleep(0.9)


# ------------------------------------------------------------------ YouTube title -> Kick
def game_from(description):
    """A line "Game: GTA V" anywhere in the YouTube description also sets Kick's category."""
    m = re.search(r"^\s*game\s*:\s*(.+?)\s*$", description or "", re.I | re.M)
    return m.group(1)[:60] if m else None


def kick_plan(snippet, last):
    """What has to change on Kick. `last` = what was sent before. Returns {} when Kick is already up to date."""
    title = re.sub(r"\s+", " ", snippet.get("title") or "").strip()
    if len(title) > KICK_TITLE_MAX:
        title = title[:KICK_TITLE_MAX - 1].rstrip() + "…"
    tags = []
    for t in snippet.get("tags") or []:
        t = re.sub(r"[^\w]", "", t)[:25]
        if t and t.lower() not in [x.lower() for x in tags]:
            tags.append(t)
    want = {"title": title, "tags": tags[:10], "game": game_from(snippet.get("description"))}
    return {k: v for k, v in want.items() if v and v != last.get(k)}


_kick_last = {}
_kick_retry = {}


def sync_kick(snippet):
    cfg = store.load()
    if not cfg.get("link", {}).get("kick_sync", True):
        status["kick"] = "copying is turned off"
        return
    if not (kick_client.is_connected() and cfg["kick"]["client_id"]):
        status["kick"] = "not connected"
        return
    todo, done, failed = kick_plan(snippet, _kick_last), [], []
    for part, value in todo.items():
        if time.time() < _kick_retry.get((part, str(value)), 0):
            continue
        try:
            if part == "title":
                kick_client.update_stream(cfg["kick"], title=value)
            elif part == "tags":
                kick_client.update_stream(cfg["kick"], tags=value)
            else:
                hit = next((c for c in kick_client.search_categories(cfg["kick"], value) if c["name"].lower() == value.lower()), None)
                if not hit:
                    raise RuntimeError(f'Kick has no category called exactly "{value}"')
                kick_client.update_stream(cfg["kick"], category_id=hit["id"])
            _kick_last[part] = value
            done.append(part)
        except Exception as e:                           # try this part again in two minutes, keep the rest going
            _kick_retry[(part, str(value))] = time.time() + 120
            failed.append(f"{part}: {str(e)[:120]}")
    if failed:
        status["kick"] = "problem with " + "; ".join(failed)
    elif done:
        status["kick"] = "copied " + ", ".join(done)
        add("sys", "Kick", "Kick " + ", ".join(done) + " copied from YouTube")
    elif not todo:
        status["kick"] = "same as YouTube"


def rfc_time(text):
    try:
        return dt.datetime.fromisoformat(text.replace("Z", "+00:00")).timestamp()
    except (AttributeError, ValueError):
        return None


def chat_sender(yt, chat_id):
    def send(text):
        try:
            r = yt.liveChatMessages().insert(part="snippet", body={"snippet": {
                "liveChatId": chat_id, "type": "textMessageEvent", "textMessageDetails": {"messageText": text}}}).execute()
            bot.quota.add(50, sent=1)
        except Exception as e:                           # a refused post must not stop chat reading
            bot.quota.add(50)
            status["bot"] = f"could not post: {str(e)[:100]}"
            return None
        status["bot"] = "working"
        add("sys", "Bot", "Bot: " + text)
        return r.get("id")
    return send


def room_commands():
    try:
        return ["day", "dusk", "night"] + [a["id"].split(":")[1] for a in actions() if a["group"] == "Room things"] if slime("/config").get("scene") else []
    except (requests.RequestException, ValueError, KeyError):
        return []


def kick_on():
    return store.load().get("link", {}).get("kick_sync", True)


def youtube_loop():
    while True:
        try:
            if not youtube_client.is_connected():
                status["youtube"] = "sign-in expired" if youtube_client.is_expired() else "not connected"
                time.sleep(30)
                continue
            yt = youtube_client._yt()
            live = yt.liveBroadcasts().list(part="snippet", broadcastStatus="active", broadcastType="all").execute().get("items", [])
            bot.quota.add(1)
            if not live:
                status.update(youtube="waiting for you to go live", kick="waiting for you to go live", bot="waiting for you to go live")
                time.sleep(45)
                continue
            vid, snip = live[0]["id"], live[0]["snippet"]
            live_video.update(id=vid, started=snip.get("actualStartTime"))
            chat_id = snip.get("liveChatId")
            status.update(youtube="live", bot="working")
            add("sys", "YouTube", "Chat connected")
            chatbot = bot.Bot(chat_sender(yt, chat_id), rfc_time(snip.get("actualStartTime")))
            chatbot.title, chatbot.room = snip.get("title") or "", room_commands
            token, first, next_sync = None, True, 0
            while True:
                if time.time() >= next_sync:             # title and tags can be edited in YouTube Studio while live
                    next_sync = time.time() + (60 if kick_on() else 180)
                    items = yt.videos().list(part="snippet", id=vid).execute().get("items", [])
                    bot.quota.add(1)
                    if not items:
                        break
                    if items[0]["snippet"].get("liveBroadcastContent") == "none":
                        status.update(youtube="broadcast ended", bot="broadcast ended")
                        time.sleep(20)
                        break
                    chatbot.title = items[0]["snippet"].get("title") or ""
                    sync_kick(items[0]["snippet"])
                if not chat_id:
                    time.sleep(20)
                    continue
                r = yt.liveChatMessages().list(liveChatId=chat_id, part="snippet,authorDetails", pageToken=token, maxResults=200).execute()
                bot.quota.add(5)
                if not first:                            # skip what was written before we joined
                    for m in r.get("items", []):
                        a, sn = m.get("authorDetails", {}), m.get("snippet", {})
                        user, text = a.get("displayName"), sn.get("displayMessage")
                        if m.get("id") in chatbot.mine:
                            continue                     # the bot's own message: already shown, never a command
                        add("yt", user, text)
                        chatbot.on_message(m.get("id"), user, text)
                        forward(user, text, rfc_time(sn.get("publishedAt")), a.get("isChatOwner") or a.get("isChatModerator"))
                    chatbot.tick()
                first, token = False, r.get("nextPageToken")
                time.sleep(max(r.get("pollingIntervalMillis", 5000) / 1000, bot.quota.poll_seconds()))
        except Exception as e:
            msg = str(e)
            ended = "liveChatEnded" in msg or "liveChatNotFound" in msg
            status["youtube"] = "broadcast ended" if ended else "YouTube's daily limit is used up" if "quotaExceeded" in msg else f"error: {msg[:120]}"
            time.sleep(300 if "quotaExceeded" in msg else 30)


# ------------------------------------------------------------------ phone API (USB only, with the key)
phone = Flask("phone")


@phone.after_request
def _cors(r):
    r.headers["Access-Control-Allow-Origin"] = "*"       # PhoneBox shows widgets in a sandbox without an origin
    r.headers["Access-Control-Allow-Headers"] = "X-Key, Content-Type"
    r.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
    r.headers["Cache-Control"] = "no-store"
    return r


@phone.before_request
def _key():
    if request.method == "OPTIONS":
        return phone.make_default_options_response()
    if not hmac.compare_digest(request.headers.get("X-Key", "").encode(), store.load()["access_key"].encode()):
        abort(401)


_health = {"at": 0.0, "v": None}


def obs_health():
    if time.time() - _health["at"] > 2:
        _health.update(at=time.time(), v=obs_client.health(store.load()["obs"]))
    return _health["v"]


@phone.get("/phone")
def phone_state():
    after = request.args.get("after", 0, type=int)
    with _lock:
        msgs = [m for m in _messages if m["id"] > after][-60:]
    return jsonify(boot=BOOT, messages=msgs, status=status, slime=slime_state(), health=obs_health())


@phone.get("/menu")
def phone_menu():
    return jsonify([a for a in actions() if a["group"] in ("Body", "Looks", "Rooms", "Room things", "Play")])


@phone.post("/press")
def phone_press():
    b = request.get_json(silent=True) or {}
    what = b.get("id")
    if what == "hype":
        hype()
    elif what == "surprise":
        press(random.choice(["throw:tomato", "act2:bonk", "act2:squish", "act2:pat", "act2:spin", "act2:jump", "throw:heart"]))
    else:
        press(what)
    return jsonify(ok=True, slime=slime_state())


def clip_log():
    return store.load().get("link", {}).get("clip_log") or clips.DEFAULT_LOG


@phone.post("/clip")
def phone_clip():
    """✂️ Save OBS's last 3 minutes and log the moment (stream time, video, chat). Always logs."""
    with _lock:
        chat = list(_messages)
    log, video = clip_log(), dict(live_video) or None
    try:
        rec = obs_client._call(store.load()["obs"], lambda c: clips.clip(c, log, video, chat))
    except Exception:
        rec = clips.clip(None, log, video, chat)
    add("sys", "Clip", f"✂️ Clip #{rec['n']} " + ("saved" if rec["replay_file"] else "timestamp kept")
        + (f" at {rec['stream_time']}" if rec["stream_time"] else ""))
    return jsonify(ok=True, n=rec["n"], saved=bool(rec["replay_file"]), stream_time=rec["stream_time"],
                   error=rec["replay_error"])


def replay_loop():
    """While you are live, keep OBS's replay buffer running (3-minute window) so ✂️ Clip has something to save."""
    while True:
        try:
            obs_client._call(store.load()["obs"],
                             lambda c: c.get_stream_status().output_active and clips.ensure_buffer(c))
        except Exception:
            pass
        time.sleep(15)


class Grabber:
    """Pulls the program picture from OBS as fast as OBS allows (up to FPS a second), on its own connection, but only
    while a phone is watching. The phone waits for each new frame instead of asking on a timer."""
    FPS, SIZE, QUALITY = 30, (640, 360), 60

    def __init__(self):
        self.cond = threading.Condition()
        self.jpg, self.id, self.wanted, self.fps, self.failed = None, 0, 0.0, 0.0, False
        threading.Thread(target=self.run, daemon=True).start()

    def run(self):
        client, scene, scene_at, times = None, None, 0.0, collections.deque(maxlen=30)
        while True:
            if time.time() - self.wanted > 4:            # nobody watching: no work for OBS
                client = None if client and not self._close(client) else client
                time.sleep(0.3)
                continue
            start = time.time()
            try:
                if client is None:
                    cfg = store.load()["obs"]
                    client = obs_client.obs.ReqClient(host=cfg["host"], port=int(cfg["port"]), password=obs_client._password(cfg), timeout=3)
                if time.time() - scene_at > 1:           # follow scene switches without asking every frame
                    scene, scene_at = client.get_current_program_scene().current_program_scene_name, time.time()
                data = client.get_source_screenshot(scene, "jpg", self.SIZE[0], self.SIZE[1], self.QUALITY).image_data
                jpg = base64.b64decode(data.split(",", 1)[1])
                times.append(time.time())
                with self.cond:
                    self.jpg, self.id, self.failed = jpg, self.id + 1, False
                    self.fps = (len(times) - 1) / (times[-1] - times[0]) if len(times) > 1 and times[-1] > times[0] else 0
                    self.cond.notify_all()
            except Exception:
                self._close(client)
                client, scene_at = None, 0.0
                with self.cond:
                    self.jpg, self.failed = None, True
                    self.cond.notify_all()
                time.sleep(1)
                continue
            time.sleep(max(0.0, 1 / self.FPS - (time.time() - start)))

    @staticmethod
    def _close(client):
        try:
            client and client.disconnect()
        except Exception:
            pass
        return False

    def next_after(self, after, wait=1.0):
        self.wanted = time.time()
        with self.cond:
            self.cond.wait_for(lambda: self.id != after and self.jpg is not None or self.failed, timeout=wait)
            return self.jpg, self.id


grabber = Grabber()


@phone.get("/preview.jpg")
def preview():
    jpg, fid = grabber.next_after(request.args.get("after", -1, type=int), 2.5)
    if not jpg:
        abort(503)
    r = Response(jpg, mimetype="image/jpeg")
    r.headers["X-Frame"], r.headers["X-Fps"] = str(fid), f"{grabber.fps:.1f}"
    r.headers["Access-Control-Expose-Headers"] = "X-Frame, X-Fps"
    return r


@phone.errorhandler(requests.RequestException)
def _down(e):
    return jsonify(error="The slime is not running."), 503


# ------------------------------------------------------------------ status page on this PC
web = Flask("link")
LOCAL = {f"localhost:{PORT}", f"127.0.0.1:{PORT}"}


@web.before_request
def _local_only():
    if request.host not in LOCAL:
        abort(403)
    origin = request.headers.get("Origin")
    if request.method != "GET" and (not origin or origin.split("://", 1)[-1] not in LOCAL):
        abort(403)


PAGE = """<!doctype html><meta charset=utf-8><title>Slime Link</title><meta name=viewport content="width=device-width">
<style>body{font:16px/1.5 Segoe UI,system-ui;background:#1b1426;color:#eee6fb;max-width:640px;margin:40px auto;padding:0 20px}
h1{margin:0 0 4px}p.s{color:#b9a9d6;margin:0 0 20px}.c{background:#2a2038;border-radius:14px;padding:14px 18px;margin:12px 0;display:flex;gap:12px;align-items:center}
.c b{min-width:90px}.c span{flex:1;color:#cdbfe6}button{font:inherit;font-weight:600;background:#8b5cf6;color:#fff;border:0;border-radius:10px;padding:8px 14px;cursor:pointer}
i{width:10px;height:10px;border-radius:50%;background:#777;flex:none}i.g{background:#4ade80}i.r{background:#f87171}a{color:#c4a6ff}</style>
<h1>Slime Link</h1><p class=s>Slime, YouTube, Kick, OBS and your phone. Keep this running while you stream.</p><div id=o></div>
<p class=s>Kick also gets its category if the YouTube description has a line like <b>Game: GTA V</b>. Kick has no way to upload a thumbnail.<br>
<a href="http://127.0.0.1:8795/tracker/control.html">Open Slime Studio</a> &nbsp; <a href="/bot">Chat bot: commands and reminders</a></p>
<script>
const post=p=>fetch(p,{method:'POST'}).then(load);
async function load(){let s;try{s=await(await fetch('/api/status')).json()}catch{o.textContent='Slime Link is not running.';return}
o.replaceChildren(...s.map(x=>{const d=document.createElement('div');d.className='c';const i=document.createElement('i');i.className=x.ok===true?'g':x.ok===false?'r':'';
const b=document.createElement('b');b.textContent=x.name;const t=document.createElement('span');t.textContent=x.text;d.append(i,b,t);
for(const[l,u]of x.buttons||[]){const n=document.createElement('button');n.textContent=l;n.onclick=()=>u.startsWith('/kick/login')?location.href=u:post(u);d.append(n)}return d}))}
load();setInterval(load,3000)</script>"""


@web.get("/")
def page():
    return PAGE


@web.get("/api/status")
def api_status():
    cfg, sl, o = store.load(), slime_state(), obs_client.status(store.load()["obs"])
    yt, kick = youtube_client.is_connected(), kick_client.is_connected()
    sync = cfg.get("link", {}).get("kick_sync", True)
    return jsonify([
        {"name": "Slime", "ok": sl["up"], "text": ("running" + (", seen in OBS" if sl.get("obs") else ", not showing in OBS")) if sl["up"] else "not running"},
        {"name": "OBS", "ok": o["connected"], "text": ("LIVE" if o.get("streaming") else "open, not live") if o["connected"] else "not open (or its WebSocket server is off)"},
        {"name": "YouTube", "ok": yt, "text": status["youtube"], "buttons": [] if yt else [["Connect YouTube", "/api/youtube/connect"]]},
        {"name": "Kick", "ok": kick if sync else None, "text": status["kick"] if sync else "off", "buttons": ([] if kick or not sync else [["Connect Kick", "/kick/login"]]) +
            [["Stop copying" if sync else "Copy from YouTube", "/api/kick/toggle"]]},
        {"name": "Chat bot", "ok": bot.load()["enabled"] or None, "text": status["bot"] if bot.load()["enabled"] else "off"},
        {"name": "Phone", "ok": _phone["ok"], "text": _phone["text"]},
    ])


@web.get("/bot")
def bot_page():
    return bot.PAGE


@web.get("/api/bot")
def bot_get():
    return jsonify(bot.state())


@web.post("/api/bot")
def bot_set():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        abort(400)
    bot.save(data)
    return jsonify(bot.state())


@web.post("/api/youtube/connect")
def yt_connect():
    threading.Thread(target=youtube_client.connect, daemon=True).start()
    return jsonify(ok=True)


@web.post("/api/kick/toggle")
def kick_toggle():
    cfg = store.load()
    link = cfg.setdefault("link", {})
    link["kick_sync"] = not link.get("kick_sync", True)
    store.save(cfg)
    return jsonify(ok=True)


@web.get("/kick/login")
def kick_login():
    return redirect(kick_client.login_url(store.load()["kick"], PORT))


@web.get("/kick/callback")
def kick_callback():
    if request.args.get("code"):
        kick_client.finish_login(store.load()["kick"], PORT, request.args["code"], request.args.get("state", ""))
    return redirect("/")


# ------------------------------------------------------------------ USB: the phone's localhost:8791 -> this PC
_phone = {"ok": None, "text": "looking for the phone..."}


def reverse_loop():
    flags = getattr(subprocess, "CREATE_NO_WINDOW", 0)

    def run(*a):
        return subprocess.run([adb, *a], capture_output=True, text=True, timeout=10, creationflags=flags).stdout
    while True:
        adb = store.find_adb()
        try:
            if not adb:
                _phone.update(ok=False, text="adb (Android platform tools) is not installed")
            else:
                devices = [line.split() for line in run("devices").splitlines()[1:] if line.strip()]
                ready = [d[0] for d in devices if len(d) == 2 and d[1] == "device"]
                for serial in ready:
                    if f"tcp:{PHONE_PORT} tcp:{PHONE_PORT}" not in run("-s", serial, "reverse", "--list"):
                        run("-s", serial, "reverse", f"tcp:{PHONE_PORT}", f"tcp:{PHONE_PORT}")
                _phone.update(ok=bool(ready), text="connected by USB" if ready else
                              "allow USB debugging on the phone" if any("unauthorized" in d for d in devices) else "not connected (plug in the USB cable)")
        except (OSError, subprocess.SubprocessError):
            _phone.update(ok=False, text="adb problem, trying again")
        time.sleep(8)


def free(port):
    """Windows lets two programs listen on the same port unless one asks for it exclusively."""
    s = socket.socket()
    try:
        if hasattr(socket, "SO_EXCLUSIVEADDRUSE"):
            s.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        s.bind(("127.0.0.1", port))
        return True
    except OSError:
        return False
    finally:
        s.close()


def repair_phone_page():
    """PhoneBox's phone app has once saved an old copy of its layout over ours. Put the Stream page back when that happens."""
    for _ in range(30):
        try:
            s = requests.get("http://127.0.0.1:8765/api/settings", timeout=5).json()
            page = next((p for p in s.get("pages", []) if p.get("id") == "stream"), None)
            if page and any(w.get("id") == "slime-link" for w in page.get("widgets", [])):
                return
            import install_phone_page
            install_phone_page.main()
            add("sys", "Phone", "Stream page restored on the phone")
            return
        except Exception:
            time.sleep(10)                               # PhoneBox not started yet


def main():
    if not (free(PORT) and free(PHONE_PORT)):
        print(f"Port {PORT} or {PHONE_PORT} is in use: Slime Link (or the old Stream Prep) is already running.")
        return 3
    logging.getLogger("werkzeug").setLevel(logging.ERROR)
    try:
        a, b = make_server("127.0.0.1", PHONE_PORT, phone, threaded=True), make_server("127.0.0.1", PORT, web, threaded=True)
    except (OSError, SystemExit):
        print(f"Port {PORT} or {PHONE_PORT} is in use: Slime Link (or the old Stream Prep) is already running.")
        return 3
    threading.Thread(target=a.serve_forever, daemon=True).start()
    for fn in (youtube_loop, reverse_loop, outbox_loop, repair_phone_page, replay_loop):
        threading.Thread(target=fn, daemon=True).start()
    print(f"Slime Link is running: http://localhost:{PORT}")
    if "--open" in sys.argv:
        webbrowser.open(f"http://localhost:{PORT}")
    b.serve_forever()
    return 0


if __name__ == "__main__":
    sys.exit(main())
