import hmac
import os

from fastapi import APIRouter, Header, Request

from app.exceptions import NotFoundError, UnauthorizedError
from app.services.archive import run_daily_if_due
from app.utils.rate_limit import limiter

router = APIRouter(prefix="/tasks", tags=["Tasks"])


@router.post("/daily")
@limiter.limit("10/hour")
async def run_daily(request: Request, x_task_secret: str = Header(default="")):
    secret = os.getenv("TASK_SECRET", "")
    if not secret:
        raise NotFoundError("Not found")
    if not hmac.compare_digest(x_task_secret.encode(), secret.encode()):
        raise UnauthorizedError("Invalid task secret")

    return await run_daily_if_due()