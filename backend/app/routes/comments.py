from fastapi import APIRouter, Depends, Query

from app.schemas.comment import CommentCreate, CommentResponse
from app.schemas.pagination import PaginatedResponse
from app.services import comments as comment_service
from app.utils.auth import get_current_user

router = APIRouter(prefix="/items", tags=["Comments"])


@router.post("/{item_id}/comments", response_model=CommentResponse)
async def create_comment(
    item_id: str,
    comment: CommentCreate,
    user_id: str = Depends(get_current_user),
):
    return await comment_service.create_comment(item_id, comment, user_id)


@router.get("/{item_id}/comments", response_model=PaginatedResponse[CommentResponse])
async def get_comments(
    item_id: str,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
):
    return await comment_service.list_comments(
        item_id, page=page, page_size=page_size
    )