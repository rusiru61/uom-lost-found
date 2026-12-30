import re
from datetime import UTC, datetime

from bson import ObjectId

from app.db.database import db
from app.exceptions import BadRequestError, ForbiddenError, NotFoundError
from app.services import admin_log, sessions
from app.utils.admin import is_admin_user
from app.utils.object_id import parse_object_id
from app.utils.pagination import build_page
from app.utils.time import to_iso


async def _get_user_or_404(user_id: str) -> dict:
    user = await db.users.find_one({"_id": parse_object_id(user_id, "User")})
    if not user:
        raise NotFoundError("User not found")
    return user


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
    await admin_log.record(admin_id, "ban_user", "user", user_id, reason=reason)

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
    await admin_log.record(admin_id, "unban_user", "user", user_id)

    return {"message": "User unbanned"}


async def list_users(q: str | None, banned: bool | None, *, page: int, page_size: int):
    query: dict = {}
    if q:
        # Escaped, so what the admin types is matched as plain text
        pattern = {"$regex": re.escape(q), "$options": "i"}
        query["$or"] = [{"name": pattern}, {"email": pattern}]
    if banned is not None:
        query["banned"] = True if banned else {"$ne": True}

    total = await db.users.count_documents(query)
    docs = (
        await db.users.find(query, projection={"password": 0})
        .sort("_id", -1)
        .skip((page - 1) * page_size)
        .limit(page_size)
        .to_list(length=page_size)
    )

    rows = [
        {
            "id": str(user["_id"]),
            "name": user["name"],
            "email": user["email"],
            "banned": user.get("banned", False),
            "ban_reason": user.get("ban_reason"),
            "is_admin": is_admin_user(user),
            "created_at": to_iso(user["created_at"]) if user.get("created_at") else None,
        }
        for user in docs
    ]
    return build_page(rows, page=page, page_size=page_size, total=total)


async def list_actions(*, page: int, page_size: int):
    total = await db.admin_actions.count_documents({})
    docs = (
        await db.admin_actions.find()
        .sort([("created_at", -1), ("_id", -1)])
        .skip((page - 1) * page_size)
        .limit(page_size)
        .to_list(length=page_size)
    )

    ids = {d["admin_id"] for d in docs}
    ids |= {d["target_id"] for d in docs if d["target_type"] == "user"}
    names = {
        str(u["_id"]): u["name"]
        async for u in db.users.find(
            {"_id": {"$in": [ObjectId(i) for i in ids]}}, projection={"name": 1}
        )
    }

    rows = [
        {
            "id": str(doc["_id"]),
            "action": doc["action"],
            "target_type": doc["target_type"],
            "target_id": doc["target_id"],
            "label": names.get(doc["target_id"]) or doc.get("label"),
            "reason": doc.get("reason"),
            "admin_name": names.get(doc["admin_id"]),
            "created_at": to_iso(doc["created_at"]),
        }
        for doc in docs
    ]
    return build_page(rows, page=page, page_size=page_size, total=total)