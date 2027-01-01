from datetime import UTC, datetime

from bson import ObjectId
from fastapi import UploadFile

from app.db.database import db
from app.services import admin_log
from app.services.visibility import VISIBLE, ensure_listing_visible, is_hidden
from app.exceptions import ForbiddenError, NotFoundError, BadRequestError
from app.schemas.item import Location
from app.schemas.listing import (
    ListingCategory,
    ListingCreate,
    ListingSort,
    ListingStatus,
    ListingUpdate,
    ListingKind,
)
from app.utils.cloudinary import delete_image, upload_image
from app.utils.object_id import parse_object_id
from app.utils.pagination import build_page
from app.utils.time import to_iso

SORTS = {
    ListingSort.NEWEST: ("created_at", -1),
    ListingSort.OLDEST: ("created_at", 1),
    ListingSort.PRICE_LOW: ("price", 1),
    ListingSort.PRICE_HIGH: ("price", -1),
}


def _map_listing(doc: dict, seller_name: str | None) -> dict:
    return {
        "id": str(doc["_id"]),
        "title": doc["title"],
        "description": doc["description"],
        "category": doc["category"],
        "condition": doc["condition"],
        "price": doc["price"],
        "location": doc["location"],
        "status": doc["status"],
        "image_url": doc.get("image_url"),
        "seller_id": doc["seller_id"],
        "seller_name": seller_name,
        "hidden": is_hidden(doc),
        "kind": doc.get("kind", ListingKind.SALE.value),
        "lent_out": doc.get("lent_out", False),
        "created_at": to_iso(doc["created_at"]),
    }


async def _seller_names(docs: list[dict]) -> dict[str, str]:
    ids = list({ObjectId(doc["seller_id"]) for doc in docs})
    if not ids:
        return {}

    return {
        str(user["_id"]): user["name"]
        async for user in db.users.find({"_id": {"$in": ids}}, projection={"name": 1})
    }


async def get_listing_or_404(listing_id: str) -> dict:
    doc = await db.listings.find_one({"_id": parse_object_id(listing_id, "Listing")})
    if not doc:
        raise NotFoundError("Listing not found")
    return doc


async def get_owned_listing(listing_id: str, user_id: str) -> dict:
    doc = await get_listing_or_404(listing_id)
    if doc["seller_id"] != user_id:
        raise ForbiddenError("Not authorized")
    return doc


async def create_listing(data: ListingCreate, user_id: str) -> dict:
    result = await db.listings.insert_one(
        {
            "title": data.title,
            "description": data.description,
            "category": data.category.value,
            "condition": data.condition.value,
            "price": data.price,
            "kind": data.kind.value,
            "location": data.location.value,
            "status": ListingStatus.ACTIVE.value,
            "image_url": None,
            "seller_id": user_id,
            "created_at": datetime.now(UTC),
        }
    )

    return {
        "message": "Listing created successfully",
        "listing_id": str(result.inserted_id),
    }


async def list_listings(
    *,
    category: ListingCategory | None,
    location: Location | None,
    status: ListingStatus | None,
    max_price: int | None,
    sort: ListingSort,
    search: str | None,
    seller_id: str | None,
    kind: ListingKind | None = None,
    page: int,
    page_size: int,
):
    query: dict = {}

    if kind == ListingKind.LEND:
        query["kind"] = kind.value
    elif kind == ListingKind.SALE:
        query["kind"] = {"$ne": ListingKind.LEND.value}  # older ones have none
    if category:
        query["category"] = category.value
    if location:
        query["location"] = location.value
    if status:
        query["status"] = status.value
    if max_price is not None:
        query["price"] = {"$lte": max_price}
    if seller_id:
        query["seller_id"] = seller_id  # their own page shows hidden ones too
    else:
        query.update(VISIBLE)
    if search:
        query["$text"] = {"$search": search}

    total = await db.listings.count_documents(query)

    if search:
        cursor = db.listings.find(
            query, projection={"score": {"$meta": "textScore"}}
        ).sort([("score", {"$meta": "textScore"})])
    else:
        field, direction = SORTS[sort]
        cursor = db.listings.find(query).sort([(field, direction), ("_id", -1)])

    docs = await cursor.skip((page - 1) * page_size).limit(page_size).to_list(
        length=page_size
    )
    names = await _seller_names(docs)

    return build_page(
        [_map_listing(doc, names.get(doc["seller_id"])) for doc in docs],
        page=page,
        page_size=page_size,
        total=total,
    )


