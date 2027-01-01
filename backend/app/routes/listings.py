from fastapi import APIRouter, Depends, File, Query, Request, UploadFile, BackgroundTasks

from app.schemas.item import Location
from app.schemas.listing import (
    ListingCategory,
    ListingCreate,
    ListingResponse,
    ListingSort,
    ListingStatus,
    ListingStatusUpdate,
    ListingUpdate,
    ListingKind,
)
from app.schemas.pagination import PaginatedResponse
from app.schemas.report import ReportCreate
from app.services import listings as listing_service
from app.services import reports as report_service
from app.utils.auth import get_current_user, get_optional_user
from app.utils.rate_limit import limiter, user_or_ip

router = APIRouter(prefix="/listings", tags=["Marketplace"])


@router.post("")
@limiter.limit("20/hour", key_func=user_or_ip)
async def create_listing(
    request: Request,
    listing: ListingCreate,
    user_id: str = Depends(get_current_user),
):
    return await listing_service.create_listing(listing, user_id)


@router.get("", response_model=PaginatedResponse[ListingResponse])
async def get_listings(
    category: ListingCategory | None = None,
    location: Location | None = None,
    status: ListingStatus | None = ListingStatus.ACTIVE,
    max_price: int | None = Query(default=None, ge=0),
    sort: ListingSort = ListingSort.NEWEST,
    search: str | None = Query(default=None, min_length=1),
    kind: ListingKind | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
):
    return await listing_service.list_listings(
        category=category,
        location=location,
        status=status,
        max_price=max_price,
        sort=sort,
        search=search,
        seller_id=None,
        kind=kind,
        page=page,
        page_size=page_size,
    )


@router.get("/{listing_id}", response_model=ListingResponse)
async def get_listing(
    listing_id: str, viewer_id: str | None = Depends(get_optional_user)
):
    return await listing_service.get_listing(listing_id, viewer_id)


@router.put("/{listing_id}")
async def update_listing(
    listing_id: str,
    listing: ListingUpdate,
    user_id: str = Depends(get_current_user),
):
    return await listing_service.update_listing(listing_id, listing, user_id)


@router.delete("/{listing_id}")
async def delete_listing(listing_id: str, user_id: str = Depends(get_current_user)):
    return await listing_service.delete_listing(listing_id, user_id)


@router.patch("/{listing_id}/status")
async def set_listing_status(
    listing_id: str,
    data: ListingStatusUpdate,
    user_id: str = Depends(get_current_user),
):
    return await listing_service.set_status(listing_id, data.status, user_id)


@router.patch("/{listing_id}/image")
@limiter.limit("30/hour", key_func=user_or_ip)
async def upload_listing_image(
    request: Request,
    listing_id: str,
    file: UploadFile = File(...),
    user_id: str = Depends(get_current_user),
):
    return await listing_service.set_listing_image(listing_id, file, user_id)


@router.post("/{listing_id}/report")
@limiter.limit("20/hour", key_func=user_or_ip)
async def report_listing(
    request: Request,
    background_tasks: BackgroundTasks,
    listing_id: str,
    data: ReportCreate,
    user_id: str = Depends(get_current_user),
):
    return await report_service.report_listing(
        listing_id, user_id, data, background_tasks
    )