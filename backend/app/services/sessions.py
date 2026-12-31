import hashlib
import secrets
from datetime import UTC, datetime, timedelta

from app.config import (
    ACCESS_TOKEN_EXPIRE_MINUTES,
    REFRESH_TOKEN_EXPIRE_DAYS,
    refresh_reuse_grace_seconds,
)
from app.db.database import db
from app.exceptions import UnauthorizedError
from app.utils.chat_manager import chat_manager
from app.utils.object_id import parse_object_id
from app.utils.security import create_access_token
from app.utils.time import as_utc

EXPIRED = "Session expired. Log in again."


def _hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


async def _issue(user_id: str, family_id: str) -> str:
    """Create a refresh token. Only its hash is stored."""
    token = secrets.token_urlsafe(48)
    now = datetime.now(UTC)

    await db.sessions.insert_one(
        {
            "user_id": user_id,
            "family_id": family_id,
            "token_hash": _hash(token),
            "created_at": now,
            "expires_at": now + timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS),
            "used_at": None,
        }
    )
    return token


def _tokens(user_id: str, token_version: int, refresh_token: str) -> dict:
    return {
        "access_token": create_access_token({"sub": user_id, "tv": token_version}),
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "expires_in": ACCESS_TOKEN_EXPIRE_MINUTES * 60,
    }


async def start_session(user: dict) -> dict:
    """A new login: its own family of refresh tokens."""
    user_id = str(user["_id"])
    refresh_token = await _issue(user_id, secrets.token_urlsafe(16))

    return _tokens(user_id, user.get("token_version", 0), refresh_token)


async def refresh_session(refresh_token: str) -> dict:
    """Trade a refresh token for a new pair. Each refresh token works once."""
    now = datetime.now(UTC)
    token_hash = _hash(refresh_token)

    # Claim the token in one atomic step, so two requests can't both spend it
    session = await db.sessions.find_one_and_update(
        {"token_hash": token_hash, "used_at": None, "expires_at": {"$gt": now}},
        {"$set": {"used_at": now}},
    )

    if session is None:
        old = await db.sessions.find_one(
            {"token_hash": token_hash, "expires_at": {"$gt": now}}
        )
        if old is None:
            raise UnauthorizedError(EXPIRED)

        # A spent token turning up again. Right after a real refresh it's most likely
        # a retry after a lost response. Later than that it was copied, so the whole
        # login family is closed for the owner and the thief alike.
        used_at = old.get("used_at") or now
        if (now - as_utc(used_at)).total_seconds() >= refresh_reuse_grace_seconds():
            await db.sessions.delete_many({"family_id": old["family_id"]})
            raise UnauthorizedError(EXPIRED)

        session = old

    user = await db.users.find_one(
        {"_id": parse_object_id(session["user_id"], "User")},
        projection={"token_version": 1, "banned": 1},
    )
    if not user or user.get("banned"):
        await db.sessions.delete_many({"family_id": session["family_id"]})
        raise UnauthorizedError(EXPIRED)

    new_refresh = await _issue(session["user_id"], session["family_id"])
    return _tokens(session["user_id"], user.get("token_version", 0), new_refresh)


async def end_session(refresh_token: str) -> dict:
    """Log out one device. Harmless if the token is unknown or already gone."""
    session = await db.sessions.find_one({"token_hash": _hash(refresh_token)})

    if session:
        await db.sessions.delete_many({"family_id": session["family_id"]})

    return {"message": "Logged out"}


async def revoke_all(user_id: str) -> None:
    """End every login of this account: old access tokens stop working at once."""
    await db.users.update_one(
        {"_id": parse_object_id(user_id, "User")},
        {"$inc": {"token_version": 1}},
    )
    await db.sessions.delete_many({"user_id": user_id})
    await db.push_subscriptions.delete_many({"user_id": user_id})
    # Open chats only checked the token when they connected
    await chat_manager.disconnect_user(user_id)