"""Local server for the slime tracker.

- Serves the VTUBE folder at http://localhost:8795  (studio app: /tracker/control.html, OBS page: /tracker/)
- /events        : live stream of commands the tracker pages listen to
- /cmd?c=X       : send a one-off command (forced expressions, effects, ...)
- /config        : GET the saved look/settings, POST a JSON patch to change them (saved to tracker/config.json)
- Bongo mode: sends the pressed key (or, with exactKeys off, only the AREA of the keyboard) plus the
  mouse position on screen, so the slime's keyboard can show it. Only listens on 127.0.0.1.
"""
import http.server
import json
import os
import queue
import shutil
import threading
import time
import urllib.parse

VERSION = "1.0"
PORT = int(os.environ.get("SLIME_PORT", 8795))          # 8790 / 8791 belong to Stream Prep
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, ".."))
CONFIG_PATH = os.environ.get("SLIME_CONFIG") or os.path.join(HERE, "config.json")
BACKUP_PATH = CONFIG_PATH + ".backup"
clients = []
lock = threading.Lock()

ELEMENTS = ["purple", "fire", "ice", "water", "earth", "plant", "lightning", "poison", "holy", "demonic", "void"]

DEFAULT_CONFIG = {
    "element": "purple", "baseColor": "#A47BE3", "mouthGain": 1.0, "afkSleep": True, "activeProfile": "Default", "faceProfiles": {},
    "sfx": True, "sfxVolume": 0.6, "idle": True, "myLooks": {},
    "chat": {"enabled": True, "twitch": "", "duration": 60, "cooldown": 2, "userCooldown": 3,
             "allow": {"throws": True, "interact": True, "outfit": True, "looks": True, "effects": True, "scene": True}},
    "scene": None, "sceneTime": "auto",
    "headset": True, "catEars": False, "keyboard": True, "mouse": True, "bongo": True, "exactKeys": True,
    "hands": "auto", "gestures": True, "depth": True, "autoExpr": True, "sensitivity": 1.0, "micSens": 1.0,
    "acc": {"headset": "gaming", "headsetColor": "#3A2160", "headsetAccent": "#C9A6FF", "mouthStyle": "tongue", "eyeStyle": "round", "hat": None, "hatColor": "#5B3596", "side": None, "horns": None, "halo": None, "eyes": None,
            "mask": None, "wings": None, "hair": None, "hairSlimy": True, "hairColor": "#7B4FC4", "held": None, "heldPlace": "desk"},
    "autoEmotes": {"happy": True, "laugh": True, "angry": True, "surprised": True, "shocked": False, "sad": False,
                   "smug": False, "suspicious": False, "confused": False, "kiss": False, "puff": True, "yawn": True,
                   "tongue": False, "dizzy": True},
    "gestureList": {"peace": True, "thumbsup": True, "middle": True, "salute": True},
}


def load_config():
    cfg = json.loads(json.dumps(DEFAULT_CONFIG))
    for path in (CONFIG_PATH, BACKUP_PATH):
        try:
            with open(path, encoding="utf-8") as f:
                saved = json.load(f)
            if not isinstance(saved, dict):
                raise ValueError("not a settings file")
            merge(cfg, saved)
            break
        except FileNotFoundError:
            continue
        except (OSError, ValueError) as e:              # damaged: keep the broken file, use the backup
            print(f"Could not read {os.path.basename(path)} ({e}); trying the backup")
            try:
                os.replace(path, f"{path}.broken-{int(time.time())}")
            except OSError:
                pass
    # taught faces live in per-person profiles; keep the active person's copy in "trained"
    profiles = cfg.setdefault("faceProfiles", {})
    active = cfg.get("activeProfile") or "Default"
    if cfg.get("trained") and not profiles.get(active):
        profiles[active] = dict(cfg["trained"])
    return cfg


def merge(dst, src):
    for k, v in src.items():
        if isinstance(v, dict) and isinstance(dst.get(k), dict):
            merge(dst[k], v)
        else:
            dst[k] = v


