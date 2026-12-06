from fastapi import APIRouter, Depends, Query

from app.schemas.activity import ActivitySummary, MyClaimResponse, MyItemResponse
from app.schemas.item import ItemStatus
from app.schemas.pagination import PaginatedResponse
from app.services import activity as activity_service
from app.utils.auth import get_current_user
from app.schemas.user import ProfileResponse, ProfileUpdate
from app.services import profile as profile_service

router = APIRouter(prefix="/me", tags=["My activity"])


@router.get("/summary", response_model=ActivitySummary)
async def my_summary(user_id: str = Depends(get_current_user)):
    return await activity_service.get_summary(user_id)


@router.get("/items", response_model=PaginatedResponse[MyItemResponse])
async def my_items(
    status: ItemStatus | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    user_id: str = Depends(get_current_user),
):
    return await activity_service.list_my_items(
        user_id, status=status, page=page, page_size=page_size
    )


@router.get("/claims", response_model=PaginatedResponse[MyClaimResponse])
async def my_claims(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    user_id: str = Depends(get_current_user),
):
    return await activity_service.list_my_claims(
        user_id, page=page, page_size=page_size
    )


@router.get("/profile", response_model=ProfileResponse)
async def my_profile(user_id: str = Depends(get_current_user)):
    return await profile_service.get_profile(user_id)


@router.put("/profile", response_model=ProfileResponse)
async def update_my_profile(
    data: ProfileUpdate,
    user_id: str = Depends(get_current_user),
):
    return await profile_service.update_profile(user_id, data)