"""Who may still see content that reports have hidden."""

from bson import ObjectId

from app.db.database import db
from app.exceptions import NotFoundError
from app.utils.admin import is_admin_user

# Add this to any query whose results the public sees
VISIBLE = {"hidden": {"$ne": True}}


async def is_admin_id(user_id: str | None) -> bool:
    if not user_id:
        return False
    user = await db.users.find_one({"_id": ObjectId(user_id)})
    return bool(user) and is_admin_user(user)


async def ensure_item_visible(item: dict, viewer_id: str | None) -> None:
    if not item.get("hidden"):
        return

    if viewer_id:
        if viewer_id == item["created_by"] or await is_admin_id(viewer_id):
            return
        # An existing claim continues, and its chat is on the item's page
        if await db.claims.find_one(
            {"item_id": str(item["_id"]), "user_id": viewer_id}
        ):
            return

    raise NotFoundError("Item not found")


async def ensure_listing_visible(listing: dict, viewer_id: str | None) -> None:
    if not listing.get("hidden"):
        return

    if viewer_id == listing["seller_id"] or await is_admin_id(viewer_id):
        return

    raise NotFoundError("Listing not found")