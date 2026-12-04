"""Kick public API (docs.kick.com): OAuth 2.1 + PKCE, update stream title / category / tags.

Kick has no API for thumbnails; Kick uses a frame from your stream.
"""
import base64
import hashlib
import json
import secrets
import time
import urllib.parse

import requests

from store import SECRETS_DIR

AUTH_URL = "https://id.kick.com/oauth/authorize"
TOKEN_URL = "https://id.kick.com/oauth/token"
API = "https://api.kick.com/public"
SCOPES = "user:read channel:read channel:write"
TOKEN_FILE = SECRETS_DIR / "kick_token.json"

_pending = {}  # state -> code_verifier


def redirect_uri(port):
    return f"http://localhost:{port}/kick/callback"


def login_url(kick_cfg, port):
    verifier = secrets.token_urlsafe(64)
    challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).rstrip(b"=").decode()
    state = secrets.token_urlsafe(16)
    _pending[state] = verifier
    return AUTH_URL + "?" + urllib.parse.urlencode({
        "client_id": kick_cfg["client_id"], "response_type": "code", "redirect_uri": redirect_uri(port),
        "scope": SCOPES, "code_challenge": challenge, "code_challenge_method": "S256", "state": state,
    })


def _store(tok):
    tok["expires_at"] = time.time() + int(tok.get("expires_in", 3600)) - 60
    TOKEN_FILE.write_text(json.dumps(tok), encoding="utf-8")


def finish_login(kick_cfg, port, code, state):
    verifier = _pending.pop(state, None)
    if not verifier:
        raise RuntimeError("Login session expired or state mismatch; try Connect Kick again.")
    r = requests.post(TOKEN_URL, data={
        "grant_type": "authorization_code", "code": code, "client_id": kick_cfg["client_id"],
        "client_secret": kick_cfg["client_secret"], "redirect_uri": redirect_uri(port), "code_verifier": verifier,
    }, timeout=20)
    r.raise_for_status()
    _store(r.json())


def _token(kick_cfg):
    if not TOKEN_FILE.exists():
        raise RuntimeError("Kick is not connected.")
    tok = json.loads(TOKEN_FILE.read_text(encoding="utf-8"))
    if time.time() >= tok.get("expires_at", 0):
        r = requests.post(TOKEN_URL, data={
            "grant_type": "refresh_token", "refresh_token": tok["refresh_token"],
            "client_id": kick_cfg["client_id"], "client_secret": kick_cfg["client_secret"],
        }, timeout=20)
        r.raise_for_status()
        new = r.json()
        new.setdefault("refresh_token", tok["refresh_token"])
        _store(new)
        tok = new
    return tok["access_token"]


def _req(kick_cfg, method, path, **kw):
    r = requests.request(method, API + path, headers={"Authorization": f"Bearer {_token(kick_cfg)}"}, timeout=45, **kw)
    if not r.ok:
        raise RuntimeError(f"Kick API {r.status_code}: {r.text[:200]}")
    return r.json() if r.content else {}


def is_connected():
    return TOKEN_FILE.exists()


def disconnect():
    TOKEN_FILE.unlink(missing_ok=True)


def my_channel(kick_cfg):
    data = _req(kick_cfg, "GET", "/v1/channels").get("data") or []
    return data[0] if data else None


def search_categories(kick_cfg, query):
    query = query.strip()
    if len(query) < 2:
        return []
    try:  # word search (v1, deprecated but still the only free-text search)
        data = _req(kick_cfg, "GET", "/v1/categories", params={"q": query}).get("data") or []
    except Exception:
        data = _req(kick_cfg, "GET", "/v2/categories", params={"name": query, "limit": 20}).get("data") or []
    return [{"id": c["id"], "name": c["name"]} for c in data[:15]]


def update_stream(kick_cfg, title=None, category_id=None, tags=None):
    # Kick's API answers 520 when title and category are sent together (tested Nov 2026),
    # but each field alone returns 204, so send them one at a time.
    bodies = []
    if category_id:
        bodies.append({"category_id": int(category_id)})
    if title:
        bodies.append({"stream_title": title[:140]})
    if tags:
        bodies.append({"custom_tags": [t[:25] for t in tags][:10]})
    for body in bodies:
        _req(kick_cfg, "PATCH", "/v1/channels", json=body)
