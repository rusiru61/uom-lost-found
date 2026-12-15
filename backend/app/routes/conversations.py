from fastapi import APIRouter, BackgroundTasks, Depends, Query, Request, WebSocket

from app.schemas.chat import MessageCreate
from app.schemas.conversation import (
    ConversationMessage,
    ConversationMessagePage,
    ConversationRef,
    ConversationResponse,
    StartedConversation,
    UnreadCount,
)
from app.schemas.pagination import PaginatedResponse
from app.services import conversations as conversation_service
from app.utils.auth import get_current_user
from app.utils.chat_socket import serve_chat_socket
from app.utils.rate_limit import limiter, user_or_ip

router = APIRouter(tags=["Messages"])


@router.get("/listings/{listing_id}/conversation", response_model=ConversationRef)
async def conversation_for_listing(
    listing_id: str, user_id: str = Depends(get_current_user)
):
    return await conversation_service.conversation_for_listing(listing_id, user_id)


@router.post(
    "/listings/{listing_id}/conversations", response_model=StartedConversation
)
@limiter.limit("20/hour", key_func=user_or_ip)
async def start_conversation(
    request: Request,
    background_tasks: BackgroundTasks,
    listing_id: str,
    message: MessageCreate,
    user_id: str = Depends(get_current_user),
):
    return await conversation_service.start_conversation(
        listing_id, message, user_id, background_tasks
    )


@router.get("/conversations", response_model=PaginatedResponse[ConversationResponse])
async def inbox(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    user_id: str = Depends(get_current_user),
):
    return await conversation_service.list_conversations(
        user_id, page=page, page_size=page_size
    )


# Must stay above the {conversation_id} routes
@router.get("/conversations/unread-count", response_model=UnreadCount)
async def unread_count(user_id: str = Depends(get_current_user)):
    return await conversation_service.unread_count(user_id)


@router.get("/conversations/{conversation_id}", response_model=ConversationResponse)
async def get_conversation(
    conversation_id: str, user_id: str = Depends(get_current_user)
):
    return await conversation_service.get_conversation(conversation_id, user_id)


@router.get(
    "/conversations/{conversation_id}/messages",
    response_model=ConversationMessagePage,
)
async def get_messages(
    conversation_id: str,
    before: str | None = None,
    limit: int = Query(default=30, ge=1, le=100),
    user_id: str = Depends(get_current_user),
):
    return await conversation_service.list_messages(
        conversation_id, user_id, before=before, limit=limit
    )


@router.post(
    "/conversations/{conversation_id}/messages", response_model=ConversationMessage
)
@limiter.limit("60/minute", key_func=user_or_ip)
async def send_message(
    request: Request,
    background_tasks: BackgroundTasks,
    conversation_id: str,
    message: MessageCreate,
    user_id: str = Depends(get_current_user),
):
    return await conversation_service.send_message(
        conversation_id, message, user_id, background_tasks
    )


@router.websocket("/conversations/{conversation_id}/ws")
async def conversation_socket(websocket: WebSocket, conversation_id: str):
    async def check(user_id: str):
        return await conversation_service.get_conversation_for_user(
            conversation_id, user_id
        )

    await serve_chat_socket(
        websocket, conversation_service.room_key(conversation_id), check
    )