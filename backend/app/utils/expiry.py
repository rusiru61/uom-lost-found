from datetime import datetime, timedelta

from app.config import archive_after_days, archive_warning_days


def archive_date(item: dict) -> datetime | None:
    """When a warned item will be archived. None if no warning is out."""
    warned = item.get("expiry_warned_at")
    if not warned:
        return None

    started = item.get("renewed_at") or item["created_at"]
    return max(
        started + timedelta(days=archive_after_days()),
        warned + timedelta(days=archive_warning_days()),
    )