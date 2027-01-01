"""Who may still see content hidden by reports, or by its author's ban."""

from bson import ObjectId

from app.db.database import db
from app.exceptions import NotFoundError
from app.utils.admin import is_admin_user

# Add this to any query whose results the public sees. Two separate flags, so that
# unbanning someone doesn't bring back what reports had hidden.
VISIBLE = {"hidden": {"$ne": True}, "owner_banned": {"$ne": True}}


def is_hidden(doc: dict) -> bool:
    return bool(doc.get("hidden") or doc.get("owner_banned"))


async def is_admin_id(user_id: str | None) -> bool:
    if not user_id:
        return False
    user = await db.users.find_one({"_id": ObjectId(user_id)})
    return bool(user) and is_admin_user(user)


async def ensure_item_visible(item: dict, viewer_id: str | None) -> None:
    if not is_hidden(item):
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
    if not is_hidden(listing):
        return

    if viewer_id == listing["seller_id"] or await is_admin_id(viewer_id):
        return

    # A loan that's under way continues, and it's managed on this page
    if viewer_id and await db.loans.find_one(
        {"listing_id": str(listing["_id"]), "borrower_id": viewer_id, "open": True}
    ):
        return

    raise NotFoundError("Listing not found")


async def is_banned(user_id: str) -> bool:
    return bool(
        await db.users.find_one({"_id": ObjectId(user_id), "banned": True}, {"_id": 1})
    )


async def is_unavailable(user_id: str) -> bool:
    """Banned or deleted: nobody can send them anything."""
    user = await db.users.find_one({"_id": ObjectId(user_id)}, {"banned": 1})
    return not user or bool(user.get("banned"))