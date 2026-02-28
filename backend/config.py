import os
from pathlib import Path


BASE_DIR = Path(__file__).parent
DATA_DIR = BASE_DIR / "data"


def _bool_env(name: str, default: bool) -> bool:
    raw = os.getenv(name)
    if raw is None:
        return default
    return raw.strip().lower() in {"1", "true", "yes", "on"}


API_HOST = os.getenv("API_HOST", "127.0.0.1")
API_PORT = int(os.getenv("API_PORT", "8001"))
FRONTEND_ORIGIN = os.getenv("FRONTEND_ORIGIN", "*")

SQLITE_PATH = os.getenv("SQLITE_PATH", str(DATA_DIR / "smarttender.db"))
USE_SQLITE = _bool_env("USE_SQLITE", True)

CV_MAX_UPLOAD_MB = int(os.getenv("CV_MAX_UPLOAD_MB", "8"))
CV_MAX_UPLOAD_BYTES = CV_MAX_UPLOAD_MB * 1024 * 1024
