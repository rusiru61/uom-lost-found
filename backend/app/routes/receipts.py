from fastapi import APIRouter, Depends, Request, Response

from app.schemas.chat import ReadMark
from app.services import receipts as receipt_service
from app.utils.auth import get_current_user
from app.utils.rate_limit import limiter, user_or_ip

router = APIRouter(prefix="/receipts", tags=["Read receipts"])


@router.post("/items/{item_id}", status_code=204)
@limiter.limit("120/minute", key_func=user_or_ip)
async def read_item_chat(
    request: Request,
    item_id: str,
    data: ReadMark,
    user_id: str = Depends(get_current_user),
):
    await receipt_service.mark_item_read(item_id, data.message_id, user_id)
    return Response(status_code=204)


@router.post("/conversations/{conversation_id}", status_code=204)
@limiter.limit("120/minute", key_func=user_or_ip)
async def read_conversation(
    request: Request,
    conversation_id: str,
    data: ReadMark,
    user_id: str = Depends(get_current_user),
):
    await receipt_service.mark_conversation_read(
        conversation_id, data.message_id, user_id
    )
    return Response(status_code=204)