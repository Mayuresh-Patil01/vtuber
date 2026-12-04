"""Chat bot: info commands (!commands, !uptime, !specs ...) and regular reminders, posted to YouTube chat as your channel.

Nothing is posted until the bot is switched on at http://localhost:8790. YouTube's free limit is 10,000 units a day: reading chat
costs 5 each time, posting a message costs 50. So the bot has its own daily allowance and stops by itself before chat reading suffers.
"""
import datetime as dt
import json
import os
import re
import threading
import time

import store

PATH = store.DATA_DIR / "bot.json"
USAGE = store.DATA_DIR / "quota.json"
MAX_LEN = 200                             # YouTube's chat limit
DEFAULTS = {
    "enabled": True, "daily_messages": 50, "cooldown": 12, "user_cooldown": 20,
    "every_minutes": 15, "min_chat": 2,
    "commands": {
        "uptime": "Live for {uptime}.",
        "title": "{title}",
        "specs": "Acer Nitro 5 laptop: Intel i5-12500H, RTX 3050 Laptop GPU, 16 GB RAM, 1 TB + 512 GB SSD, Windows 11",
        "slime": "I'm a face-tracked jelly slime, made from scratch! Play with me: !pat !squish !boop !tomato (see !commands)",
        "sub": "Enjoying the stream? Like, share and subscribe, it really helps!",
        "discord": "", "socials": "",
    },
    "timers": ["Enjoying the stream? Drop a like and share it with a friend!", "New here? Subscribe so you don't miss the next stream!",
               "Hydration check! Take a sip of water.", "Play with the slime: type !commands to see everything you can do.",
               "Posture check! Sit up straight and stretch a little."],
}
SLIME_LINES = ["Slime: !pat !squish !stretch !boop !spin !jump !bonk | Throw: !tomato !heart !star | !confetti !fireworks",
               "Style: !look !hat !hair !glasses !mask !wings !horns !halo !element + name (e.g. !hat crown, !hat off)"]
BUILT_IN = ("commands", "help")
_lock = threading.RLock()


def _read(path, default):
    try:
        d = json.loads(path.read_text(encoding="utf-8"))
        return d if isinstance(d, dict) else default
    except FileNotFoundError:
        return default
    except (OSError, ValueError):
        try:
            os.replace(path, f"{path}.broken-{int(time.time())}")
        except OSError:
            pass
        return default


def _write(path, data):
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")
    os.replace(tmp, path)


def load():
    with _lock:
        return {**DEFAULTS, **_read(PATH, {})}


def clean(text):
    return re.sub(r"\s+", " ", str(text or "")).strip()[:MAX_LEN]


def save(new):
    """Takes what the editor sends, keeps only what makes sense."""
    with _lock:
        cfg = load()

        def num(k, lo, hi):
            try:
                cfg[k] = max(lo, min(hi, int(new.get(k, cfg[k]))))
            except (TypeError, ValueError):
                pass
        for k, lo, hi in (("daily_messages", 0, 150), ("cooldown", 3, 600), ("user_cooldown", 0, 600), ("every_minutes", 5, 180), ("min_chat", 0, 50)):
            num(k, lo, hi)
        if isinstance(new.get("enabled"), bool):
            cfg["enabled"] = new["enabled"]
        if isinstance(new.get("commands"), dict):
            names = {re.sub(r"[^a-z0-9_]", "", str(k).lower())[:20]: clean(v) for k, v in new["commands"].items()}
            cfg["commands"] = {k: v for k, v in list(names.items())[:40] if k and k not in BUILT_IN}
        if isinstance(new.get("timers"), list):
            cfg["timers"] = [t for t in map(clean, new["timers"]) if t][:30]
        _write(PATH, cfg)
        return cfg


