import asyncio
from collections.abc import Awaitable, Callable

from fastapi import WebSocket, WebSocketDisconnect

from app.config import CORS_ORIGINS
from app.exceptions import AppError
from app.utils.auth import authenticate
from app.utils.chat_manager import chat_manager

AUTH_TIMEOUT_SECONDS = 5
CLOSE_NOT_ALLOWED = 4401


async def _authenticate(
    websocket: WebSocket, check: Callable[[str], Awaitable[object]]
) -> str | None:
    """Returns the user id if this socket may join, otherwise None."""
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

    user_id = await authenticate(str(first.get("token", "")))
    if not user_id:
        return None

    try:
        await check(user_id)
    except AppError:
        return None

    return user_id


async def serve_chat_socket(
    websocket: WebSocket,
    room: str,
    check: Callable[[str], Awaitable[object]],
) -> None:
    """Run one chat connection. `check(user_id)` raises if that user may not join."""
    await websocket.accept()

    user_id = await _authenticate(websocket, check)
    if user_id is None:
        try:
            await websocket.close(code=CLOSE_NOT_ALLOWED)
        except Exception:
            pass
        return

    await chat_manager.join(room, websocket, user_id)
    try:
        await websocket.send_json({"type": "ready"})
        while True:
            # The only thing clients send is a periodic "ping" that keeps
            # the connection from being dropped as idle
            if await websocket.receive_text() == "ping":
                await chat_manager.touch(room)
                await websocket.send_text("pong")
    except (WebSocketDisconnect, RuntimeError):
        pass
    finally:
        await chat_manager.leave(room, websocket)