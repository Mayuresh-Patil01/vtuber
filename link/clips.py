"""✂️ Clip button: save the last 3 minutes from OBS's replay buffer and log the moment.

Every press appends one line to the clip log (JSON Lines), even if OBS fails, so the moment can
still be cut from the YouTube VOD later. Each line holds: when (wall clock), where in the stream
(OBS stream time), which YouTube video, the replay file OBS saved, and the chat from those minutes.

The log lives in the Studio's media folder (Studio reads it; nothing is imported either way).
"""
import datetime as dt
import json
import threading
import time
from pathlib import Path

REPLAY_SECONDS = 180
REPLAY_MB = 1024           # RAM cap for the buffer; 3 min of an 8-15 Mb/s recording fits easily
CHAT_WINDOW_S = REPLAY_SECONDS
DEFAULT_LOG = Path(__file__).resolve().parents[2] / "studio" / "media" / "clips" / "markers.jsonl"
_write_lock = threading.Lock()


def ensure_buffer(c) -> bool:
    """Start the replay buffer with a 3-minute window if it is off. True if it was started."""
    if c.get_replay_buffer_status().output_active:
        return False
    adv = c.get_profile_parameter("Output", "Mode").parameter_value == "Advanced"
    sec = "AdvOut" if adv else "SimpleOutput"
    c.set_profile_parameter(sec, "RecRB", "true")
    c.set_profile_parameter(sec, "RecRBTime", str(REPLAY_SECONDS))
    try:
        size = int(c.get_profile_parameter(sec, "RecRBSize").parameter_value or 0)
    except (TypeError, ValueError):
        size = 0
    if size < REPLAY_MB:
        c.set_profile_parameter(sec, "RecRBSize", str(REPLAY_MB))
    c.start_replay_buffer()
    return True


def _secs(timecode: str) -> int:
    h, m, s = timecode.split(".")[0].split(":")
    return int(h) * 3600 + int(m) * 60 + int(s)


def _next_n(log: Path) -> int:
    if not log.exists():
        return 1
    lines = [l for l in log.read_text(encoding="utf-8").splitlines() if l.strip()]
    try:
        return int(json.loads(lines[-1])["n"]) + 1 if lines else 1
    except (ValueError, KeyError):
        return len(lines) + 1


def clip(c, log: Path, video: dict | None, chat: list[dict], now: float | None = None,
         sleep=time.sleep) -> dict:
    """Save the replay (if OBS can) and append the moment to `log`. `c` is an obs-websocket
    client or None when OBS is unreachable. Never raises: the timestamp is always kept."""
    now = time.time() if now is None else now
    rec = {
        "n": 0, "at": dt.datetime.fromtimestamp(now).astimezone().isoformat(timespec="seconds"),
        "unix": round(now, 1), "stream_time": None, "stream_seconds": None, "record_time": None,
        "youtube_id": (video or {}).get("id"), "youtube_started": (video or {}).get("started"),
        "replay_seconds": REPLAY_SECONDS, "replay_file": None, "replay_error": None,
        "chat": [{"u": m["u"], "t": m["t"], "at": m["at"]} for m in chat
                 if m.get("p") != "sys" and m.get("at") and now - CHAT_WINDOW_S <= m["at"] <= now],
    }
    if c is None:
        rec["replay_error"] = "OBS is not reachable (is it open, with WebSocket on?)"
    else:
        try:
            s = c.get_stream_status()
            if s.output_active:
                rec["stream_time"] = s.output_timecode.split(".")[0]
                rec["stream_seconds"] = _secs(s.output_timecode)
            r = c.get_record_status()
            if r.output_active:
                rec["record_time"] = r.output_timecode.split(".")[0]
        except Exception as e:  # noqa: BLE001
            rec["replay_error"] = f"could not read stream time: {e}"
        try:
            if ensure_buffer(c):
                rec["replay_error"] = ("the replay buffer was off; started it now. It fills over the "
                                       "next 3 minutes, so this press only saved the timestamp")
            else:
                before = c.get_last_replay_buffer_replay().saved_replay_path
                c.save_replay_buffer()
                for _ in range(40):                      # OBS writes the file in the background
                    path = c.get_last_replay_buffer_replay().saved_replay_path
                    if path and path != before:
                        rec["replay_file"] = path
                        break
                    sleep(0.25)
                else:
                    rec["replay_error"] = "OBS did not report a saved replay within 10 s"
        except Exception as e:  # noqa: BLE001
            rec["replay_error"] = f"replay save failed: {e}"
    with _write_lock:
        log.parent.mkdir(parents=True, exist_ok=True)
        rec["n"] = _next_n(log)
        with log.open("a", encoding="utf-8") as f:
            f.write(json.dumps(rec, ensure_ascii=False) + "\n")
    return rec