# ------------------------------------------------------------------ YouTube's daily limit
class Quota:
    LIMIT, SAFE = 10000, 9300

    def __init__(self):
        self.d = _read(USAGE, {})

    def _day(self):                       # YouTube resets at midnight Pacific time
        day = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=8)).date().isoformat()
        if self.d.get("day") != day:
            self.d = {"day": day, "used": 0, "sent": 0}

    def add(self, units, sent=0):
        with _lock:
            self._day()
            self.d["used"] += units
            self.d["sent"] += sent
            try:
                _write(USAGE, self.d)
            except OSError:
                pass

    @property
    def used(self):
        self._day()
        return self.d["used"]

    @property
    def sent(self):
        self._day()
        return self.d["sent"]

    def may_send(self, allowance, keep=0):
        return self.sent + keep < allowance and self.used + 50 <= self.SAFE

    def poll_seconds(self):               # chat is read less often when the day's limit gets close
        return 10 if self.used < 6000 else 15 if self.used < 8000 else 30


quota = Quota()


def uptime_text(start, now=None):
    s = max(0, int((now or time.time()) - start))
    h, m = s // 3600, s % 3600 // 60
    return (f"{h} h {m} min" if h else f"{m} min") if s >= 60 else "less than a minute"


class Bot:
    """One live stream. send(text) posts to chat and returns the new message's id."""

    def __init__(self, send, start=None, clock=time.time):
        self.send, self.clock = send, clock
        self.start = start or clock()
        self.title, self.room = "", lambda: []
        self.mine, self.cool, self.users = set(), {}, {}
        self.next_timer = clock() + load()["every_minutes"] * 60
        self.index, self.chat_since = 0, 0
        self.burst = []

    def post(self, text, keep=0):
        cfg, now = load(), self.clock()
        self.burst = [t for t in self.burst if now - t < 60]
        if len(self.burst) >= 5 or not quota.may_send(cfg["daily_messages"], keep):
            return False
        self.burst.append(now)
        mid = self.send(clean(text))
        if mid:
            self.mine.add(mid)
        return True

    def fill(self, text, user):
        for k, v in {"user": user, "uptime": uptime_text(self.start, self.clock()), "title": self.title}.items():
            text = text.replace("{" + k + "}", v)
        return clean(text)

    def replies(self, cmd, user):
        cfg = load()
        cmds = cfg["commands"]
        if cmd in BUILT_IN:
            info = "Info: " + " ".join("!" + k for k, v in cmds.items() if v)
            room = self.room()
            return ([clean(info)] if any(cmds.values()) else []) + SLIME_LINES + ([clean("This room: " + " ".join("!" + r for r in room))] if room else [])
        return [self.fill(cmds[cmd], user)] if cmds.get(cmd) else []

    def on_message(self, mid, user, text):
        """Returns True when the message is the bot's own."""
        if mid in self.mine:
            return True
        self.chat_since += 1
        cfg, now = load(), self.clock()
        m = re.match(r"!([a-z0-9_]+)", (text or "").strip().lower())
        if not cfg["enabled"] or not m:
            return False
        cmd = "commands" if m[1] in BUILT_IN else m[1]
        out = self.replies(cmd, re.sub(r"[^\w .-]", "", user or "viewer")[:30])
        wait = 90 if cmd == "commands" else cfg["cooldown"]      # the list takes several messages
        if not out or now - self.cool.get(cmd, -1e9) < wait or now - self.users.get(user, -1e9) < cfg["user_cooldown"]:
            return False
        self.cool[cmd] = self.users[user] = now
        for line in out:
            if not self.post(line):
                break
        return False

    def tick(self):
        """Reminders: one at a time, in order, and never into an empty chat."""
        cfg, now = load(), self.clock()
        self.next_timer = min(self.next_timer, now + cfg["every_minutes"] * 60)
        if not cfg["enabled"] or not cfg["timers"] or now < self.next_timer or self.chat_since < cfg["min_chat"]:
            return
        if self.post(self.fill(cfg["timers"][self.index % len(cfg["timers"])], ""), keep=10):     # leaves 10 for commands
            self.index += 1
        self.next_timer, self.chat_since = now + cfg["every_minutes"] * 60, 0