CONFIG = load_config()
STATE = {}
CMDLOGS = {}       # what each OBS slime page did with recent commands (GET /cmdlog)          # latest live tracking readings posted by the OBS tracker page (for the studio / test lab)


def save_config():
    """Write to a temporary file first, so a crash or power cut can never damage the settings / taught faces."""
    tmp = CONFIG_PATH + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(CONFIG, f, indent=2)
        f.flush()
        os.fsync(f.fileno())
    for attempt in range(6):                             # OneDrive / antivirus can hold the file for a moment
        try:
            os.replace(tmp, CONFIG_PATH)
            return
        except PermissionError:
            time.sleep(0.1)
    print("Warning: could not save the settings (file in use)")


def patch_config(patch):
    with lock:
        merge(CONFIG, patch)
        save_config()
    broadcast("config")


def broadcast(cmd):
    cmd = " ".join(str(cmd).split("\n"))[:400]           # one line per message
    with lock:
        for q in clients:
            try:
                q.put_nowait(cmd)
            except queue.Full:                           # a page that stopped reading
                pass


def command(cmd):
    if cmd.startswith("body:"):
        set_body(cmd[5:])
    elif cmd.startswith("look:"):
        apply_look(cmd[5:])
    elif cmd.startswith("set:"):
        key, _, val = cmd[4:].partition("=")
        try:
            val = json.loads(val)
        except ValueError:
            return
        if key in SETTABLE and val in SETTABLE[key]:
            patch_config({key: val})
    elif cmd in ELEMENTS:
        patch_config({"element": cmd})
    elif cmd in ("headset", "keyboard", "gestures", "depth", "exactKeys"):
        patch_config({cmd: not CONFIG.get(cmd, True)})
    elif cmd == "autoexpr":
        patch_config({"autoExpr": not CONFIG.get("autoExpr", True)})
    elif cmd == "hands":
        patch_config({"hands": {"auto": "on", "on": "off", "off": "auto"}[CONFIG.get("hands", "auto")]})
    else:
        broadcast(cmd)


def actions():
    """Everything a phone button / stream deck can trigger, as ready-made {id, label, emoji, group} entries.
    Fire one with GET /cmd?c=<id>.  'look:<id>' and 'set:<key>=<json>' change the saved settings."""
    out = [{"id": i, "label": l, "emoji": e, "group": "Play"} for i, e, l in [
        ("act2:pat", "🤚", "Pat"), ("act2:squish", "🫠", "Squish"), ("act2:stretch", "🙆", "Stretch"), ("act2:boop", "👉", "Boop"),
        ("act2:spin", "🌀", "Spin"), ("act2:jump", "🦘", "Jump"), ("act2:bonk", "🔨", "Bonk"), ("throw:tomato", "🍅", "Tomato"),
        ("throw:heart", "💖", "Heart"), ("throw:star", "⭐", "Star"), ("fx:confetti", "🎉", "Confetti"), ("fx:fireworks", "🎆", "Fireworks"), ("melt", "🫠", "Melt")]]
    out += [{"id": "expr:" + e, "label": e.capitalize(), "emoji": i, "group": "Faces"} for e, i in [
        ("auto", "🔄"), ("happy", "😊"), ("laugh", "😆"), ("angry", "😠"), ("sad", "😢"), ("love", "😍"), ("surprised", "😮"), ("smug", "😏"), ("starstruck", "🤩"), ("dizzy", "😵")]]
    out += [{"id": f"set:scene={json.dumps(s)}", "label": l, "emoji": e, "group": "Rooms"} for s, e, l in [
        (None, "🚫", "No room"), ("library", "📚", "Library"), ("dungeon", "🗝️", "Dungeon"), ("hall", "🏰", "Great Hall"), ("field", "🌄", "Field"), ("den", "🎮", "Gamer Den")]]
    out += [{"id": "scene:" + c, "label": c.capitalize(), "emoji": "✨", "group": "Room things"} for c in sorted(ROOM_CMDS.get(CONFIG.get("scene"), ()))]
    out += [{"id": "body:" + s, "label": s.capitalize(), "emoji": e, "group": "Body"} for s, e in (("jelly", "🫧"), ("ball", "🔮"), ("toon", "✏️"))]
    out += [{"id": "depth", "label": "Zoom on/off", "emoji": "🔍", "group": "Body"}, {"id": "keyboard", "label": "Keyboard on/off", "emoji": "⌨️", "group": "Body"},
            {"id": "exactKeys", "label": "Show exact keys on/off", "emoji": "🔤", "group": "Body"}, {"id": "calibrate", "label": "Recalibrate", "emoji": "🎯", "group": "Body"}]
    try:
        with open(os.path.join(HERE, "presets.json"), encoding="utf-8") as f:
            lib = json.load(f)
        out += [{"id": "look:" + l["id"], "label": l["name"], "emoji": l.get("emoji", ""), "group": "Looks"} for l in lib["looks"] + lib["seasonal"]]
    except (OSError, ValueError, KeyError):
        pass
    out += [{"id": "look:" + k, "label": (v or {}).get("name", k) if isinstance(v, dict) else k, "emoji": "💾", "group": "Looks"} for k, v in (CONFIG.get("myLooks") or {}).items() if v]
    return out


