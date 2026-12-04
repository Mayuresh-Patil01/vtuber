"""Settings and sign-ins. Kept in %LOCALAPPDATA%\\StreamPrep (where they already were), outside OneDrive. Never share that folder."""
import copy
import glob
import json
import os
import secrets
import shutil
import threading
from pathlib import Path

DATA_DIR = Path(os.environ.get("SLIME_LINK_DATA") or Path(os.environ.get("LOCALAPPDATA") or Path.home()) / "StreamPrep")
CONFIG_PATH = DATA_DIR / "config.json"
SECRETS_DIR = DATA_DIR / "secrets"
DEFAULTS = {"access_key": "", "kick": {"client_id": "", "client_secret": ""},
            "obs": {"host": "127.0.0.1", "port": 4455, "password": ""}, "link": {"kick_sync": True}}
_lock = threading.Lock()


def _merge(defaults, data):
    out = copy.deepcopy(defaults)
    for k, v in (data or {}).items():
        out[k] = _merge(out[k], v) if isinstance(v, dict) and isinstance(out.get(k), dict) else v
    return out


def _write(cfg):
    tmp = CONFIG_PATH.with_suffix(".tmp")
    tmp.write_text(json.dumps(cfg, indent=2), encoding="utf-8")
    os.replace(tmp, CONFIG_PATH)


def load():
    with _lock:
        data = json.loads(CONFIG_PATH.read_text(encoding="utf-8-sig")) if CONFIG_PATH.exists() else {}
        cfg = _merge(DEFAULTS, data)
        if not cfg["access_key"]:
            cfg["access_key"] = secrets.token_urlsafe(12)
            _write(cfg)
        return cfg


def save(cfg):
    with _lock:
        _write(cfg)


def find_adb():
    found = shutil.which("adb")
    if found:
        return found
    local = os.environ.get("LOCALAPPDATA", "")
    for p in (r"Microsoft\WinGet\Links\adb.exe", r"Microsoft\WinGet\Packages\Google.PlatformTools*\platform-tools\adb.exe"):
        hits = glob.glob(os.path.join(local, p))
        if hits:
            return hits[0]
    return None


SECRETS_DIR.mkdir(parents=True, exist_ok=True)
