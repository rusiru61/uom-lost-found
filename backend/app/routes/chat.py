from fastapi import APIRouter, BackgroundTasks, Depends, Query, Request, WebSocket

from app.schemas.chat import MessageCreate, MessagePage, MessageResponse
from app.services import chat as chat_service
from app.services.handover import get_participants
from app.utils.auth import get_current_user
from app.utils.chat_socket import serve_chat_socket
from app.utils.rate_limit import limiter, user_or_ip

router = APIRouter(prefix="/items", tags=["Chat"])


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


@router.websocket("/{item_id}/chat/ws")
async def chat_socket(websocket: WebSocket, item_id: str):
    async def check(user_id: str):
        return await get_participants(item_id, user_id)

    await serve_chat_socket(websocket, item_id, check)