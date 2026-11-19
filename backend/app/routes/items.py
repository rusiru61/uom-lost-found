from datetime import datetime

from fastapi import APIRouter
from fastapi import Depends

from app.db.database import db
from app.schemas.item import ItemCreate
from app.utils.auth import get_current_user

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
        "location": item.location,
        "status": item.status,
        "created_by": user_id,
        "created_at": datetime.utcnow()
    }

    result = await db.items.insert_one(new_item)

    return {
        "message": "Item created successfully",
        "item_id": str(result.inserted_id)
    }