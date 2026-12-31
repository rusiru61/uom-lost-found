from datetime import UTC, datetime

from app.db.database import db


async def record(
    admin_id: str,
    action: str,
    target_type: str,
    target_id: str,
    *,
    owner_id: str | None = None,
    label: str | None = None,
    reason: str | None = None,
) -> None:
    """One line in the log. `label` is a title to recognise removed content by."""
    await db.admin_actions.insert_one(
        {
            "admin_id": admin_id,
            "action": action,
            "target_type": target_type,
            "target_id": target_id,
            "owner_id": owner_id,
            "label": label,
            "reason": reason,
            "created_at": datetime.now(UTC),
        }
    )