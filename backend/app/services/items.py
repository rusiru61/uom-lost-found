from datetime import UTC, date, datetime

from fastapi import BackgroundTasks, UploadFile

from app.db.database import db
from app.services import admin_log
from app.services.visibility import VISIBLE, ensure_item_visible
from app.exceptions import BadRequestError, ForbiddenError, NotFoundError
from app.schemas.item import ItemCreate, ItemSort, ItemStatus, ItemUpdate, Location
from app.utils.cloudinary import delete_image, upload_image
from app.utils.item_mapper import map_item
from app.utils.object_id import parse_object_id
from app.utils.pagination import build_page
from app.schemas.claim import ClaimStatus
from app.services import notifications
from app.services import alerts as alert_service


async def get_item_or_404(item_id: str) -> dict:
    item = await db.items.find_one({"_id": parse_object_id(item_id, "Item")})
    if not item:
        raise NotFoundError("Item not found")
    return item


async def get_owned_item(item_id: str, user_id: str) -> dict:
    """Return the item, or raise 404 / 403 if it's missing or not the user's."""
    item = await get_item_or_404(item_id)
    if item["created_by"] != user_id:
        raise ForbiddenError("Not authorized")
    return item


async def create_item(
    data: ItemCreate, user_id: str, background_tasks: BackgroundTasks
) -> dict:
    doc = {
        "title": data.title,
        "description": data.description,
        "category": data.category,
        "location": data.location.value,
        "status": data.status.value,
        "image_url": None,
        "verification_question": data.verification_question,
        "occurred_on": (data.occurred_on or datetime.now(UTC).date()).isoformat(),
        "created_by": user_id,
        "created_at": datetime.now(UTC),
    }
    result = await db.items.insert_one(doc)  # also puts the new _id into doc

    # Alert people whose saved searches match, after the response has been sent
    background_tasks.add_task(alert_service.notify_matches, doc)

    return {
        "message": "Item created successfully",
        "item_id": str(result.inserted_id),
    }


async def list_items(
    *,
    location: Location | None,
    status: ItemStatus | None,
    category: str | None,
    date_from: date | None,
    date_to: date | None,
    sort: ItemSort,
    search: str | None,
    page: int,
    page_size: int,
):
    if date_from and date_to and date_from > date_to:
        raise BadRequestError("The start date must be before the end date.")

    query: dict = {**VISIBLE, "archived": {"$ne": True}}

    if location:
        query["location"] = location.value
    if status:
        query["status"] = status.value
    if category:
        query["category"] = category

    # Dates are stored as YYYY-MM-DD text, which sorts and compares correctly
    dates: dict = {}
    if date_from:
        dates["$gte"] = date_from.isoformat()
    if date_to:
        dates["$lte"] = date_to.isoformat()
    if dates:
        query["occurred_on"] = dates

    if search:
        query["$text"] = {"$search": search}

    total = await db.items.count_documents(query)

    if search:
        cursor = db.items.find(query, projection={"score": {"$meta": "textScore"}})
        cursor = cursor.sort([("score", {"$meta": "textScore"})])
    else:
        direction = 1 if sort == ItemSort.OLDEST else -1
        cursor = db.items.find(query).sort("created_at", direction)

    docs = await cursor.skip((page - 1) * page_size).limit(page_size).to_list(
        length=page_size
    )

    return build_page(
        [map_item(doc) for doc in docs],
        page=page,
        page_size=page_size,
        total=total,
    )

async def get_item(item_id: str, viewer_id: str | None = None) -> dict:
    item = await get_item_or_404(item_id)
    await ensure_item_visible(item, viewer_id)
    return map_item(item)


async def update_item(item_id: str, data: ItemUpdate, user_id: str) -> dict:
    item = await get_owned_item(item_id, user_id)

    changes = {
        "title": data.title,
        "description": data.description,
        "category": data.category,
        "location": data.location.value,
        "status": data.status.value,
    }
    if data.occurred_on:
        changes["occurred_on"] = data.occurred_on.isoformat()

    # Edited content is new content: reports can hide it again
    await db.items.update_one(
        {"_id": item["_id"]}, {"$set": changes, "$unset": {"report_cleared": ""}}
    )

    return {"message": "Item updated successfully"}


async def _purge_item(item: dict) -> None:
    item_id = str(item["_id"])

    await delete_image(item.get("image_url"))
    await db.claims.delete_many({"item_id": item_id})
    await db.comments.delete_many({"item_id": item_id})
    await db.messages.delete_many({"item_id": item_id})
    await db.alerts.delete_many({"item_id": item_id})
    await db.items.delete_one({"_id": item["_id"]})

    # Reports about the item or its comments are settled once it's gone
    await db.reports.update_many(
        {"item_id": item_id, "status": "open"},
        {"$set": {"status": "actioned"}},
    )


async def delete_item(item_id: str, user_id: str) -> dict:
    item = await get_owned_item(item_id, user_id)
    await _purge_item(item)

    return {"message": "Item deleted successfully"}


async def admin_delete_item(item_id: str, admin_id: str) -> dict:
    item = await get_item_or_404(item_id)
    await _purge_item(item)
    await admin_log.record(
        admin_id,
        "remove_item",
        "item",
        item_id,
        owner_id=item["created_by"],
        label=item["title"],
    )

    return {"message": "Item removed"}


async def resolve_item(
    item_id: str, user_id: str, background_tasks: BackgroundTasks
) -> dict:
    item = await get_owned_item(item_id, user_id)

    pending = await db.claims.find(
        {"item_id": item_id, "status": ClaimStatus.PENDING.value},
        projection={"user_id": 1},
    ).to_list(length=None)

    await db.items.update_one(
        {"_id": item["_id"]},
        {"$set": {"status": ItemStatus.RESOLVED.value}},
    )

    # Nobody can win a claim on a closed item
    await db.claims.update_many(
        {"item_id": item_id, "status": ClaimStatus.PENDING.value},
        {"$set": {"status": ClaimStatus.REJECTED.value}},
    )

    for claim in pending:
        background_tasks.add_task(
            notifications.notify_claim_rejected, claim["user_id"], item_id, item["title"]
        )

    return {"message": "Item marked as resolved"}


async def set_item_image(item_id: str, file: UploadFile, user_id: str) -> dict:
    item = await get_owned_item(item_id, user_id)

    image_url = await upload_image(file)

    await db.items.update_one(
        {"_id": item["_id"]},
        {"$set": {"image_url": image_url}, "$unset": {"report_cleared": ""}},
    )
    await delete_image(item.get("image_url"))  # the photo it replaced

    return {"message": "Image uploaded successfully", "image_url": image_url}


async def renew_item(item_id: str, user_id: str):
    item = await get_owned_item(item_id, user_id)

    if item["status"] == ItemStatus.RESOLVED.value:
        raise BadRequestError("A resolved item can't be renewed.")
    if not (item.get("archived") or item.get("expiry_warned_at")):
        raise BadRequestError("This item doesn't need renewing yet.")

    await db.items.update_one(
        {"_id": item["_id"]},
        {
            "$set": {"renewed_at": datetime.now(UTC)},
            "$unset": {"archived": "", "archived_at": "", "expiry_warned_at": ""},
        },
    )
    return map_item(await get_item_or_404(item_id))