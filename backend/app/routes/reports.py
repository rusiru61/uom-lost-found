from fastapi import APIRouter, Depends, Request, BackgroundTasks

from app.schemas.report import ReportCreate
from app.services import reports as report_service
from app.utils.auth import get_current_user
from app.utils.rate_limit import limiter, user_or_ip

router = APIRouter(prefix="/items", tags=["Reports"])


@router.post("/{item_id}/report")
@limiter.limit("20/hour", key_func=user_or_ip)
async def report_item(
    request: Request,
    background_tasks: BackgroundTasks,
    item_id: str,
    data: ReportCreate,
    user_id: str = Depends(get_current_user),
):
    return await report_service.report_item(
        item_id, user_id, data, background_tasks
    )


@router.post("/{item_id}/comments/{comment_id}/report")
@limiter.limit("20/hour", key_func=user_or_ip)
async def report_comment(
    request: Request,
    background_tasks: BackgroundTasks,
    item_id: str,
    comment_id: str,
    data: ReportCreate,
    user_id: str = Depends(get_current_user),
):
    return await report_service.report_comment(
        item_id, comment_id, user_id, data, background_tasks
    )