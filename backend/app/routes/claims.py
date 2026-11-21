from datetime import datetime, UTC

from math import ceil

from bson import ObjectId
from fastapi import APIRouter
from fastapi import Depends
from fastapi import HTTPException
from fastapi import Query

from app.db.database import db
from app.schemas.claim import (
    ClaimCreate,
    ClaimResponse,
    ClaimStatus,
)
from app.schemas.pagination import (
    PaginatedResponse,
)
from app.utils.auth import get_current_user
from app.utils.claim_mapper import map_claim
from pymongo.errors import DuplicateKeyError

router = APIRouter(
    prefix="/items",
    tags=["Claims"]
)


@router.post(
    "/{item_id}/claims",
    response_model=ClaimResponse
)
async def create_claim(
    item_id: str,
    claim: ClaimCreate,
    user_id: str = Depends(get_current_user)
):
    item = await db.items.find_one(
        {"_id": ObjectId(item_id)}
    )

    if not item:
        raise HTTPException(
            status_code=404,
            detail="Item not found"
        )

    if item["created_by"] == user_id:
        raise HTTPException(
            status_code=400,
            detail="Cannot claim your own item"
        )

    if item["status"] == "resolved":
        raise HTTPException(
            status_code=400,
            detail="Cannot claim a resolved item"
        )

    existing_claim = await db.claims.find_one(
        {
            "item_id": item_id,
            "user_id": user_id
        }
    )

    if existing_claim:
        raise HTTPException(
            status_code=400,
            detail="Claim already submitted"
        )

    new_claim = {
        "item_id": item_id,
        "user_id": user_id,
        "proof": claim.proof,
        "status": ClaimStatus.PENDING.value,
        "created_at": datetime.now(UTC)
    }

    try:
        result = await db.claims.insert_one(
            new_claim
        )

    except DuplicateKeyError:
        raise HTTPException(
            status_code=400,
            detail="Claim already submitted for this item"
        )

    created_claim = await db.claims.find_one(
        {"_id": result.inserted_id}
    )

    return map_claim(created_claim)


@router.get(
    "/{item_id}/claims",
    response_model=PaginatedResponse[ClaimResponse]
)
async def get_item_claims(
    item_id: str,
    user_id: str = Depends(get_current_user),
    page: int = Query(
        default=1,
        ge=1
    ),
    page_size: int = Query(
        default=20,
        ge=1,
        le=100
    )
):
    item = await db.items.find_one(
        {"_id": ObjectId(item_id)}
    )

    if not item:
        raise HTTPException(
            status_code=404,
            detail="Item not found"
        )

    if item["created_by"] != user_id:
        raise HTTPException(
            status_code=403,
            detail="Not authorized"
        )

    total = await db.claims.count_documents(
        {"item_id": item_id}
    )

    skip = (page - 1) * page_size

    claims = (
        await db.claims.find(
            {"item_id": item_id}
        )
        .sort("created_at", -1)
        .skip(skip)
        .limit(page_size)
        .to_list(length=page_size)
    )

    total_pages = max(
        1,
        ceil(total / page_size)
    )

    has_next = page < total_pages
    has_previous = page > 1

    return PaginatedResponse(
        items=[
            map_claim(claim)
            for claim in claims
        ],
        page=page,
        page_size=page_size,
        total=total,
        total_pages=total_pages,

        has_next=has_next,
        has_previous=has_previous,

        first_page=1,
        last_page=total_pages,

        next_page=(
            page + 1
            if has_next
            else None
        ),

        previous_page=(
            page - 1
            if has_previous
            else None
        )
    )


@router.patch(
    "/{item_id}/claims/{claim_id}/approve"
)
async def approve_claim(
    item_id: str,
    claim_id: str,
    user_id: str = Depends(get_current_user)
):
    item = await db.items.find_one(
        {"_id": ObjectId(item_id)}
    )

    if not item:
        raise HTTPException(
            status_code=404,
            detail="Item not found"
        )

    if item["created_by"] != user_id:
        raise HTTPException(
            status_code=403,
            detail="Not authorized"
        )

    claim = await db.claims.find_one(
        {"_id": ObjectId(claim_id)}
    )

    if not claim:
        raise HTTPException(
            status_code=404,
            detail="Claim not found"
        )

    if claim["item_id"] != item_id:
        raise HTTPException(
            status_code=400,
            detail="Claim does not belong to this item"
        )

    approved_claim = await db.claims.find_one(
        {
            "item_id": item_id,
            "status": ClaimStatus.APPROVED.value
        }
    )

    if approved_claim:
        raise HTTPException(
            status_code=400,
            detail="Item already has an approved claim"
        )

    await db.claims.update_one(
        {"_id": ObjectId(claim_id)},
        {
            "$set": {
                "status": ClaimStatus.APPROVED.value
            }
        }
    )

    await db.claims.update_many(
        {
            "item_id": item_id,
            "_id": {
                "$ne": ObjectId(claim_id)
            },
            "status": ClaimStatus.PENDING.value
        },
        {
            "$set": {
                "status": ClaimStatus.REJECTED.value
            }
        }
    )

    await db.items.update_one(
        {"_id": ObjectId(item_id)},
        {
            "$set": {
                "status": "resolved"
            }
        }
    )

    return {
        "message": "Claim approved and item resolved"
    }



@router.patch(
    "/{item_id}/claims/{claim_id}/reject"
)
async def reject_claim(
    item_id: str,
    claim_id: str,
    user_id: str = Depends(get_current_user)
):
    item = await db.items.find_one(
        {"_id": ObjectId(item_id)}
    )

    if not item:
        raise HTTPException(
            status_code=404,
            detail="Item not found"
        )

    if item["created_by"] != user_id:
        raise HTTPException(
            status_code=403,
            detail="Not authorized"
        )

    claim = await db.claims.find_one(
        {"_id": ObjectId(claim_id)}
    )

    if not claim:
        raise HTTPException(
            status_code=404,
            detail="Claim not found"
        )

    if claim["item_id"] != item_id:
        raise HTTPException(
            status_code=400,
            detail="Claim does not belong to this item"
        )

    await db.claims.update_one(
        {"_id": ObjectId(claim_id)},
        {
            "$set": {
                "status": ClaimStatus.REJECTED.value
            }
        }
    )

    return {
        "message": "Claim rejected"
    }