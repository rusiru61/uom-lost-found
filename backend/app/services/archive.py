"""Archiving old open items. Safe to run late or twice."""

from datetime import UTC, datetime, timedelta

from pymongo.errors import DuplicateKeyError

from app.config import archive_after_days, archive_warning_days
from app.db.database import db
from app.schemas.claim import ClaimStatus
from app.schemas.item import ItemStatus
from app.services import notifications
from app.services.loan_reminders import send_loan_reminders
from app.services.account import purge_handled_snapshots

OPEN = [ItemStatus.LOST.value, ItemStatus.FOUND.value]
# Brevo's free plan has a daily limit, so old items are warned in batches
MAX_WARNINGS_PER_RUN = 50


async def _claim_run() -> bool:
    """True once a day, for one server only."""
    now = datetime.now(UTC)
    try:
        await db.task_runs.update_one(
            {"_id": "daily", "last_run": {"$lte": now - timedelta(hours=23)}},
            {"$set": {"last_run": now}},
            upsert=True,
        )
    except DuplicateKeyError:
        return False
    return True


async def _open_items(age_days: int, extra: dict):
    """Open items whose clock started at least age_days ago."""
    skipped = [
        str(user["_id"])
        async for user in db.users.find(
            {"$or": [{"demo": True}, {"banned": True}]}, {"_id": 1}
        )
    ]
    cutoff = datetime.now(UTC) - timedelta(days=age_days)
    query = {
        "status": {"$in": OPEN},
        "archived": {"$ne": True},
        "hidden": {"$ne": True},
        "created_by": {"$nin": skipped},
        "$or": [
            {"renewed_at": {"$lte": cutoff}},
            {"renewed_at": {"$exists": False}, "created_at": {"$lte": cutoff}},
        ],
        **extra,
    }
    async for item in db.items.find(query).sort("created_at", 1):
        # Never while someone is waiting for the owner's answer
        if not await db.claims.find_one(
            {"item_id": str(item["_id"]), "status": ClaimStatus.PENDING.value}
        ):
            yield item


async def _send_warnings() -> int:
    sent = 0
    age = archive_after_days() - archive_warning_days()

    async for item in _open_items(age, {"expiry_warned_at": {"$exists": False}}):
        result = await db.items.update_one(
            {"_id": item["_id"], "expiry_warned_at": {"$exists": False}},
            {"$set": {"expiry_warned_at": datetime.now(UTC)}},
        )
        if result.modified_count:
            await notifications.notify_expiry_warning(item)
            sent += 1
        if sent >= MAX_WARNINGS_PER_RUN:
            break

    return sent


async def _archive() -> int:
    archived = 0
    notice_over = datetime.now(UTC) - timedelta(days=archive_warning_days())
    warned = {"expiry_warned_at": {"$lte": notice_over}}

    async for item in _open_items(archive_after_days(), warned):
        # Matching the warning means a renewal made just now wins
        result = await db.items.update_one(
            {"_id": item["_id"], "expiry_warned_at": item["expiry_warned_at"]},
            {"$set": {"archived": True, "archived_at": datetime.now(UTC)}},
        )
        archived += result.modified_count

    return archived


async def run_daily_if_due() -> dict:
    if not await _claim_run():
        return {"ran": False, "warned": 0, "archived": 0, "reminded": 0}

    await purge_handled_snapshots()
    archived = await _archive()
    warned = await _send_warnings()
    reminded = await send_loan_reminders()
    return {"ran": True, "warned": warned, "archived": archived, "reminded": reminded}