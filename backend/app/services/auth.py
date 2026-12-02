from pymongo.errors import DuplicateKeyError

from app.db.database import db
from app.exceptions import BadRequestError, UnauthorizedError
from app.schemas.user import UserLogin, UserRegister
from app.utils.security import create_access_token, hash_password, verify_password


def _normalize_email(email: str) -> str:
    return email.strip().lower()


async def register_user(data: UserRegister) -> dict:
    email = _normalize_email(data.email)

    if await db.users.find_one({"email": email}):
        raise BadRequestError("Email already registered")

    try:
        await db.users.insert_one(
            {
                "name": data.name,
                "email": email,
                "password": hash_password(data.password),
            }
        )
    except DuplicateKeyError:
        raise BadRequestError("Email already registered")

    return {"message": "User registered successfully"}


async def login_user(data: UserLogin) -> dict:
    user = await db.users.find_one({"email": _normalize_email(data.email)})

    if not user or not verify_password(data.password, user["password"]):
        raise UnauthorizedError("Invalid credentials")

    token = create_access_token({"sub": str(user["_id"])})

    return {"access_token": token, "token_type": "bearer"}