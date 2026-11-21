from datetime import datetime, UTC
from math import ceil

from fastapi import APIRouter
from fastapi import Depends
from fastapi import Query
from fastapi import HTTPException
from fastapi import UploadFile
from fastapi import File

from app.db.database import db
from app.schemas.item import (
    ItemCreate,
    ItemUpdate,
    ItemStatus,
    Location,
    ItemResponse,
    ItemSort,
)
from app.schemas.pagination import PaginatedResponse
from app.utils.auth import get_current_user
from bson import ObjectId
from app.utils.item_mapper import map_item
from app.utils.cloudinary import upload_image

router = APIRouter(
    prefix="/items",
    tags=["Items"]
)

@router.post("")
async def create_item(
    item: ItemCreate,
    user_id: str = Depends(get_current_user)
):
    new_item = {
        "title": item.title,
        "description": item.description,
        "category": item.category,
        "location": item.location.value,
        "status": item.status.value,
        "image_url": None,
        "created_by": user_id,
        "created_at": datetime.now(UTC)
    }
    result = await db.items.insert_one(new_item)

    return {
        "message": "Item created successfully",
        "item_id": str(result.inserted_id)
    }


@router.get(
    "",
    response_model=PaginatedResponse[ItemResponse]
)
async def get_items(
    location: Location | None = None,
    status: ItemStatus | None = None,
    sort: ItemSort = ItemSort.NEWEST,
    search: str | None = Query(
        default=None,
        min_length=1
    ),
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
    query = {}

    if location:
        query["location"] = location.value

    if status:
        query["status"] = status.value

    if search:
        query["$text"] = {
            "$search": search
        }

    total = await db.items.count_documents(
        query
    )

    skip = (page - 1) * page_size

    sort_order = -1

    if sort == ItemSort.OLDEST:
        sort_order = 1

    projection = None

    if search:
        projection = {
            "score": {
                "$meta": "textScore"
            }
        }

    cursor = db.items.find(
        query,
        projection=projection
    )

    if search:
        cursor = cursor.sort(
            [
                (
                    "score",
                    {
                        "$meta": "textScore"
                    }
                )
            ]
        )
    else:
        cursor = cursor.sort(
            "created_at",
            sort_order
        )

    items = (
        await cursor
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
            map_item(item)
            for item in items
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


@router.get("/{item_id}", response_model=ItemResponse)
async def get_item(item_id: str):

    item = await db.items.find_one(
        {"_id": ObjectId(item_id)}
    )

    if not item:
        raise HTTPException(
            status_code=404,
            detail="Item not found"
        )

    return map_item(item)


@router.put("/{item_id}")
async def update_item(
    item_id: str,
    item_update: ItemUpdate,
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

    updated_item = {
        "title": item_update.title,
        "description": item_update.description,
        "category": item_update.category,
        "location": item_update.location.value,
        "status": item_update.status.value,
    }

    await db.items.update_one(
        {"_id": ObjectId(item_id)},
        {
            "$set": updated_item
        }
    )

    return {
        "message": "Item updated successfully"
    }


@router.delete("/{item_id}")
async def delete_item(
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

    await db.items.delete_one(
        {"_id": ObjectId(item_id)}
    )

    return {
        "message": "Item deleted successfully"
    }


@router.patch("/{item_id}/resolve")
async def resolve_item(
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

    await db.items.update_one(
        {"_id": ObjectId(item_id)},
        {
            "$set": {
                "status": ItemStatus.RESOLVED.value
            }
        }
    )

    return {
        "message": "Item marked as resolved"
    }


@router.patch("/{item_id}/image")
async def upload_item_image(
    item_id: str,
    file: UploadFile = File(...),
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

    image_url = await upload_image(file)

    await db.items.update_one(
        {"_id": ObjectId(item_id)},
        {
            "$set": {
                "image_url": image_url
            }
        }
    )

    return {
        "message": "Image uploaded successfully",
        "image_url": image_url
    }