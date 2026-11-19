from datetime import datetime

from fastapi import APIRouter
from fastapi import Depends

from app.db.database import db
from app.schemas.item import ItemCreate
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