OUTFIT = ("hat", "side", "horns", "halo", "eyes", "mask", "hair", "held", "wings")
SETTABLE = {"scene": (None, "library", "dungeon", "hall", "field", "den"), "shape": ("dome", "ball"), "style": ("jelly", "toon")}
# the three bodies: switching keeps everything you wear; each body remembers its own colours
BODIES = {"jelly": {"style": "jelly", "shape": "dome"}, "ball": {"style": "jelly", "shape": "ball"}, "toon": {"style": "toon", "shape": "dome"}}
BODY_COLORS = {"jelly": {"baseColor": "#A47BE3", "eyeColor": None}, "ball": {"baseColor": "#A47BE3", "eyeColor": None},
               "toon": {"baseColor": "#B5E61D", "eyeColor": "#1F2A5C"}}


def current_body():
    return "toon" if CONFIG.get("style") == "toon" else "ball" if CONFIG.get("shape") == "ball" else "jelly"


def set_body(name):
    if name not in BODIES:
        return
    saved = CONFIG.get("bodyColors") or {}
    saved[current_body()] = {"baseColor": CONFIG.get("baseColor"), "eyeColor": (CONFIG.get("acc") or {}).get("eyeColor")}
    colors = {**BODY_COLORS[name], **(saved.get(name) or {})}
    patch_config({**BODIES[name], "bodyColors": saved, "element": "purple" if name == "toon" and CONFIG.get("element") == "void" else CONFIG.get("element"),
                  "baseColor": colors["baseColor"], "acc": {"eyeColor": colors["eyeColor"]}})


def apply_look(name):
    """Wear a look for good (chat's !look is temporary)."""
    look = None
    try:
        with open(os.path.join(HERE, "presets.json"), encoding="utf-8") as f:
            lib = json.load(f)
        look = next((l["look"] for l in lib["looks"] + lib["seasonal"] if l["id"] == name), None)
    except (OSError, ValueError, KeyError):
        pass
    look = look or (CONFIG.get("myLooks") or {}).get(name)
    if not isinstance(look, dict):
        return
    look = look.get("look", look)
    acc = {**{k: None for k in OUTFIT}, "eyeStyle": "round", **(look.get("acc") or {})}
    patch_config({**{k: v for k, v in look.items() if k not in ("acc", "style", "shape")}, "acc": acc})


