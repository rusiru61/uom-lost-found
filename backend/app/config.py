import os

from dotenv import load_dotenv

load_dotenv()


def _required(name: str) -> str:
    value = os.getenv(name)
    if not value:
        raise RuntimeError(f"Missing required environment variable: {name}")
    return value


MONGO_URL = _required("MONGO_URL")
DATABASE_NAME = _required("DATABASE_NAME")

SECRET_KEY = _required("SECRET_KEY")
ALGORITHM = os.getenv("ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "15"))

CLOUDINARY_CLOUD_NAME = os.getenv("CLOUDINARY_CLOUD_NAME")
CLOUDINARY_API_KEY = os.getenv("CLOUDINARY_API_KEY")
CLOUDINARY_API_SECRET = os.getenv("CLOUDINARY_API_SECRET")

# Comma-separated list, e.g. "http://localhost:5173,https://uom-lostfound.vercel.app"
CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")
    if origin.strip()
]

FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5173").rstrip("/")

BREVO_API_KEY = os.getenv("BREVO_API_KEY")
MAIL_FROM_EMAIL = os.getenv("MAIL_FROM_EMAIL")
MAIL_FROM_NAME = os.getenv("MAIL_FROM_NAME", "UoM Lost & Found")
REFRESH_TOKEN_EXPIRE_DAYS = int(os.getenv("REFRESH_TOKEN_EXPIRE_DAYS", "30"))

# Optional. Lets several API copies share rate-limit counters and chat delivery.
REDIS_URL = os.getenv("REDIS_URL") or None

# Read at call time so tests can change it
def refresh_reuse_grace_seconds() -> int:
    return int(os.getenv("REFRESH_REUSE_GRACE_SECONDS", "20"))


# Read at call time (not import time) so tests can switch them on and off
def email_verification_required() -> bool:
    return os.getenv("REQUIRE_EMAIL_VERIFICATION", "false").lower() == "true"


def allowed_email_domains() -> list[str]:
    raw = os.getenv("ALLOWED_EMAIL_DOMAINS", "")
    return [d.strip().lower() for d in raw.split(",") if d.strip()]


def report_hide_threshold() -> int:
    """How many different eligible people must report something to hide it."""
    return int(os.getenv("REPORT_HIDE_THRESHOLD", "3"))


def report_min_account_days() -> int:
    """Reports from accounts younger than this don't count towards hiding."""
    return int(os.getenv("REPORT_MIN_ACCOUNT_DAYS", "3"))


def archive_after_days() -> int:
    """Open items older than this are archived unless their owner renews them."""
    return int(os.getenv("ARCHIVE_AFTER_DAYS", "60"))


def archive_warning_days() -> int:
    """The least notice an owner gets before their item is archived."""
    return int(os.getenv("ARCHIVE_WARNING_DAYS", "7"))


def admin_emails() -> set[str]:
    raw = os.getenv("ADMIN_EMAILS", "")
    return {e.strip().lower() for e in raw.split(",") if e.strip()}


# Web Push identifies this server to browsers' push services with a key pair.
# Without both keys the feature switches itself off.
def vapid_settings() -> tuple[str | None, str | None, str]:
    return (
        os.getenv("VAPID_PUBLIC_KEY") or None,
        os.getenv("VAPID_PRIVATE_KEY") or None,
        os.getenv("VAPID_SUBJECT") or "mailto:admin@example.com",
    )