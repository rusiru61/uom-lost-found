import hashlib
import secrets
from datetime import UTC, datetime, timedelta

from app.db.database import db
from app.exceptions import BadRequestError

VERIFY = "verify"
RESET = "reset"

LIFETIMES = {VERIFY: timedelta(hours=24), RESET: timedelta(hours=1)}


def _hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


async def create_token(user_id: str, purpose: str) -> str:
    """Make a fresh link token. Only its hash is stored, and older ones are dropped."""
    token = secrets.token_urlsafe(32)
    now = datetime.now(UTC)

    await db.email_tokens.delete_many({"user_id": user_id, "purpose": purpose})
    await db.email_tokens.insert_one(
        {
            "user_id": user_id,
            "purpose": purpose,
            "token_hash": _hash(token),
            "created_at": now,
            "expires_at": now + LIFETIMES[purpose],
        }
    )
    return token


async def consume_token(token: str, purpose: str) -> str:
    """Use up a token once and return its user id, or raise if it's bad."""
    doc = await db.email_tokens.find_one_and_delete(
        {
            "token_hash": _hash(token),
            "purpose": purpose,
            "expires_at": {"$gt": datetime.now(UTC)},
        }
    )

    if not doc:
        raise BadRequestError("This link is invalid or has expired.")

    return doc["user_id"]


async def peek_token(token: str, purpose: str) -> None:
    """Check that a token is still usable, without using it up."""
    doc = await db.email_tokens.find_one(
        {
            "token_hash": _hash(token),
            "purpose": purpose,
            "expires_at": {"$gt": datetime.now(UTC)},
        }
    )

    if not doc:
        raise BadRequestError("This link is invalid or has expired.")