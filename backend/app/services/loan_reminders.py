"""Due-date reminders, run by the daily job."""

from datetime import UTC, date, datetime, timedelta

from bson import ObjectId

from app.db.database import db
from app.schemas.loan import LoanStatus
from app.services import notifications

# Return dates are picked on the borrower's calendar, and campus is UTC+5:30
CAMPUS_OFFSET = timedelta(hours=5, minutes=30)
MAX_OVERDUE_REMINDERS = 3


def campus_today() -> date:
    return (datetime.now(UTC) + CAMPUS_OFFSET).date()


def reminder_key(days_left: int) -> str | None:
    """Which reminder is due. Missed ones are skipped, never sent in a burst."""
    if days_left > 1:
        return None
    if days_left == 1:
        return "soon"
    if days_left == 0:
        return "today"
    # Days 1, 4 and 7 after the date
    return f"late{min(MAX_OVERDUE_REMINDERS, 1 + (-days_left - 1) // 3)}"


async def send_loan_reminders() -> int:
    sent = 0
    today = campus_today()
    demo = [str(u["_id"]) async for u in db.users.find({"demo": True}, {"_id": 1})]

    async for loan in db.loans.find(
        {
            "status": LoanStatus.HANDED_OVER.value,
            "due_on": {"$lte": (today + timedelta(days=1)).isoformat()},
            "return_reported_at": {"$exists": False},
            "borrower_id": {"$nin": demo},
        }
    ):
        key = reminder_key((date.fromisoformat(loan["due_on"]) - today).days)
        result = await db.loans.update_one(
            {"_id": ObjectId(loan["_id"]), "reminders": {"$ne": key}},
            {"$push": {"reminders": key}},
        )
        if result.modified_count:
            await notifications.notify_loan_reminder(loan, key)
            sent += 1

    return sent