from app.db.database import db
from app.exceptions import ForbiddenError, NotFoundError
from app.schemas.claim import ClaimStatus
from app.services.items import get_item_or_404
from app.services.profile import get_user_or_404


async def get_handover(item_id: str, user_id: str) -> dict:
    item = await get_item_or_404(item_id)

    claim = await db.claims.find_one(
        {"item_id": item_id, "status": ClaimStatus.APPROVED.value}
    )

    if item["created_by"] == user_id:
        if not claim:
            raise NotFoundError("No claim has been approved yet")
        role, other_id = "owner", claim["user_id"]
    else:
        # Anyone who isn't the approved claimant learns nothing about the claim
        if not claim or claim["user_id"] != user_id:
            raise ForbiddenError("Not authorized")
        role, other_id = "claimant", item["created_by"]

    other = await get_user_or_404(other_id)

    return {
        "your_role": role,
        "contact": {"name": other["name"], "phone": other.get("phone")},
    }