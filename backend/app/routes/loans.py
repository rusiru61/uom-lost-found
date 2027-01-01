from fastapi import APIRouter, BackgroundTasks, Depends, Request

from app.schemas.loan import LoanCreate, LoanResponse
from app.services import loans as loan_service
from app.utils.auth import get_current_user
from app.utils.rate_limit import limiter, user_or_ip

router = APIRouter(tags=["Borrowing"])


@router.post("/listings/{listing_id}/loans")
@limiter.limit("20/hour", key_func=user_or_ip)
async def request_loan(
    request: Request,
    background_tasks: BackgroundTasks,
    listing_id: str,
    data: LoanCreate,
    user_id: str = Depends(get_current_user),
):
    return await loan_service.request_loan(
        listing_id, data, user_id, background_tasks
    )


@router.get("/listings/{listing_id}/loans", response_model=list[LoanResponse])
async def list_loans(listing_id: str, user_id: str = Depends(get_current_user)):
    return await loan_service.list_loans(listing_id, user_id)


@router.patch("/loans/{loan_id}/approve")
async def approve(
    loan_id: str,
    background_tasks: BackgroundTasks,
    user_id: str = Depends(get_current_user),
):
    return await loan_service.approve(loan_id, user_id, background_tasks)


@router.patch("/loans/{loan_id}/decline")
async def decline(
    loan_id: str,
    background_tasks: BackgroundTasks,
    user_id: str = Depends(get_current_user),
):
    return await loan_service.decline(loan_id, user_id, background_tasks)


@router.patch("/loans/{loan_id}/cancel")
async def cancel(
    loan_id: str,
    background_tasks: BackgroundTasks,
    user_id: str = Depends(get_current_user),
):
    return await loan_service.cancel(loan_id, user_id, background_tasks)