"""Deleted banned accounts: only a keyed hash of the email is kept."""

import hashlib
import hmac

from app.config import SECRET_KEY
from app.db.database import db


def _digest(email: str) -> str:
    message = email.strip().lower().encode()
    return hmac.new(SECRET_KEY.encode(), message, hashlib.sha256).hexdigest()


async def block(email: str) -> None:
    await db.blocked_emails.update_one(
        {"_id": _digest(email)}, {"$setOnInsert": {}}, upsert=True
    )


async def is_blocked(email: str) -> bool:
    return bool(await db.blocked_emails.find_one({"_id": _digest(email)}))