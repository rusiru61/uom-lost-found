from fastapi import APIRouter, Depends, Query, Request

from app.schemas.alerts import AlertResponse, SavedSearchCreate, SavedSearchResponse
from app.schemas.conversation import UnreadCount
from app.schemas.pagination import PaginatedResponse
from app.services import alerts as alert_service
from app.utils.auth import get_current_user
from app.utils.rate_limit import limiter, user_or_ip

router = APIRouter(prefix="/me", tags=["Alerts"])


@router.post("/saved-searches", response_model=SavedSearchResponse)
@limiter.limit("20/hour", key_func=user_or_ip)
async def save_search(
    request: Request,
    data: SavedSearchCreate,
    user_id: str = Depends(get_current_user),
):
    return await alert_service.create_saved_search(user_id, data)


@router.get("/saved-searches", response_model=list[SavedSearchResponse])
async def my_saved_searches(user_id: str = Depends(get_current_user)):
    return await alert_service.list_saved_searches(user_id)


@router.delete("/saved-searches/{search_id}")
async def delete_saved_search(search_id: str, user_id: str = Depends(get_current_user)):
    return await alert_service.delete_saved_search(user_id, search_id)


@router.get("/alerts", response_model=PaginatedResponse[AlertResponse])
async def my_alerts(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    user_id: str = Depends(get_current_user),
):
    return await alert_service.list_alerts(user_id, page=page, page_size=page_size)


@router.get("/alerts/unread-count", response_model=UnreadCount)
async def unread_alert_count(user_id: str = Depends(get_current_user)):
    return await alert_service.unread_count(user_id)


@router.post("/alerts/read")
async def mark_alerts_read(user_id: str = Depends(get_current_user)):
    return await alert_service.mark_all_read(user_id)