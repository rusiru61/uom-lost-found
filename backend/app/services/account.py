"""Deleting an account. Safe to run again if it stops halfway."""

from bson import ObjectId

from app.db.database import db
from app.exceptions import BadRequestError, ForbiddenError, NotFoundError
from app.services import admin_log, sessions
from app.services.items import _purge_item
from app.services.listings import _purge_listing
from app.utils import email_block
from app.utils.admin import is_admin_user
from app.utils.messages import REMOVED_TEXT
from app.utils.object_id import parse_object_id
from app.utils.security import verify_password


async def purge_handled_snapshots() -> None:
    """Erase a deleted person's reported words once an admin has dealt with them."""
    await db.reports.update_many(
        {"sender_deleted": True, "status": {"$ne": "open"}},
        {"$unset": {"snapshot": ""}},
    )


async def _erase_messages(user_id: str) -> None:
    await db.conversations.update_many(
        {"last_message_sender": user_id},
        {"$set": {"last_message_text": REMOVED_TEXT}},
    )
    await db.messages.update_many(
        {"sender_id": user_id}, {"$set": {"text": "", "removed": True}}
    )
    await db.reports.update_many(
        {"sender_id": user_id}, {"$set": {"sender_deleted": True}}
    )
    await purge_handled_snapshots()


async def _erase_loans(user_id: str) -> None:
    held = await db.loans.find(
        {"borrower_id": user_id, "active": True}, {"listing_id": 1}
    ).to_list(length=None)
    await db.loans.delete_many(
        {"$or": [{"borrower_id": user_id}, {"owner_id": user_id}]}
    )
    for loan in held:
        await db.listings.update_one(
            {"_id": ObjectId(loan["listing_id"])}, {"$set": {"lent_out": False}}
        )


async def _erase(user: dict) -> None:
    user_id = str(user["_id"])
    # Logged out first, and the user record goes last
    await sessions.revoke_all(user_id)

    async for item in db.items.find({"created_by": user_id}):
        await _purge_item(item)
    async for listing in db.listings.find({"seller_id": user_id}):
        await _purge_listing(listing)
    await _erase_loans(user_id)

    async for comment in db.comments.find({"user_id": user_id}, {"_id": 1}):
        await db.reports.update_many(
            {"target_id": str(comment["_id"]), "status": "open"},
            {"$set": {"status": "actioned"}},
        )
    await db.comments.delete_many({"user_id": user_id})

    # An approved claim is what lets the other person keep their handover chat,
    # so it stays, emptied
    await db.claims.delete_many({"user_id": user_id, "status": {"$ne": "approved"}})
    await db.claims.update_many(
        {"user_id": user_id}, {"$set": {"proof": "", "answer": None}}
    )

    await _erase_messages(user_id)
    for collection in (
        db.alerts,
        db.saved_searches,
        db.read_receipts,
        db.email_tokens,
    ):
        await collection.delete_many({"user_id": user_id})

    await db.users.delete_one({"_id": user["_id"]})


async def delete_own_account(user_id: str, password: str) -> dict:
    user = await db.users.find_one({"_id": ObjectId(user_id)})
    if not user:
        raise NotFoundError("User not found")

    # 403, because a 401 would make the frontend try to renew the login
    if not verify_password(password, user["password"]):
        raise ForbiddenError("That password isn't right.")
    if user.get("demo"):
        raise ForbiddenError("Demo accounts can't be deleted.")
    if is_admin_user(user):
        raise ForbiddenError("Admin accounts can't be deleted.")
    if await db.loans.find_one(
        {
            "status": "handed_over",
            "$or": [{"borrower_id": user_id}, {"owner_id": user_id}],
        }
    ):
        raise BadRequestError("Something is out on loan. Confirm the return first.")

    await _erase(user)
    return {"message": "Account deleted"}


async def admin_delete_banned(user_id: str, admin_id: str) -> dict:
    """For a banned person who asks, since they can't log in to do it themselves."""
    user = await db.users.find_one({"_id": parse_object_id(user_id, "User")})
    if not user:
        raise NotFoundError("User not found")
    if not user.get("banned"):
        raise BadRequestError("Only a banned account can be deleted this way.")

    await email_block.block(user["email"])
    await _erase(user)
    await admin_log.record(admin_id, "delete_user", "user", user_id)
    return {"message": "Account deleted"}