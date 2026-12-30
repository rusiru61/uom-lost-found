from bson import ObjectId
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt

from app.config import ALGORITHM, SECRET_KEY
from app.db.database import db

security = HTTPBearer()
optional_security = HTTPBearer(auto_error=False)


async def authenticate(token: str) -> str | None:
    """The user id behind a valid access token, or None.

    Beyond the signature and expiry, this checks that the account still exists and
    that the token wasn't revoked: a password reset or "log out everywhere" bumps the
    account's token_version, which ends every older token at once.
    """
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    except JWTError:
        return None

    user_id = payload.get("sub")
    if not isinstance(user_id, str) or not ObjectId.is_valid(user_id):
        return None

    user = await db.users.find_one(
        {"_id": ObjectId(user_id)}, projection={"token_version": 1, "banned": 1}
    )
    if not user or user.get("banned"):
        return None

    # Tokens issued before versions existed carry no "tv" and count as version 0
    if payload.get("tv", 0) != user.get("token_version", 0):
        return None

    return user_id


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
):
    user_id = await authenticate(credentials.credentials)

    if user_id is None:
        raise HTTPException(status_code=401, detail="Invalid token")

    return user_id


async def get_optional_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(optional_security),
) -> str | None:
    """For public pages: nobody is fine, but a bad token is still a 401.

    The 401 is what makes the frontend renew an expired token and try again.
    """
    if credentials is None:
        return None
    return await get_current_user(credentials)