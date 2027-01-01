from app.db.database import db
from app.exceptions import ForbiddenError, NotFoundError
from app.schemas.claim import ClaimStatus
from app.services.items import get_item_or_404
from bson import ObjectId


async def get_participants(item_id: str, user_id: str) -> dict:
    """Who is on the other side of this item's approved claim?

    Only the two people on that claim may ask. Everyone else gets a 403.
    """
    item = await get_item_or_404(item_id)

    claim = await db.claims.find_one(
        {"item_id": item_id, "status": ClaimStatus.APPROVED.value}
    )

    if item["created_by"] == user_id:
        if not claim:
            raise NotFoundError("No claim has been approved yet")
        return {"item": item, "role": "owner", "other_id": claim["user_id"]}

    # Anyone who isn't the approved claimant learns nothing about the claim
    if not claim or claim["user_id"] != user_id:
        raise ForbiddenError("Not authorized")

    return {"item": item, "role": "claimant", "other_id": item["created_by"]}


async def get_handover(item_id: str, user_id: str) -> dict:
    parties = await get_participants(item_id, user_id)
    other = await db.users.find_one({"_id": ObjectId(parties["other_id"])})
    other = other or {"name": "Deleted user"}

    return {
        "your_role": parties["role"],
        "contact": {"name": other["name"], "phone": other.get("phone")},
    }