PAGE = r"""<!doctype html><meta charset=utf-8><title>Chat bot</title><meta name=viewport content="width=device-width">
<style>body{font:16px/1.5 Segoe UI,system-ui;background:#1b1426;color:#eee6fb;max-width:860px;margin:32px auto;padding:0 20px}p{color:#b9a9d6}
section{background:#2a2038;border-radius:14px;padding:14px 18px;margin:14px 0}h1{margin:0}h2{margin:0 0 8px;font-size:18px}
input{font:inherit;background:#1b1426;color:#fff;border:1px solid #4a3b63;border-radius:8px;padding:6px 10px}input.t{flex:1}input.n{width:130px}input[type=number]{width:80px}
.r{display:flex;gap:8px;margin:6px 0;align-items:center}button{font:inherit;font-weight:600;background:#8b5cf6;color:#fff;border:0;border-radius:10px;padding:8px 14px;cursor:pointer}
button.x{background:#4a3b63}a{color:#c4a6ff}label{margin-right:16px}</style>
<p><a href="/">&larr; Slime Link</a></p><h1>Chat bot</h1><p id=u></p>
<section class=r><label><input type=checkbox id=enabled> <b>Bot is on</b> (posts in your YouTube chat as your channel)</label></section>
<section><h2>Commands</h2><p>Empty text = command off. You can use {user}, {uptime} and {title}. <b>!commands</b> is built in and lists everything.</p><div id=c></div><button class=x id=ac>+ Command</button></section>
<section><h2>Reminders</h2><div id=t></div><button class=x id=at>+ Reminder</button>
<p><label>One every <input type=number id=every_minutes> min</label><label>only after <input type=number id=min_chat> chat messages</label></p></section>
<section><h2>Limits</h2><p><label>Messages per day <input type=number id=daily_messages></label><label>Same command every <input type=number id=cooldown> s</label><label>Each viewer every <input type=number id=user_cooldown> s</label></p></section>
<p><button id=save>Save</button> <span id=m></span></p>
<script>const $=i=>document.getElementById(i),N=['daily_messages','cooldown','user_cooldown','every_minutes','min_chat'];
const row=(box,vals)=>{const d=document.createElement('div');d.className='r';vals.forEach(([c,v,p])=>{const i=document.createElement('input');i.className=c;i.value=v;i.placeholder=p;if(c=='t')i.maxLength=200;d.append(i)});
const b=document.createElement('button');b.className='x';b.textContent='✕';b.onclick=()=>d.remove();d.append(b);$(box).append(d)};
const show=s=>{$('c').textContent=$('t').textContent='';$('enabled').checked=s.enabled;N.forEach(k=>$(k).value=s[k]);
Object.entries(s.commands).forEach(([k,v])=>row('c',[['n','!'+k,'!name'],['t',v,'what the bot says (empty = off)']]));s.timers.forEach(t=>row('t',[['t',t,'message']]));
$('u').textContent=`Posted today: ${s.sent} of ${s.daily_messages} messages. YouTube limit used: ${s.used} of 10000.`};
$('ac').onclick=()=>row('c',[['n','','!name'],['t','','what the bot says']]);$('at').onclick=()=>row('t',[['t','','message']]);
$('save').onclick=async()=>{const b={enabled:$('enabled').checked,commands:{},timers:[...$('t').querySelectorAll('input')].map(i=>i.value)};N.forEach(k=>b[k]=+$(k).value);
$('c').querySelectorAll('.r').forEach(r=>{const[n,t]=r.querySelectorAll('input');if(n.value)b.commands[n.value]=t.value});
try{const r=await fetch('/api/bot',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});if(!r.ok)throw 0;show(await r.json());$('m').textContent='Saved'}catch{$('m').textContent='Could not save'}setTimeout(()=>$('m').textContent='',2000)};
fetch('/api/bot').then(r=>r.json()).then(show)</script>"""


def state():
    return {**load(), "sent": quota.sent, "used": quota.used}
