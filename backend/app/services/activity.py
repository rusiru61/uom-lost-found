from bson import ObjectId

from app.db.database import db
from app.schemas.claim import ClaimStatus
from app.schemas.item import ItemStatus
from app.utils.claim_mapper import map_claim
from app.utils.item_mapper import map_item
from app.utils.pagination import build_page


def _as_dict(obj) -> dict:
    return obj if isinstance(obj, dict) else obj.model_dump()


async def list_my_items(
    user_id: str, *, status: ItemStatus | None, page: int, page_size: int
):
    query: dict = {"created_by": user_id}
    if status:
        query["status"] = status.value

    total = await db.items.count_documents(query)

    docs = (
        await db.items.find(query)
        .sort("created_at", -1)
        .skip((page - 1) * page_size)
        .limit(page_size)
        .to_list(length=page_size)
    )

    # One grouped query gives the pending count for every item on this page
    ids = [str(doc["_id"]) for doc in docs]
    pending: dict[str, int] = {}

    if ids:
        async for row in db.claims.aggregate(
            [
                {
                    "$match": {
                        "item_id": {"$in": ids},
                        "status": ClaimStatus.PENDING.value,
                    }
                },
                {"$group": {"_id": "$item_id", "count": {"$sum": 1}}},
            ]
        ):
            pending[row["_id"]] = row["count"]

    items = [
        {**_as_dict(map_item(doc)), "pending_claims": pending.get(str(doc["_id"]), 0)}
        for doc in docs
    ]

    return build_page(items, page=page, page_size=page_size, total=total)


async def list_my_claims(user_id: str, *, page: int, page_size: int):
    query = {"user_id": user_id}
    total = await db.claims.count_documents(query)

    docs = (
        await db.claims.find(query)
        .sort("created_at", -1)
        .skip((page - 1) * page_size)
        .limit(page_size)
        .to_list(length=page_size)
    )

    # Fetch every item on this page in one query
    items_by_id: dict[str, dict] = {}

    if docs:
        object_ids = [ObjectId(doc["item_id"]) for doc in docs]
        async for item in db.items.find({"_id": {"$in": object_ids}}):
            items_by_id[str(item["_id"])] = item

    claims = []
    for doc in docs:
        item = items_by_id.get(doc["item_id"])
        summary = (
            {
                "id": str(item["_id"]),
                "title": item["title"],
                "status": item["status"],
                "location": item["location"],
                "image_url": item.get("image_url"),
            }
            if item
            else None
        )
        claims.append({**_as_dict(map_claim(doc)), "item": summary})

    return build_page(claims, page=page, page_size=page_size, total=total)


async def get_summary(user_id: str) -> dict:
    my_ids = [
        str(doc["_id"])
        async for doc in db.items.find({"created_by": user_id}, projection={"_id": 1})
    ]

    pending = 0
    if my_ids:
        pending = await db.claims.count_documents(
            {"item_id": {"$in": my_ids}, "status": ClaimStatus.PENDING.value}
        )

    return {
        "items": len(my_ids),
        "claims_sent": await db.claims.count_documents({"user_id": user_id}),
        "pending_to_review": pending,
    }