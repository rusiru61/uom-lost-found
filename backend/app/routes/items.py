from fastapi import APIRouter, Depends, File, Query, UploadFile, Request, BackgroundTasks
from datetime import date

from app.utils.rate_limit import limiter, user_or_ip
from app.schemas.item import (
    ItemCreate,
    ItemResponse,
    ItemSort,
    ItemStatus,
    ItemUpdate,
    Location,
)
from app.schemas.pagination import PaginatedResponse
from app.services import items as item_service
from app.utils.auth import get_current_user, get_optional_user

router = APIRouter(prefix="/items", tags=["Items"])


@router.post("")
@limiter.limit("20/hour", key_func=user_or_ip)
async def create_item(
    request: Request,
    background_tasks: BackgroundTasks,
    item: ItemCreate,
    user_id: str = Depends(get_current_user),
):
    return await item_service.create_item(item, user_id, background_tasks)


@router.get("", response_model=PaginatedResponse[ItemResponse])
async def get_items(
    location: Location | None = None,
    status: ItemStatus | None = None,
    category: str | None = Query(default=None, min_length=1, max_length=50),
    date_from: date | None = None,
    date_to: date | None = None,
    sort: ItemSort = ItemSort.NEWEST,
    search: str | None = Query(default=None, min_length=1),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
):
    return await item_service.list_items(
        location=location,
        status=status,
        category=category,
        date_from=date_from,
        date_to=date_to,
        sort=sort,
        search=search,
        page=page,
        page_size=page_size,
    )


@router.post("/{item_id}/renew")
async def renew_item(item_id: str, user_id: str = Depends(get_current_user)):
    return await item_service.renew_item(item_id, user_id)


@router.get("/{item_id}", response_model=ItemResponse)
async def get_item(
    item_id: str, viewer_id: str | None = Depends(get_optional_user)
):
    return await item_service.get_item(item_id, viewer_id)


@router.put("/{item_id}")
async def update_item(
    item_id: str,
    item_update: ItemUpdate,
    user_id: str = Depends(get_current_user),
):
    return await item_service.update_item(item_id, item_update, user_id)


@router.delete("/{item_id}")
async def delete_item(item_id: str, user_id: str = Depends(get_current_user)):
    return await item_service.delete_item(item_id, user_id)


@router.patch("/{item_id}/resolve")
async def resolve_item(
    item_id: str,
    background_tasks: BackgroundTasks,
    user_id: str = Depends(get_current_user),
):
    return await item_service.resolve_item(item_id, user_id, background_tasks)


@router.patch("/{item_id}/image")
@limiter.limit("30/hour", key_func=user_or_ip)
async def upload_item_image(
    request: Request,
    item_id: str,
    file: UploadFile = File(...),
    user_id: str = Depends(get_current_user),
):
    return await item_service.set_item_image(item_id, file, user_id)