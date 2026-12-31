"""How far each person has read, for "Seen". Only the message id is kept."""

from bson import ObjectId

from app.db.database import db


async def receipts_on(*user_ids: str) -> bool:
    """Both people need receipts on: switching yours off hides theirs too."""
    off = await db.users.find_one(
        {"_id": {"$in": [ObjectId(i) for i in user_ids]}, "read_receipts": False},
        {"_id": 1},
    )
    return off is None


async def other_read_id(room: str, user_id: str, other_id: str) -> str | None:
    if not await receipts_on(user_id, other_id):
        return None
    receipt = await db.read_receipts.find_one({"room": room, "user_id": other_id})
    return receipt["message_id"] if receipt else None