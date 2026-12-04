"""YouTube sign-in (read the live stream and its chat)."""
from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import InstalledAppFlow
from googleapiclient.discovery import build

from store import SECRETS_DIR

SCOPES = ["https://www.googleapis.com/auth/youtube"]
CLIENT_FILE = SECRETS_DIR / "youtube_client_secret.json"
TOKEN_FILE = SECRETS_DIR / "youtube_token.json"


def has_client_file():
    return CLIENT_FILE.exists()


def _creds():
    if not TOKEN_FILE.exists():
        return None
    creds = Credentials.from_authorized_user_file(str(TOKEN_FILE), SCOPES)
    if creds.expired and creds.refresh_token:
        creds.refresh(Request())
        TOKEN_FILE.write_text(creds.to_json(), encoding="utf-8")
    return creds if creds.valid else None


def is_connected():
    try:
        return _creds() is not None
    except Exception:
        return False


def is_expired():
    """Signed in before, but the sign-in no longer works (Google 'Testing' apps expire after 7 days)."""
    return TOKEN_FILE.exists() and not is_connected()


def connect():
    """Opens Google sign-in in the PC's browser and stores the token."""
    if not CLIENT_FILE.exists():
        raise RuntimeError(f"{CLIENT_FILE} is missing (see README).")
    flow = InstalledAppFlow.from_client_secrets_file(str(CLIENT_FILE), SCOPES)
    creds = flow.run_local_server(port=0, open_browser=True, prompt="consent")
    TOKEN_FILE.write_text(creds.to_json(), encoding="utf-8")


def disconnect():
    TOKEN_FILE.unlink(missing_ok=True)


def _yt():
    creds = _creds()
    if not creds:
        raise RuntimeError("YouTube is not connected.")
    return build("youtube", "v3", credentials=creds, cache_discovery=False)
