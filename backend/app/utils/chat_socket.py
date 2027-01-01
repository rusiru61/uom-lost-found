import asyncio
import time
from collections.abc import Awaitable, Callable

from bson import ObjectId
from fastapi import WebSocket, WebSocketDisconnect

from app.config import CORS_ORIGINS
from app.db.database import db
from app.exceptions import AppError
from app.utils.auth import authenticate
from app.utils.chat_manager import CLOSE_NOT_ALLOWED, chat_manager

AUTH_TIMEOUT_SECONDS = 5
# Browsers send at most one "typing" every 2 seconds; this allows a little jitter
TYPING_INTERVAL_SECONDS = 1.5


async def _authenticate(
    websocket: WebSocket, check: Callable[[str], Awaitable[object]]
) -> tuple[str, str] | None:
    """Returns (user id, token) if this socket may join, otherwise None."""
    origin = websocket.headers.get("origin")
    if origin and origin not in CORS_ORIGINS:
        return None

    try:
        first = await asyncio.wait_for(
            websocket.receive_json(), timeout=AUTH_TIMEOUT_SECONDS
        )
    except (asyncio.TimeoutError, WebSocketDisconnect, ValueError, KeyError):
        return None

    if not isinstance(first, dict) or first.get("type") != "auth":
        return None

    token = str(first.get("token", ""))
    user_id = await authenticate(token)
    if not user_id:
        return None

    try:
        await check(user_id)
    except AppError:
        return None

    return user_id, token


async def _first_name(user_id: str) -> str:
    user = await db.users.find_one({"_id": ObjectId(user_id)}, {"name": 1})
    words = (user or {}).get("name", "").split()
    return words[0] if words else "Someone"


async def serve_chat_socket(
    websocket: WebSocket,
    room: str,
    check: Callable[[str], Awaitable[object]],
) -> None:
    """Run one chat connection. `check(user_id)` raises if that user may not join."""
    await websocket.accept()

    identity = await _authenticate(websocket, check)
    if identity is None:
        try:
            await websocket.close(code=CLOSE_NOT_ALLOWED)
        except Exception:
            pass
        return

    user_id, token = identity
    await chat_manager.join(room, websocket, user_id)
    try:
        # A ban or password reset may have landed between the check and the join
        if await authenticate(token) is None:
            await websocket.close(code=CLOSE_NOT_ALLOWED)
            return

        await websocket.send_json({"type": "ready"})
        last_typing = float("-inf")
        name = None
        while True:
            # Clients send only "ping", which stops the connection being dropped
            # as idle, and "typing". Neither carries text, and nothing is stored.
            received = await websocket.receive_text()
            if received == "ping":
                await chat_manager.touch(room)
                await websocket.send_text("pong")
            elif (
                received == "typing"
                and time.monotonic() - last_typing >= TYPING_INTERVAL_SECONDS
            ):
                last_typing = time.monotonic()
                name = name or await _first_name(user_id)
                await chat_manager.broadcast(
                    room, {"type": "typing", "user_id": user_id, "name": name}
                )
    except (WebSocketDisconnect, RuntimeError):
        pass
    finally:
        await chat_manager.leave(room, websocket)