from fastapi import APIRouter, BackgroundTasks, Depends, Request

from app.schemas.report import ReportCreate
from app.services import reports as report_service
from app.utils.auth import get_current_user
from app.utils.rate_limit import limiter, user_or_ip

router = APIRouter(prefix="/messages", tags=["Reports"])


@router.post("/{message_id}/report")
@limiter.limit("20/hour", key_func=user_or_ip)
async def report_message(
    request: Request,
    background_tasks: BackgroundTasks,
    message_id: str,
    data: ReportCreate,
    user_id: str = Depends(get_current_user),
):
    return await report_service.report_message(
        message_id, user_id, data, background_tasks
    )