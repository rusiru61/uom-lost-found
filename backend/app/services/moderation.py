from datetime import UTC, datetime

from app.db.database import db
from app.exceptions import BadRequestError, ForbiddenError, NotFoundError
from app.services import sessions
from app.utils.admin import is_admin_user
from app.utils.object_id import parse_object_id


async def _get_user_or_404(user_id: str) -> dict:
    user = await db.users.find_one({"_id": parse_object_id(user_id, "User")})
    if not user:
        raise NotFoundError("User not found")
    return user


async def _log(admin_id: str, action: str, user_id: str, reason: str | None = None):
    await db.admin_actions.insert_one(
        {
            "admin_id": admin_id,
            "action": action,
            "target_type": "user",
            "target_id": user_id,
            "reason": reason,
            "created_at": datetime.now(UTC),
        }
    )


async def ban_user(user_id: str, admin_id: str, reason: str) -> dict:
    user = await _get_user_or_404(user_id)

    if user_id == admin_id or is_admin_user(user):
        raise ForbiddenError("Admins can't be banned.")

    # The condition makes two admins pressing "ban" at once record one ban
    result = await db.users.update_one(
        {"_id": user["_id"], "banned": {"$ne": True}},
        {"$set": {"banned": True, "ban_reason": reason, "banned_at": datetime.now(UTC)}},
    )
    if not result.modified_count:
        raise BadRequestError("This user is already banned.")

    # Ends every login and removes their push devices
    await sessions.revoke_all(user_id)
    await _log(admin_id, "ban_user", user_id, reason)

    return {"message": "User banned"}


async def unban_user(user_id: str, admin_id: str) -> dict:
    user = await _get_user_or_404(user_id)

    result = await db.users.update_one(
        {"_id": user["_id"], "banned": True},
        {"$unset": {"banned": "", "ban_reason": "", "banned_at": ""}},
    )
    if not result.modified_count:
        raise BadRequestError("This user isn't banned.")

    # A login that raced the ban must not come back to life
    await db.sessions.delete_many({"user_id": user_id})
    await _log(admin_id, "unban_user", user_id)

    return {"message": "User unbanned"}