# ------------------------------------------------------------------ chat commands (Twitch built in, anything else via /chat)
CHAT_THROWS = {"tomato", "heart", "star"}
CHAT_INTERACT = {"pat", "squish", "stretch", "boop", "poke", "spin", "jump", "bonk"}
ROOM_CMDS = {
    "library": {"book", "page", "candles", "owl", "chaos"},
    "dungeon": {"torch", "chest", "rat", "eyes"},
    "hall": {"fanfare", "knight", "flames"},
    "field": {"rain", "rainbow", "wind", "bunny", "butterflies"},
    "den": {"rgb", "gg", "cat", "lights"},
}
CHAT_SCENE = {"day", "dusk", "night"}.union(*ROOM_CMDS.values())
CHAT_EFFECTS = {"confetti", "fireworks", "hearts", "sparkles"}
CHAT_OUTFIT = {
    "hat": {"cap", "beanie", "santa", "wizard", "tophat", "cowboy", "viking", "hardhat", "crown", "knight", "hood", "pumpkin", "partyhat"},
    "glasses": {"specs", "square", "frameless", "shades", "goggles", "goggles_dark", "visor"},
    "mask": {"medical", "ninja", "fox", "oni", "hockey", "bandana"},
    "horns": {"unicorn", "demon", "antlers"},
    "halo": {"angel", "fire", "ice", "water", "plant", "lightning", "holy", "demonic", "void"},
    "wings": {"angel", "demon", "fairy", "bat"},
    "hair": {"fluffy", "bangs", "spiky", "twintails", "ponytail", "long", "bob", "catears", "drips", "ahoge"},
    "eyes": {"round", "anime", "cat", "dot", "slit", "mega"},
    "element": set(ELEMENTS),
}
SLOT_OF = {"glasses": "eyes", "eyes": "eyeStyle"}          # chat word -> outfit slot
VERB = {"pat": "patted", "squish": "squished", "stretch": "stretched", "boop": "booped", "spin": "spun", "jump": "bounced", "bonk": "bonked", "poke": "poked"}


def look_ids():
    try:
        with open(os.path.join(HERE, "presets.json"), encoding="utf-8") as f:
            lib = json.load(f)
        return {l["id"] for l in lib.get("looks", []) + lib.get("seasonal", [])} | set((CONFIG.get("myLooks") or {}).keys())
    except (OSError, ValueError):
        return set((CONFIG.get("myLooks") or {}).keys())


_cool = {}


