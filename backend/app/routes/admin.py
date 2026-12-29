from fastapi import APIRouter, Depends, Query

from app.schemas.moderation import BanRequest
from app.schemas.pagination import PaginatedResponse
from app.schemas.report import AdminReport, ReportStatus
from app.services import items as item_service
from app.services import moderation as moderation_service
from app.services import reports as report_service
from app.utils.admin import require_admin
from app.services import listings as listing_service

router = APIRouter(
    prefix="/admin",
    tags=["Admin"],
    dependencies=[Depends(require_admin)],
)


@router.get("/reports", response_model=PaginatedResponse[AdminReport])
async def list_reports(
    status: ReportStatus = ReportStatus.OPEN,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
):
    return await report_service.list_reports(status, page=page, page_size=page_size)


@router.patch("/reports/{report_id}/dismiss")
async def dismiss_report(report_id: str):
    return await report_service.dismiss_report(report_id)


@router.delete("/items/{item_id}")
async def remove_item(item_id: str):
    return await item_service.admin_delete_item(item_id)


@router.delete("/comments/{comment_id}")
async def remove_comment(comment_id: str):
    return await report_service.remove_comment(comment_id)


@router.delete("/listings/{listing_id}")
async def remove_listing(listing_id: str):
    return await listing_service.admin_delete_listing(listing_id)


@router.post("/users/{user_id}/ban")
async def ban_user(
    user_id: str, data: BanRequest, admin_id: str = Depends(require_admin)
):
    return await moderation_service.ban_user(user_id, admin_id, data.reason)


@router.delete("/users/{user_id}/ban")
async def unban_user(user_id: str, admin_id: str = Depends(require_admin)):
    return await moderation_service.unban_user(user_id, admin_id)