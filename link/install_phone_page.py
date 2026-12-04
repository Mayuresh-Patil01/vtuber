"""Puts the Stream page (chat, live preview, slime buttons) on the phone through PhoneBox's own settings API.
Keeps every other page and setting, and saves a backup of PhoneBox's settings first. Run again after changing phone-widget.html."""
import json
import os
import shutil
import sys
import time
from pathlib import Path

import requests

import store

HERE = Path(__file__).resolve().parent
API = "http://127.0.0.1:8765/api/settings"
CONFIG = Path(os.environ["APPDATA"]) / "PhoneBox" / "config.json"
OLD = {"streamprep", "sp-audio-0", "sp-audio-1", "slime-start"}


def main():
    backup = CONFIG.with_name(f"config.backup-{time.strftime('%Y%m%d-%H%M%S')}.json")
    shutil.copy(CONFIG, backup)
    s = requests.get(API, timeout=10).json()
    before = {k: v for k, v in s.items() if k not in ("pages", "shortcuts")}
    others = [p for p in s["pages"] if p.get("id") != "stream"]
    s["shortcuts"] = [x for x in s.get("shortcuts", []) if x.get("id") not in OLD] + [
        {"id": "slime-start", "label": "Slime stream", "icon": "🟣", "color": "#8b5cf6", "cmd": f'"{HERE.parent / "start_vtuber.bat"}"', "toggle": False}]
    html = (HERE / "phone-widget.html").read_text(encoding="utf-8").replace("__KEY__", store.load()["access_key"])
    page = {"id": "stream", "title": "Stream", "icon": "🔴", "enabled": True,
            "widgets": [{"id": "slime-link", "type": "html", "x": 0, "y": 0, "w": 12, "h": 6, "options": {"html": html, "transparent": True}}]}
    s["pages"] = others[:1] + [page] + others[1:]
    r = requests.put(API, data=json.dumps(s).encode(), headers={"Content-Type": "application/json; charset=utf-8"}, timeout=30)
    r.raise_for_status()
    after = requests.get(API, timeout=10).json()
    same = [p for p in after["pages"] if p["id"] != "stream"] == others
    print("backup:", backup)
    print("pages:", [p["title"] for p in after["pages"]], "| other pages unchanged:", same,
          "| other settings changed:", [k for k in before if before[k] != after.get(k)] or "none")
    return 0 if same else 1


if __name__ == "__main__":
    sys.exit(main())
