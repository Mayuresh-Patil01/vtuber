"""Tests for clips.py. Run: <any python with pytest> -m pytest link/test_clips.py (OBS is faked)."""
import json
import types

import clips

T = 1_796_000_000.0   # Dec 2026; Windows can't format times near 1970


class FakeObs:
    def __init__(self, buffer_on=True, live=True, mode="Simple", fail_save=False):
        self.buffer_on, self.live, self.mode, self.fail_save = buffer_on, live, mode, fail_save
        self.params, self.calls, self.last = {}, [], "C:/Videos/Replay old.mp4"

    def get_replay_buffer_status(self):
        return types.SimpleNamespace(output_active=self.buffer_on)

    def get_stream_status(self):
        return types.SimpleNamespace(output_active=self.live, output_timecode="01:02:03.456")

    def get_record_status(self):
        return types.SimpleNamespace(output_active=False, output_timecode="00:00:00.000")

    def get_profile_parameter(self, cat, name):
        if (cat, name) == ("Output", "Mode"):
            return types.SimpleNamespace(parameter_value=self.mode)
        return types.SimpleNamespace(parameter_value=self.params.get((cat, name), "512"))

    def set_profile_parameter(self, cat, name, value):
        self.params[(cat, name)] = value

    def start_replay_buffer(self):
        self.calls.append("start")
        self.buffer_on = True

    def save_replay_buffer(self):
        if self.fail_save:
            raise RuntimeError("save failed")
        self.calls.append("save")
        self.last = "C:/Videos/Replay new.mp4"

    def get_last_replay_buffer_replay(self):
        return types.SimpleNamespace(saved_replay_path=self.last)


CHAT = [{"id": 1, "p": "yt", "u": "old", "t": "too early", "at": T - 300},
        {"id": 2, "p": "yt", "u": "amit", "t": "bhai kya shot", "at": T - 10},
        {"id": 3, "p": "sys", "u": "YouTube", "t": "Chat connected", "at": T - 5}]


def test_clip_saves_replay_and_logs_moment(tmp_path):
    obs, log = FakeObs(), tmp_path / "markers.jsonl"
    rec = clips.clip(obs, log, video={"id": "abc123", "started": "2026-12-05T15:30:00Z"},
                     chat=CHAT, now=T, sleep=lambda s: None)
    assert rec["replay_file"] == "C:/Videos/Replay new.mp4" and rec["replay_error"] is None
    assert rec["stream_time"] == "01:02:03" and rec["stream_seconds"] == 3723
    assert rec["youtube_id"] == "abc123"
    assert [m["u"] for m in rec["chat"]] == ["amit"]          # last 3 min, viewers only
    saved = [json.loads(l) for l in log.read_text(encoding="utf-8").splitlines()]
    assert saved == [rec] and rec["n"] == 1


def test_numbers_keep_counting(tmp_path):
    obs, log = FakeObs(), tmp_path / "markers.jsonl"
    for _ in range(2):
        rec = clips.clip(obs, log, video=None, chat=[], now=T, sleep=lambda s: None)
    assert rec["n"] == 2


def test_buffer_off_starts_it_and_still_logs(tmp_path):
    obs, log = FakeObs(buffer_on=False), tmp_path / "markers.jsonl"
    rec = clips.clip(obs, log, video=None, chat=[], now=T, sleep=lambda s: None)
    assert obs.calls == ["start"] and rec["replay_file"] is None
    assert "started" in rec["replay_error"]
    assert obs.params[("SimpleOutput", "RecRBTime")] == "180"
    assert log.exists()


def test_save_failure_still_logs_timestamp(tmp_path):
    obs, log = FakeObs(fail_save=True), tmp_path / "markers.jsonl"
    rec = clips.clip(obs, log, video=None, chat=[], now=T, sleep=lambda s: None)
    assert rec["replay_file"] is None and "save failed" in rec["replay_error"]
    assert rec["stream_time"] == "01:02:03"


def test_obs_down_still_logs_wall_clock(tmp_path):
    log = tmp_path / "markers.jsonl"
    rec = clips.clip(None, log, video=None, chat=[], now=T, sleep=lambda s: None)
    assert rec["stream_time"] is None and "OBS" in rec["replay_error"] and log.exists()


def test_ensure_buffer_sets_three_minutes_advanced_mode():
    obs = FakeObs(buffer_on=False, mode="Advanced")
    assert clips.ensure_buffer(obs) is True
    assert obs.params[("AdvOut", "RecRBTime")] == "180"
    assert int(obs.params[("AdvOut", "RecRBSize")]) >= 1024
    assert obs.calls == ["start"]


def test_ensure_buffer_leaves_running_buffer_alone():
    obs = FakeObs(buffer_on=True)
    assert clips.ensure_buffer(obs) is False and obs.calls == [] and obs.params == {}
