"""
Secure local storage for Zerodha access_token.
Token is valid only for the trading day.
"""
import json
import base64
from datetime import datetime, date
from pathlib import Path
from cryptography.fernet import Fernet
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC

from config import get_settings

def _get_fernet() -> Fernet:
    settings = get_settings()
    salt = b"zerotha-api-salt-v1"
    kdf = PBKDF2HMAC(
        algorithm=hashes.SHA256(),
        length=32,
        salt=salt,
        iterations=100_000,
    )
    key = base64.urlsafe_b64encode(kdf.derive(settings.kite_api_secret.encode()))
    return Fernet(key)


def save_token(access_token: str, login_time: datetime | None = None) -> None:
    settings = get_settings()
    payload = {
        "access_token": access_token,
        "login_time": (login_time or datetime.now()).isoformat(),
        "login_date": date.today().isoformat(),
    }
    fernet = _get_fernet()
    encrypted = fernet.encrypt(json.dumps(payload).encode())
    Path(settings.token_file).write_bytes(encrypted)


def load_token() -> dict | None:
    settings = get_settings()
    path = Path(settings.token_file)
    if not path.exists():
        return None
    try:
        fernet = _get_fernet()
        raw = fernet.decrypt(path.read_bytes())
        return json.loads(raw.decode())
    except Exception:
        return None


def is_token_valid_today() -> bool:
    data = load_token()
    if not data:
        return False
    return data.get("login_date") == date.today().isoformat()


def clear_token() -> None:
    settings = get_settings()
    path = Path(settings.token_file)
    if path.exists():
        path.unlink()
