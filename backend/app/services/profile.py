from app.db.database import db
from app.exceptions import NotFoundError
from app.schemas.user import ProfileUpdate
from app.utils.object_id import parse_object_id
from app.utils.admin import is_admin_user


def _to_profile(user: dict) -> dict:
    return {
        "id": str(user["_id"]),
        "name": user["name"],
        "email": user["email"],
        "phone": user.get("phone"),
        "email_notifications": user.get("email_notifications", True),
        "read_receipts": user.get("read_receipts", True),
        "is_admin": is_admin_user(user),
    }


async def get_user_or_404(user_id: str) -> dict:
    user = await db.users.find_one({"_id": parse_object_id(user_id, "User")})
    if not user:
        raise NotFoundError("User not found")
    return user


async def get_profile(user_id: str) -> dict:
    return _to_profile(await get_user_or_404(user_id))


async def update_profile(user_id: str, data: ProfileUpdate) -> dict:
    user = await get_user_or_404(user_id)

    changes = {"name": data.name, "phone": data.phone}
    # Only change the preference when the client actually sent it
    if data.email_notifications is not None:
        changes["email_notifications"] = data.email_notifications

    if data.read_receipts is not None:
        changes["read_receipts"] = data.read_receipts
        if not data.read_receipts:
            # Don't keep what they've asked us not to share
            await db.read_receipts.delete_many({"user_id": user_id})

    await db.users.update_one({"_id": user["_id"]}, {"$set": changes})

    return _to_profile({**user, **changes})