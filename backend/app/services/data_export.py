"""Everything stored about one person, without other people's details."""

from datetime import UTC, datetime

from bson import ObjectId

from app.db.database import db


def _clean(value):
    if isinstance(value, dict):
        return {("id" if k == "_id" else k): _clean(v) for k, v in value.items()}
    if isinstance(value, list):
        return [_clean(v) for v in value]
    if isinstance(value, ObjectId):
        return str(value)
    if isinstance(value, datetime):
        return value.isoformat()
    return value


async def _find(collection, query: dict, hide: tuple[str, ...] = ()) -> list:
    projection = {field: 0 for field in hide} or None
    docs = await collection.find(query, projection).to_list(length=None)
    return _clean(docs)


async def export_data(user_id: str) -> dict:
    mine = {"user_id": user_id}
    [profile] = await _find(
        db.users, {"_id": ObjectId(user_id)}, hide=("password", "token_version")
    )

    return {
        "exported_at": datetime.now(UTC).isoformat(),
        "profile": profile,
        "items": await _find(db.items, {"created_by": user_id}),
        "listings": await _find(db.listings, {"seller_id": user_id}),
        "comments": await _find(db.comments, mine),
        "claims": await _find(db.claims, mine),
        "borrowed": await _find(
            db.loans, {"borrower_id": user_id}, hide=("owner_id",)
        ),
        # Who asked, and what they wrote, belongs to them
        "lent": await _find(
            db.loans, {"owner_id": user_id}, hide=("borrower_id", "message")
        ),
        "messages_you_sent": await _find(
            db.messages, {"sender_id": user_id}, hide=("sender_id",)
        ),
        "saved_searches": await _find(db.saved_searches, mine),
        "alerts": await _find(db.alerts, mine),
        "reports_you_made": await _find(
            db.reports,
            {"reporter_id": user_id},
            hide=("reporter_id", "sender_id", "snapshot"),
        ),
        # The addresses and keys of a device would let someone send to it
        "push_devices": await _find(
            db.push_subscriptions, mine, hide=("endpoint", "p256dh", "auth")
        ),
        "logins": await _find(db.sessions, mine, hide=("token_hash",)),
        "read_receipts": await _find(db.read_receipts, mine),
    }