def handle_chat(user, msg, at=None, boss=False):
    """Turn a chat message into slime commands. Returns a short status string.
    at = when the viewer wrote it (chat can arrive in batches); boss = streamer or moderator: no per-viewer wait."""
    chat = CONFIG.get("chat") or {}
    if not chat.get("enabled", True):
        return "chat off"
    msg = (msg or "").strip()
    if not msg.startswith("!"):
        return "not a command"
    user = "".join(ch for ch in (user or "viewer") if ch.isalnum() or ch in "_-")[:20] or "viewer"
    parts = msg[1:].lower().split()
    if not parts:
        return "empty"
    cmd, arg = parts[0], (parts[1] if len(parts) > 1 else "")
    allow = chat.get("allow") or {}
    now = time.time()
    if at is not None and now - 120 < at <= now + 5:
        now = at
    key = cmd if cmd not in CHAT_OUTFIT else "outfit"
    if abs(now - _cool.get(("cmd", key), -1e9)) < float(chat.get("cooldown", 2)):
        return "cooldown"
    if not boss and now - _cool.get(("user", user), 0) < float(chat.get("userCooldown", 3)):
        return "user cooldown"
    out = None
    if cmd in CHAT_THROWS and allow.get("throws", True):
        out, bubble = [f"throw:{cmd}"], f"{user} threw a {cmd}!"
    elif cmd in CHAT_INTERACT and allow.get("interact", True):
        out, bubble = [f"act2:{'boop' if cmd == 'poke' else cmd}"], f"{user} {VERB[cmd]} the slime!"
    elif cmd in CHAT_SCENE and allow.get("scene", True) and CONFIG.get("scene") and \
            (cmd in ("day", "dusk", "night") or cmd in ROOM_CMDS.get(CONFIG.get("scene"), set())):
        out, bubble = [f"scene:{cmd}"], {
            "book": f"{user} opened the spellbook!", "page": f"{user} turned the page", "candles": f"{user} flicked the candles!",
            "owl": f"{user} woke the owl!", "chaos": f"{user} cast BOOK CHAOS!", "torch": f"{user} stoked the torches!",
            "chest": f"{user} opened the treasure!", "rat": f"{user} let a rat loose!", "eyes": f"{user} woke something in the cell...",
            "flames": f"{user} stoked the blue flames!", "fanfare": f"{user} sounded the fanfare!", "knight": f"{user} summoned a knight!",
            "rain": f"{user} made it rain!", "rainbow": f"{user} made a rainbow!", "wind": f"{user} called the wind!",
            "bunny": f"{user} sent a bunny!", "butterflies": f"{user} released butterflies!", "rgb": f"{user} changed the RGB!",
            "gg": f"{user}: GG!", "cat": f"{user} woke the cat!", "lights": f"{user} flipped the lights!"}.get(cmd, f"{user} made it {cmd}!")
    elif cmd in CHAT_EFFECTS and allow.get("effects", True):
        out, bubble = [f"fx:{cmd}"], f"{user}: {cmd}!"
    elif cmd in CHAT_OUTFIT and allow.get("outfit", True) and (arg in CHAT_OUTFIT[cmd] or (arg == "off" and cmd not in ("element", "eyes"))):
        slot = SLOT_OF.get(cmd, cmd)
        out, bubble = [f"chatacc:{slot}={arg}"], f"{user} set {cmd}: {arg}"
    elif cmd == "look" and allow.get("looks", True) and arg in look_ids():
        out, bubble = [f"chatlook:{arg}"], f"{user} picked the {arg} look!"
    elif cmd in ("slime", "commands", "help"):
        out, bubble = [], "!pat !squish !boop !tomato !hat !look ..."
    if out is None:
        return "unknown"
    _cool[("cmd", key)] = now
    _cool[("user", user)] = now
    for c in out:
        broadcast(c)
    broadcast("bubble:" + bubble)
    return "ok"


def watch_twitch():
    """Reads a Twitch channel's chat anonymously (no login needed) when a channel name is set."""
    import socket
    current, sock, buf = "", None, ""
    while True:
        want = ((CONFIG.get("chat") or {}).get("twitch") or "").strip().lower().lstrip("#")
        if want != current:
            if sock:
                try:
                    sock.close()
                except OSError:
                    pass
                sock = None
            current, buf = want, ""
            if current:
                try:
                    sock = socket.create_connection(("irc.chat.twitch.tv", 6667), timeout=10)
                    sock.sendall(b"NICK justinfan" + str(int(time.time()) % 99999).encode() + b"\r\n")
                    sock.sendall(f"JOIN #{current}\r\n".encode())
                    sock.settimeout(5)
                    print(f"Twitch chat: listening to #{current}")
                except OSError as e:
                    print("Twitch chat: could not connect, trying again -", e)
                    sock, current = None, None
        if not sock:
            time.sleep(5)
            continue
        try:
            data = sock.recv(4096).decode("utf-8", "ignore")
            if not data:
                raise OSError("closed")
            buf += data
            while "\r\n" in buf:
                line, buf = buf.split("\r\n", 1)
                if line.startswith("PING"):
                    sock.sendall(b"PONG :tmi.twitch.tv\r\n")
                elif " PRIVMSG " in line:
                    user = line[1:line.find("!")]
                    text = line.split(" :", 1)[1] if " :" in line else ""
                    handle_chat(user, text)
        except socket.timeout:
            continue
        except OSError:
            sock, current = None, ""      # reconnect on the next loop
            time.sleep(3)


# ------------------------------------------------------------------ bongo: keyboard areas + mouse
LEFT = set("`12345qwertasdfgzxcvb") | {"esc", "tab", "caps lock", "shift", "left shift", "ctrl", "left ctrl",
                                      "alt", "left windows", "f1", "f2", "f3", "f4", "f5"}
