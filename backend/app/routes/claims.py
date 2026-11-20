from datetime import datetime

from bson import ObjectId
from fastapi import APIRouter
from fastapi import Depends
from fastapi import HTTPException

from app.db.database import db
from app.schemas.claim import (
    ClaimCreate,
    ClaimResponse,
    ClaimStatus,
)
from app.utils.auth import get_current_user
from app.utils.claim_mapper import map_claim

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
        "created_at": datetime.utcnow()
    }

    result = await db.claims.insert_one(
        new_claim
    )

    created_claim = await db.claims.find_one(
        {"_id": result.inserted_id}
    )

    return map_claim(created_claim)


@router.get(
    "/{item_id}/claims",
    response_model=list[ClaimResponse]
)
async def get_item_claims(
    item_id: str,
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

    claims = await db.claims.find(
        {"item_id": item_id}
    ).to_list(length=100)

    return [
        map_claim(claim)
        for claim in claims
    ]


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