from datetime import datetime
from datetime import timedelta

from bson import ObjectId
from fastapi import APIRouter
from fastapi import Depends
from fastapi import HTTPException

from app.db.database import db
from app.schemas.comment import (
    CommentCreate,
    CommentResponse,
)
from app.utils.auth import get_current_user
from app.utils.comment_mapper import map_comment

router = APIRouter(
    prefix="/items",
    tags=["Comments"]
)


@router.post(
    "/{item_id}/comments",
    response_model=CommentResponse
)
async def create_comment(
    item_id: str,
    comment: CommentCreate,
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

    if (
        item["status"] == "resolved"
        and item["created_by"] != user_id
    ):
        raise HTTPException(
            status_code=400,
            detail=(
                "Comments are closed for resolved items. "
                "Only the item owner may add final comments."
            )
        )

    five_minutes_ago = (
        datetime.utcnow() - timedelta(minutes=5)
    )


    existing_comment = await db.comments.find_one(
        {
            "item_id": item_id,
            "user_id": user_id,
            "message": comment.message,
            "created_at": {
                "$gte": five_minutes_ago
            }
        }
    )

    if existing_comment:
        raise HTTPException(
            status_code=400,
            detail=(
                "Duplicate comment detected. "
                "Please wait before posting "
                "the same comment again."
            )
        )

    new_comment = {
        "item_id": item_id,
        "user_id": user_id,
        "message": comment.message,
        "created_at": datetime.utcnow()
    }

    result = await db.comments.insert_one(
        new_comment
    )

    created_comment = await db.comments.find_one(
        {"_id": result.inserted_id}
    )

    return map_comment(created_comment)


@router.get(
    "/{item_id}/comments",
    response_model=list[CommentResponse]
)
async def get_comments(
    item_id: str
):
    item = await db.items.find_one(
        {"_id": ObjectId(item_id)}
    )

    if not item:
        raise HTTPException(
            status_code=404,
            detail="Item not found"
        )

    comments = await db.comments.find(
        {"item_id": item_id}
    ).sort(
        "created_at",
        1
    ).to_list(length=500)

    return [
        map_comment(comment)
        for comment in comments
    ]