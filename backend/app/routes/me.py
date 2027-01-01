from fastapi import APIRouter, Depends, Query, Request

from app.services import data_export as export_service
from app.utils.rate_limit import limiter, user_or_ip

from app.schemas.activity import ActivitySummary, MyClaimResponse, MyItemResponse
from app.schemas.item import ItemStatus
from app.schemas.pagination import PaginatedResponse
from app.services import activity as activity_service
from app.utils.auth import get_current_user
from app.schemas.user import ProfileResponse, ProfileUpdate
from app.services import profile as profile_service
from app.schemas.listing import ListingResponse, ListingSort, ListingStatus
from app.services import listings as listing_service
from app.schemas.user import AccountDelete
from app.services import account as account_service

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


@router.get("/listings", response_model=PaginatedResponse[ListingResponse])
async def my_listings(
    status: ListingStatus | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    user_id: str = Depends(get_current_user),
):
    return await listing_service.list_listings(
        category=None,
        location=None,
        status=status,
        max_price=None,
        sort=ListingSort.NEWEST,
        search=None,
        seller_id=user_id,
        page=page,
        page_size=page_size,
    )


@router.get("/export")
@limiter.limit("5/hour", key_func=user_or_ip)
async def export_my_data(request: Request, user_id: str = Depends(get_current_user)):
    return await export_service.export_data(user_id)


@router.post("/delete")
@limiter.limit("5/hour", key_func=user_or_ip)
async def delete_my_account(
    request: Request,
    data: AccountDelete,
    user_id: str = Depends(get_current_user),
):
    return await account_service.delete_own_account(user_id, data.password)