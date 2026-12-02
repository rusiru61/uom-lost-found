from datetime import UTC, datetime

from pymongo.errors import DuplicateKeyError

from app.db.database import db
from app.exceptions import BadRequestError, NotFoundError
from app.schemas.claim import ClaimCreate, ClaimStatus
from app.schemas.item import ItemStatus
from app.services.items import get_item_or_404, get_owned_item
from app.utils.claim_mapper import map_claim
from app.utils.object_id import parse_object_id
from app.utils.pagination import build_page


async def _get_claim_for_item(item_id: str, claim_id: str) -> dict:
    claim = await db.claims.find_one({"_id": parse_object_id(claim_id, "Claim")})

    if not claim:
        raise NotFoundError("Claim not found")
    if claim["item_id"] != item_id:
        raise BadRequestError("Claim does not belong to this item")

    return claim


async def create_claim(item_id: str, data: ClaimCreate, user_id: str) -> dict:
    item = await get_item_or_404(item_id)

    if item["created_by"] == user_id:
        raise BadRequestError("Cannot claim your own item")

    if item["status"] == ItemStatus.RESOLVED.value:
        raise BadRequestError("Cannot claim a resolved item")

    question = item.get("verification_question")

    if question and not data.answer:
        raise BadRequestError("Answer the verification question.")

    if await db.claims.find_one({"item_id": item_id, "user_id": user_id}):
        raise BadRequestError("Claim already submitted")

    try:
        result = await db.claims.insert_one(
            {
                "item_id": item_id,
                "user_id": user_id,
                "proof": data.proof,
                "answer": data.answer if question else None,
                "status": ClaimStatus.PENDING.value,
                "created_at": datetime.now(UTC),
            }
        )
    except DuplicateKeyError:
        raise BadRequestError("Claim already submitted for this item")

    created = await db.claims.find_one({"_id": result.inserted_id})
    return map_claim(created)


async def list_claims(item_id: str, user_id: str, *, page: int, page_size: int):
    await get_owned_item(item_id, user_id)

    query = {"item_id": item_id}
    total = await db.claims.count_documents(query)

    docs = (
        await db.claims.find(query)
        .sort("created_at", -1)
        .skip((page - 1) * page_size)
        .limit(page_size)
        .to_list(length=page_size)
    )

    return build_page(
        [map_claim(doc) for doc in docs],
        page=page,
        page_size=page_size,
        total=total,
    )


async def approve_claim(item_id: str, claim_id: str, user_id: str) -> dict:
    item = await get_owned_item(item_id, user_id)
    claim = await _get_claim_for_item(item_id, claim_id)

    if await db.claims.find_one(
        {"item_id": item_id, "status": ClaimStatus.APPROVED.value}
    ):
        raise BadRequestError("Item already has an approved claim")

    try:
        await db.claims.update_one(
            {"_id": claim["_id"]},
            {"$set": {"status": ClaimStatus.APPROVED.value}},
        )
    except DuplicateKeyError:
        raise BadRequestError("Item already has an approved claim")

    await db.claims.update_many(
        {
            "item_id": item_id,
            "_id": {"$ne": claim["_id"]},
            "status": ClaimStatus.PENDING.value,
        },
        {"$set": {"status": ClaimStatus.REJECTED.value}},
    )

    await db.items.update_one(
        {"_id": item["_id"]},
        {"$set": {"status": ItemStatus.RESOLVED.value}},
    )

    return {"message": "Claim approved and item resolved"}


async def reject_claim(item_id: str, claim_id: str, user_id: str) -> dict:
    await get_owned_item(item_id, user_id)
    claim = await _get_claim_for_item(item_id, claim_id)

    if claim["status"] == ClaimStatus.APPROVED.value:
        raise BadRequestError("Cannot reject an approved claim")

    await db.claims.update_one(
        {"_id": claim["_id"]},
        {"$set": {"status": ClaimStatus.REJECTED.value}},
    )

    return {"message": "Claim rejected"}