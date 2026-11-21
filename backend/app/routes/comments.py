from datetime import datetime, UTC
from datetime import timedelta

from math import ceil

from bson import ObjectId
from fastapi import APIRouter
from fastapi import Depends
from fastapi import HTTPException
from fastapi import Query

from app.db.database import db
from app.schemas.comment import (
    CommentCreate,
    CommentResponse,
)
from app.schemas.pagination import (
    PaginatedResponse,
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
        datetime.now(UTC) - timedelta(minutes=5)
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
        "created_at": datetime.now(UTC)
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
    response_model=PaginatedResponse[CommentResponse]
)
async def get_comments(
    item_id: str,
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
    item = await db.items.find_one(
        {"_id": ObjectId(item_id)}
    )

    if not item:
        raise HTTPException(
            status_code=404,
            detail="Item not found"
        )

    total = await db.comments.count_documents(
        {"item_id": item_id}
    )

    skip = (page - 1) * page_size

    comments = (
        await db.comments.find(
            {"item_id": item_id}
        )
        .sort("created_at", 1)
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
            map_comment(comment)
            for comment in comments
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