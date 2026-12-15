from datetime import UTC, datetime


def to_iso(value: datetime) -> str:
    if value.tzinfo is None:
        value = value.replace(tzinfo=UTC)
    return value.isoformat()


def as_utc(value: datetime) -> datetime:
    """MongoDB hands back naive datetimes; they're always UTC."""
    return value if value.tzinfo else value.replace(tzinfo=UTC)