MID = set("67890yuiophjklnm") | {"space", "f6", "f7", "f8", "f9"}
TOP = set("`1234567890-=qwertyuiop[]\\") | {"esc", "tab", "backspace"} | {f"f{i}" for i in range(1, 13)}
_last_key = [0.0]


def on_key(e):
    now = time.time()
    if now - _last_key[0] < 0.05:
        return
    _last_key[0] = now
    name = (e.name or "").lower()
    if CONFIG.get("exactKeys"):
        # the streamer chose to show exact keys (Ctrl+Alt+F6 switches back to area-only for privacy)
        safe = "".join(ch for ch in name if ch.isprintable() and ch not in "\r\n")[:20]
        broadcast(f"kname:{safe}")
        return
    col = 0 if name in LEFT else 1 if name in MID else 2
    row = 0 if name in TOP else 1
    broadcast(f"key:{col},{row}")          # area only, never the key itself


def watch_mouse():
    import ctypes

    class POINT(ctypes.Structure):
        _fields_ = [("x", ctypes.c_long), ("y", ctypes.c_long)]

    user32 = ctypes.windll.user32
    pt, last, last_sent = POINT(), None, 0.0
    while True:
        vx, vy = user32.GetSystemMetrics(76), user32.GetSystemMetrics(77)
        vw, vh = max(1, user32.GetSystemMetrics(78)), max(1, user32.GetSystemMetrics(79))
        user32.GetCursorPos(ctypes.byref(pt))
        btn = (1 if user32.GetAsyncKeyState(0x01) & 0x8000 else 0) | (2 if user32.GetAsyncKeyState(0x02) & 0x8000 else 0)
        state = (pt.x, pt.y, btn)
        now = time.time()
        if state != last and now - last_sent >= 1 / 30:
            broadcast(f"mouse:{(pt.x - vx) / vw:.3f},{(pt.y - vy) / vh:.3f},{btn}")
            last, last_sent = state, now
        time.sleep(1 / 60)


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json",
                      ".svg": "image/svg+xml", ".html": "text/html"}

    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def log_message(self, *a):
        pass

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def allowed(self):
        """Only this PC's own pages and programs may use the slime: other websites in your browser can't read your
        settings, see your key presses or send commands."""
        def local(host):
            return host in ("localhost", "127.0.0.1", "::1")
        host = urllib.parse.urlparse("//" + (self.headers.get("Host") or "")).hostname
        origin = self.headers.get("Origin")
        if not local(host):
            return False
        if origin and not local(urllib.parse.urlparse(origin).hostname):
            return False
        return self.headers.get("Sec-Fetch-Site") != "cross-site" or self.headers.get("Sec-Fetch-Mode") == "navigate"

    def cors(self):
        if self.headers.get("Origin"):
            self.send_header("Access-Control-Allow-Origin", self.headers["Origin"])
            self.send_header("Vary", "Origin")

    def body_json(self):
        n = int(self.headers.get("Content-Length", 0) or 0)
        if n > 4_000_000:
            raise ValueError("too big")
        data = json.loads(self.rfile.read(n) or b"{}")
        if not isinstance(data, dict):
            raise ValueError("not an object")
        return data

    def send_json(self, obj, code=200):
        body = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.cors()                                              # the test lab runs on another local port
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        if not self.allowed():
            self.send_error(403)
            return
        self.send_response(204)
        self.cors()
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_POST(self):
        url = urllib.parse.urlparse(self.path)
        if not self.allowed():
            self.send_error(403)
            return
        if url.path == "/state":
            try:
                data = self.body_json()
                if isinstance(data.get("cmdlog"), list):          # each slime page (room / no room) keeps its own
                    CMDLOGS[str(data.get("page") or "?")[:10]] = {"at": time.time(), "log": data["cmdlog"][-12:]}
                STATE.clear()
                STATE.update(data)
            except ValueError:
                pass
            self.send_response(204)
            self.end_headers()
            return
        if url.path == "/config":
            try:
                patch = self.body_json()
            except ValueError:
                self.send_json({"error": "bad json"}, 400)
                return
            patch_config(patch)
            self.send_json(CONFIG)
            return
        self.send_response(404)
        self.end_headers()

    def do_GET(self):
        url = urllib.parse.urlparse(self.path)
        if not self.allowed():
            self.send_error(403)
            return
        if url.path == "/health":
            live = bool(STATE) and time.time() * 1000 - float(STATE.get("t") or 0) < 3000
            self.send_json({"app": "slime", "version": VERSION, "obs": live, "face": live and bool(STATE.get("face")),
                            "mic": live and bool((STATE.get("mic") or {}).get("ok")), "scene": CONFIG.get("scene"),
                            "shape": CONFIG.get("shape") or "dome", "element": CONFIG.get("element")})
            return
        if url.path == "/cmdlog":
            self.send_json({k: {"seconds_ago": round(time.time() - v["at"], 1), "log": v["log"]} for k, v in CMDLOGS.items()})
            return
        if url.path == "/actions":
            self.send_json(actions())
            return
        if url.path == "/events":
            self.send_response(200)
            self.send_header("Content-Type", "text/event-stream")
            self.end_headers()
            q = queue.Queue(maxsize=600)
            with lock:
                clients.append(q)
            try:
                self.wfile.write(b": connected\n\n")
                self.wfile.flush()
                while True:
                    try:
                        msg = f"data: {q.get(timeout=15)}\n\n"
                    except queue.Empty:
                        msg = ": ping\n\n"
                    self.wfile.write(msg.encode())
                    self.wfile.flush()
            except OSError:
                pass
            finally:
                with lock:
                    clients.remove(q)
            return
        if url.path == "/config":
            self.send_json(CONFIG)
            return
        if url.path == "/state":
            self.send_json(STATE)
            return
        if url.path == "/chat":
            q = urllib.parse.parse_qs(url.query)
            try:
                at = float(q["at"][0]) if "at" in q else None
            except ValueError:
                at = None
            status = handle_chat(q.get("user", ["viewer"])[0], q.get("message", q.get("msg", [""]))[0], at, q.get("boss", ["0"])[0] == "1")
            self.send_json({"status": status})
            return
        if url.path == "/cmd":
            cmd = urllib.parse.parse_qs(url.query).get("c", [""])[0]
            if cmd:
                command(cmd)
            self.send_response(204)
            self.cors()
            self.end_headers()
            return
        if url.path in ("/", ""):
            self.send_response(302)
            self.send_header("Location", "/tracker/control.html")
            self.end_headers()
            return
        super().do_GET()


