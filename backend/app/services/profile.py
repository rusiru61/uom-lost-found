from app.db.database import db
from app.exceptions import NotFoundError
from app.schemas.user import ProfileUpdate
from app.utils.object_id import parse_object_id


def _to_profile(user: dict) -> dict:
    return {
        "id": str(user["_id"]),
        "name": user["name"],
        "email": user["email"],
        "phone": user.get("phone"),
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

    await db.users.update_one(
        {"_id": user["_id"]},
        {"$set": {"name": data.name, "phone": data.phone}},
    )

    return _to_profile({**user, "name": data.name, "phone": data.phone})