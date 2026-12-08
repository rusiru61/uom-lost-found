import asyncio

from fastapi import (
    APIRouter,
    BackgroundTasks,
    Depends,
    Query,
    Request,
    WebSocket,
    WebSocketDisconnect,
)

from app.config import CORS_ORIGINS
from app.exceptions import AppError
from app.schemas.chat import MessageCreate, MessagePage, MessageResponse
from app.services import chat as chat_service
from app.services.handover import get_participants
from app.utils.auth import get_current_user, user_id_from_token
from app.utils.chat_manager import chat_manager
from app.utils.rate_limit import limiter, user_or_ip

router = APIRouter(prefix="/items", tags=["Chat"])

AUTH_TIMEOUT_SECONDS = 5
CLOSE_NOT_ALLOWED = 4401


@router.get("/{item_id}/chat", response_model=MessagePage)
async def get_chat_history(
    item_id: str,
    before: str | None = None,
    limit: int = Query(default=30, ge=1, le=100),
    user_id: str = Depends(get_current_user),
):
    return await chat_service.list_messages(
        item_id, user_id, before=before, limit=limit
    )


@router.post("/{item_id}/chat", response_model=MessageResponse)
@limiter.limit("60/minute", key_func=user_or_ip)
async def send_chat_message(
    request: Request,
    background_tasks: BackgroundTasks,
    item_id: str,
    message: MessageCreate,
    user_id: str = Depends(get_current_user),
):
    return await chat_service.send_message(item_id, message, user_id, background_tasks)


async def _authenticate(websocket: WebSocket, item_id: str) -> str | None:
    """Returns the user id if this socket may join the chat, otherwise None."""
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

    user_id = user_id_from_token(str(first.get("token", "")))
    if not user_id:
        return None

    try:
        await get_participants(item_id, user_id)
    except AppError:
        return None

    return user_id


@router.websocket("/{item_id}/chat/ws")
async def chat_socket(websocket: WebSocket, item_id: str):
    await websocket.accept()

    user_id = await _authenticate(websocket, item_id)
    if user_id is None:
        try:
            await websocket.close(code=CLOSE_NOT_ALLOWED)
        except Exception:
            pass
        return

    chat_manager.join(item_id, websocket, user_id)
    try:
        await websocket.send_json({"type": "ready"})
        while True:
            # The only thing clients send is a periodic "ping" that keeps
            # the connection from being dropped as idle
            if await websocket.receive_text() == "ping":
                await websocket.send_text("pong")
    except (WebSocketDisconnect, RuntimeError):
        pass
    finally:
        chat_manager.leave(item_id, websocket)