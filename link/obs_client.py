"""OBS via obs-websocket (built into OBS 28+). Enable it in OBS: Tools > WebSocket Server Settings.

One shared connection is reused (and re-opened if OBS restarts); a lock keeps threads from
talking over each other on it.
"""
import json
import os
import threading
from pathlib import Path

import obsws_python as obs
from obsws_python.error import OBSSDKRequestError

OBS_WS_CONFIG = Path(os.environ.get("APPDATA", "")) / "obs-studio" / "plugin_config" / "obs-websocket" / "config.json"

_lock = threading.RLock()
_conn = {"client": None, "key": None}


def _password(obs_cfg):
    if obs_cfg.get("password"):
        return obs_cfg["password"]
    # Same PC: read the password OBS generated, so you don't have to copy it.
    try:
        return json.loads(OBS_WS_CONFIG.read_text(encoding="utf-8")).get("server_password") or None
    except Exception:
        return None


def _drop():
    c = _conn["client"]
    _conn["client"] = None
    if c:
        try:
            c.disconnect()
        except Exception:
            pass


def _call(obs_cfg, fn):
    """Runs fn(client) on the shared connection; reconnects once if the old one went stale."""
    with _lock:
        key = (obs_cfg["host"], int(obs_cfg["port"]), _password(obs_cfg))
        for attempt in (1, 2):
            if _conn["client"] is None or _conn["key"] != key:
                _drop()
                _conn["client"] = obs.ReqClient(host=key[0], port=key[1], password=key[2], timeout=3)
                _conn["key"] = key
            try:
                return fn(_conn["client"])
            except OBSSDKRequestError:
                raise  # OBS answered with an error (e.g. unknown input): connection is fine
            except Exception:
                _drop()
                if attempt == 2:
                    raise


def status(obs_cfg):
    try:
        def get(c):
            return {
                "connected": True,
                "scenes": [s["sceneName"] for s in reversed(c.get_scene_list().scenes)],
                "current_scene": c.get_current_program_scene().current_program_scene_name,
                "streaming": c.get_stream_status().output_active,
            }
        return _call(obs_cfg, get)
    except Exception as e:
        return {"connected": False, "error": str(e)[:200] or type(e).__name__}


def program_shot(obs_cfg, width, height, quality):
    """What viewers see right now, as a small JPEG (data: URL)."""
    def get(c):
        scene = c.get_current_program_scene().current_program_scene_name
        return c.get_source_screenshot(scene, "jpg", width, height, quality).image_data
    return _call(obs_cfg, get)


_last_bytes = {"bytes": None, "t": None, "kbps": None, "result": None}


def health(obs_cfg):
    """Main (YouTube) stream health from OBS: live, time, bitrate, dropped frames, congestion, fps, cpu.
    The Kick copy goes through the multi-RTMP plugin, which OBS doesn't report here."""
    import time

    def get(c):
        s, st = c.get_stream_status(), c.get_stats()
        now, live = time.monotonic(), bool(s.output_active)
        kbps = _last_bytes.get("kbps") if live else None
        if live and _last_bytes["bytes"] is not None and s.output_bytes >= _last_bytes["bytes"]:
            dt = now - _last_bytes["t"]
            if dt < 1.0:  # asked again too soon (e.g. right after a mute tap): keep the last reading
                return {**_last_bytes["result"], "kbps": kbps} if _last_bytes.get("result") else None
            kbps = round((s.output_bytes - _last_bytes["bytes"]) * 8 / 1000 / dt)
        _last_bytes.update(bytes=s.output_bytes if live else None, t=now, kbps=kbps)
        total = s.output_total_frames or 0
        _last_bytes["result"] = result = {
            "live": live,
            "reconnecting": bool(s.output_reconnecting),
            "time": s.output_timecode.split(".")[0] if live else "",
            "kbps": kbps,
            "dropped_pct": round(100 * s.output_skipped_frames / total, 1) if total else 0.0,
            "congestion": round(s.output_congestion or 0, 2),
            "fps": round(st.active_fps or 0),
            "cpu": round(st.cpu_usage or 0),
        }
        return result
    try:
        return _call(obs_cfg, get)
    except Exception:
        _last_bytes.update(bytes=None, t=None)
        return None
