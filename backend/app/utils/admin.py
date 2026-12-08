from fastapi import Depends

from app.config import admin_emails
from app.db.database import db
from app.exceptions import ForbiddenError
from app.utils.auth import get_current_user
from app.utils.object_id import parse_object_id


def is_admin_user(user: dict) -> bool:
    return bool(user.get("email_verified", True)) and user["email"] in admin_emails()


async def require_admin(user_id: str = Depends(get_current_user)) -> str:
    user = await db.users.find_one({"_id": parse_object_id(user_id, "User")})

    if not user or not is_admin_user(user):
        raise ForbiddenError("Admins only")

    return user_id