import os

from fastapi import Request
from jose import JWTError, jwt
from slowapi import Limiter
from slowapi.util import get_remote_address

from app.config import ALGORITHM, SECRET_KEY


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
)