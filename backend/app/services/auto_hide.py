from datetime import UTC, datetime, timedelta

from bson import ObjectId

from app.config import report_hide_threshold, report_min_account_days
from app.db.database import db
from app.schemas.report import ReportStatus

COLLECTIONS = {"item": "items", "listing": "listings", "comment": "comments"}


async def _count_eligible_reporters(target_type: str, target_id: str) -> int:
    reports = await db.reports.find(
        {
            "target_type": target_type,
            "target_id": target_id,
            "status": ReportStatus.OPEN.value,
        },
        projection={"reporter_id": 1},
    ).to_list(length=500)

    cutoff = datetime.now(UTC) - timedelta(days=report_min_account_days())

    # One report per person is guaranteed by a unique index
    return await db.users.count_documents(
        {
            "_id": {"$in": [ObjectId(r["reporter_id"]) for r in reports]},
            "banned": {"$ne": True},
            "demo": {"$ne": True},
            "email_verified": {"$ne": False},
            # Accounts from before this date was stored count as old enough
            "$or": [
                {"created_at": {"$lte": cutoff}},
                {"created_at": {"$exists": False}},
            ],
        }
    )


async def hide_if_reported_enough(target_type: str, target_id: str) -> bool:
    """Returns True only for the report that actually hides the content."""
    # Chat messages have only one other reader, so an admin always decides
    if target_type not in COLLECTIONS:
        return False
    if await _count_eligible_reporters(target_type, target_id) < report_hide_threshold():
        return False

    collection = getattr(db, COLLECTIONS[target_type])
    result = await collection.update_one(
        # report_cleared: an admin has looked and restored it
        {
            "_id": ObjectId(target_id),
            "hidden": {"$ne": True},
            "report_cleared": {"$ne": True},
        },
        {"$set": {"hidden": True}},
    )
    return bool(result.modified_count)