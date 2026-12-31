from fastapi import APIRouter, Depends, Query, Request

from app.schemas.comment import CommentCreate, CommentResponse
from app.schemas.pagination import PaginatedResponse
from app.services import comments as comment_service
from app.utils.auth import get_current_user, get_optional_user
from app.utils.rate_limit import limiter, user_or_ip

router = APIRouter(prefix="/items", tags=["Comments"])


@router.post("/{item_id}/comments", response_model=CommentResponse)
@limiter.limit("30/hour", key_func=user_or_ip)
async def create_comment(
    request: Request,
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
    viewer_id: str | None = Depends(get_optional_user),
):
    return await comment_service.list_comments(
        item_id, viewer_id, page=page, page_size=page_size
    )