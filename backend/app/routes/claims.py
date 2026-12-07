from fastapi import APIRouter, Depends, Query, Request, BackgroundTasks

from app.schemas.claim import ClaimCreate, ClaimResponse
from app.schemas.pagination import PaginatedResponse
from app.services import claims as claim_service
from app.utils.auth import get_current_user
from app.utils.rate_limit import limiter, user_or_ip
from app.schemas.handover import HandoverResponse
from app.services import handover as handover_service

router = APIRouter(prefix="/items", tags=["Claims"])


@router.post("/{item_id}/claims", response_model=ClaimResponse)
@limiter.limit("20/hour", key_func=user_or_ip)
async def create_claim(
    request: Request,
    background_tasks: BackgroundTasks,
    item_id: str,
    claim: ClaimCreate,
    user_id: str = Depends(get_current_user),
):
    return await claim_service.create_claim(item_id, claim, user_id, background_tasks)


@router.get("/{item_id}/claims", response_model=PaginatedResponse[ClaimResponse])
async def get_item_claims(
    item_id: str,
    user_id: str = Depends(get_current_user),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
):
    return await claim_service.list_claims(
        item_id, user_id, page=page, page_size=page_size
    )


@router.patch("/{item_id}/claims/{claim_id}/approve")
async def approve_claim(
    item_id: str,
    claim_id: str,
    background_tasks: BackgroundTasks,
    user_id: str = Depends(get_current_user),
):
    return await claim_service.approve_claim(item_id, claim_id, user_id, background_tasks)


@router.patch("/{item_id}/claims/{claim_id}/reject")
async def reject_claim(
    item_id: str,
    claim_id: str,
    background_tasks: BackgroundTasks,
    user_id: str = Depends(get_current_user),
):
    return await claim_service.reject_claim(item_id, claim_id, user_id, background_tasks)


@router.get("/{item_id}/handover", response_model=HandoverResponse)
async def get_handover(item_id: str, user_id: str = Depends(get_current_user)):
    return await handover_service.get_handover(item_id, user_id)