async def get_listing(listing_id: str, viewer_id: str | None = None) -> dict:
    doc = await get_listing_or_404(listing_id)
    await ensure_listing_visible(doc, viewer_id)
    names = await _seller_names([doc])
    return _map_listing(doc, names.get(doc["seller_id"]))


async def update_listing(listing_id: str, data: ListingUpdate, user_id: str) -> dict:
    doc = await get_owned_listing(listing_id, user_id)

    await db.listings.update_one(
        {"_id": doc["_id"]},
        {
            # Edited content is new content: reports can hide it again
            "$unset": {"report_cleared": ""},
            "$set": {
                "title": data.title,
                "description": data.description,
                "category": data.category.value,
                "condition": data.condition.value,
                # Sale or lend is fixed when posted, and lending stays free
                "price": 0 if doc.get("kind") == ListingKind.LEND.value else data.price,
                "location": data.location.value,
            }
        },
    )

    return {"message": "Listing updated successfully"}


async def set_status(listing_id: str, status: ListingStatus, user_id: str) -> dict:
    doc = await get_owned_listing(listing_id, user_id)

    if status == ListingStatus.SOLD and doc.get("kind") == ListingKind.LEND.value:
        raise BadRequestError("Something you lend can't be marked as sold.")

    await db.listings.update_one(
        {"_id": doc["_id"]}, {"$set": {"status": status.value}}
    )

    return {"message": f"Listing marked as {status.value}"}


async def _purge_listing(doc: dict) -> None:
    listing_id = str(doc["_id"])

    conversation_ids = [
        str(c["_id"])
        async for c in db.conversations.find(
            {"listing_id": listing_id}, projection={"_id": 1}
        )
    ]
    if conversation_ids:
        await db.messages.delete_many({"conversation_id": {"$in": conversation_ids}})
        await db.conversations.delete_many({"listing_id": listing_id})

    await delete_image(doc.get("image_url"))
    await db.loans.delete_many({"listing_id": listing_id})
    await db.listings.delete_one({"_id": doc["_id"]})

    # Reports about a listing that's gone are settled
    await db.reports.update_many(
        {"target_type": "listing", "target_id": listing_id, "status": "open"},
        {"$set": {"status": "actioned"}},
    )


async def delete_listing(listing_id: str, user_id: str) -> dict:
    listing = await get_owned_listing(listing_id, user_id)

    # Keep the record while someone else is holding the item
    if await db.loans.find_one({"listing_id": listing_id, "status": "handed_over"}):
        raise BadRequestError("Confirm the return before deleting this.")

    await _purge_listing(listing)
    return {"message": "Listing deleted successfully"}


async def admin_delete_listing(listing_id: str, admin_id: str) -> dict:
    listing = await get_listing_or_404(listing_id)
    await _purge_listing(listing)
    await admin_log.record(
        admin_id,
        "remove_listing",
        "listing",
        listing_id,
        owner_id=listing["seller_id"],
        label=listing["title"],
    )
    return {"message": "Listing removed"}


async def set_listing_image(listing_id: str, file: UploadFile, user_id: str) -> dict:
    doc = await get_owned_listing(listing_id, user_id)

    image_url = await upload_image(file)

    await db.listings.update_one(
        {"_id": doc["_id"]},
        {"$set": {"image_url": image_url}, "$unset": {"report_cleared": ""}},
    )
    await delete_image(doc.get("image_url"))  # the photo it replaced

    return {"message": "Image uploaded successfully", "image_url": image_url}