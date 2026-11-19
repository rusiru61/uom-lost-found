from datetime import datetime

from fastapi import APIRouter
from fastapi import Depends

from app.db.database import db
from app.schemas.item import (
    ItemCreate,
    ItemUpdate,
    ItemStatus,
)
from app.utils.auth import get_current_user
from bson import ObjectId
from fastapi import HTTPException
from typing import Optional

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
        "created_by": user_id,
        "created_at": datetime.utcnow()
    }

    result = await db.items.insert_one(new_item)

    return {
        "message": "Item created successfully",
        "item_id": str(result.inserted_id)
    }


@router.get("")
async def get_items(
    location: Optional[str] = None,
    status: Optional[str] = None
):
    query = {}

    if location:
        query["location"] = location

    if status:
        query["status"] = status

    items = await db.items.find(query).to_list(length=100)

    for item in items:
        item["_id"] = str(item["_id"])

    return items


@router.get("/{item_id}")
async def get_item(item_id: str):

    item = await db.items.find_one(
        {"_id": ObjectId(item_id)}
    )

    if not item:
        raise HTTPException(
            status_code=404,
            detail="Item not found"
        )

    item["_id"] = str(item["_id"])

    return item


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