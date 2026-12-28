import os

from fastapi import Request
from jose import JWTError, jwt
from slowapi import Limiter
from slowapi.util import get_remote_address

from app.config import ALGORITHM, REDIS_URL, SECRET_KEY


def storage_uri(redis_url: str | None) -> str:
    """Counters live in Redis when there is one, so every server copy shares them."""
    return redis_url or "memory://"


def user_or_ip(request: Request) -> str:
    """Rate-limit by logged-in user when possible, otherwise by IP address."""
    auth = request.headers.get("authorization", "")

    if auth.lower().startswith("bearer "):
        try:
            payload = jwt.decode(auth[7:], SECRET_KEY, algorithms=[ALGORITHM])
            if payload.get("sub"):
                return f"user:{payload['sub']}"
        except JWTError:
            pass

    return get_remote_address(request)


limiter = Limiter(
    key_func=get_remote_address,
    enabled=os.getenv("TESTING") != "true",
    storage_uri=storage_uri(REDIS_URL),
    # If Redis goes down, keep limiting in memory instead of failing requests
    in_memory_fallback_enabled=bool(REDIS_URL),
)