def setup_hotkeys():
    try:
        import keyboard
    except ImportError:
        print("Global hotkeys OFF (run: python -m pip install keyboard)")
        return
    keyboard.on_press(on_key)              # bongo typing only - no global shortcuts (use the studio app)
    print("Bongo typing ON (sends keyboard AREA only, never which key)")


class Server(http.server.ThreadingHTTPServer):
    allow_reuse_address = False         # on Windows "reuse" would let two slime servers fight over the same port
    daemon_threads = True


if __name__ == "__main__":
    try:
        server = Server(("127.0.0.1", PORT), Handler)
    except OSError:
        print(f"Port {PORT} is already in use: the slime server is probably running already. You can close this window.")
        raise SystemExit(3)
    try:
        if os.path.exists(CONFIG_PATH):
            shutil.copyfile(CONFIG_PATH, BACKUP_PATH)     # last good settings, refreshed at every start
    except OSError:
        pass
    save_config()
    setup_hotkeys()
    threading.Thread(target=watch_twitch, daemon=True).start()
    if os.name == "nt":
        threading.Thread(target=watch_mouse, daemon=True).start()
        print("Bongo mouse ON")
    print(f"Slime server running:  studio app  http://localhost:{PORT}/tracker/control.html")
    print(f"                       OBS page    http://localhost:{PORT}/tracker/")
    print("Keep this window open while streaming. Ctrl+C to stop.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
