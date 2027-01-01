from fastapi import APIRouter, Depends, Query

from app.schemas.moderation import AdminAction, AdminUser, BanRequest
from app.schemas.pagination import PaginatedResponse
from app.schemas.report import AdminReport, ReportStatus, ReportTarget
from app.services import items as item_service
from app.services import moderation as moderation_service
from app.services import reports as report_service
from app.utils.admin import require_admin
from app.services import listings as listing_service
from app.services import account as account_service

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
async def dismiss_report(report_id: str, admin_id: str = Depends(require_admin)):
    return await report_service.dismiss_report(report_id, admin_id)


@router.delete("/items/{item_id}")
async def remove_item(item_id: str, admin_id: str = Depends(require_admin)):
    return await item_service.admin_delete_item(item_id, admin_id)


@router.delete("/comments/{comment_id}")
async def remove_comment(comment_id: str, admin_id: str = Depends(require_admin)):
    return await report_service.remove_comment(comment_id, admin_id)


@router.delete("/listings/{listing_id}")
async def remove_listing(listing_id: str, admin_id: str = Depends(require_admin)):
    return await listing_service.admin_delete_listing(listing_id, admin_id)


@router.post("/users/{user_id}/ban")
async def ban_user(
    user_id: str, data: BanRequest, admin_id: str = Depends(require_admin)
):
    return await moderation_service.ban_user(user_id, admin_id, data.reason)


@router.delete("/users/{user_id}/ban")
async def unban_user(user_id: str, admin_id: str = Depends(require_admin)):
    return await moderation_service.unban_user(user_id, admin_id)


@router.get("/users", response_model=PaginatedResponse[AdminUser])
async def list_users(
    q: str | None = Query(default=None, max_length=80),
    banned: bool | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
):
    return await moderation_service.list_users(
        q, banned, page=page, page_size=page_size
    )


@router.get("/actions", response_model=PaginatedResponse[AdminAction])
async def list_actions(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
):
    return await moderation_service.list_actions(page=page, page_size=page_size)


@router.post("/content/{target_type}/{target_id}/restore")
async def restore_content(
    target_type: ReportTarget, target_id: str, admin_id: str = Depends(require_admin)
):
    return await moderation_service.restore_content(target_type, target_id, admin_id)


@router.delete("/messages/{message_id}")
async def remove_message(message_id: str, admin_id: str = Depends(require_admin)):
    return await report_service.remove_message(message_id, admin_id)


@router.delete("/users/{user_id}")
async def delete_banned_user(user_id: str, admin_id: str = Depends(require_admin)):
    return await account_service.admin_delete_banned(user_id, admin_id)