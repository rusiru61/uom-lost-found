from datetime import UTC, datetime, timedelta

from app.db.database import db
from app.exceptions import BadRequestError, NotFoundError
from app.schemas.comment import CommentCreate
from app.schemas.item import ItemStatus
from app.services.items import get_item_or_404
from app.services.visibility import (
    VISIBLE,
    ensure_item_visible,
    is_admin_id,
    is_hidden,
)
from app.utils.comment_mapper import map_comment
from app.utils.pagination import build_page

DUPLICATE_WINDOW = timedelta(minutes=5)


async def create_comment(item_id: str, data: CommentCreate, user_id: str) -> dict:
    item = await get_item_or_404(item_id)

    # No new comments from anyone else while an item is hidden
    if is_hidden(item) and item["created_by"] != user_id:
        raise NotFoundError("Item not found")

    if item["status"] == ItemStatus.RESOLVED.value and item["created_by"] != user_id:
        raise BadRequestError(
            "Comments are closed for resolved items. "
            "Only the item owner may add final comments."
        )

    since = datetime.now(UTC) - DUPLICATE_WINDOW

    if await db.comments.find_one(
        {
            "item_id": item_id,
            "user_id": user_id,
            "message": data.message,
            "created_at": {"$gte": since},
        }
    ):
        raise BadRequestError(
            "Duplicate comment detected. "
            "Please wait before posting the same comment again."
        )

    result = await db.comments.insert_one(
        {
            "item_id": item_id,
            "user_id": user_id,
            "message": data.message,
            "created_at": datetime.now(UTC),
        }
    )

    created = await db.comments.find_one({"_id": result.inserted_id})
    return map_comment(created)


async def list_comments(
    item_id: str, viewer_id: str | None = None, *, page: int, page_size: int
):
    item = await get_item_or_404(item_id)
    await ensure_item_visible(item, viewer_id)

    query: dict = {"item_id": item_id}
    if not await is_admin_id(viewer_id):
        # Authors keep seeing their own hidden comments
        if viewer_id:
            query["$or"] = [VISIBLE, {"user_id": viewer_id}]
        else:
            query.update(VISIBLE)
    total = await db.comments.count_documents(query)

    docs = (
        await db.comments.find(query)
        .sort("created_at", 1)
        .skip((page - 1) * page_size)
        .limit(page_size)
        .to_list(length=page_size)
    )

    return build_page(
        [map_comment(doc) for doc in docs],
        page=page,
        page_size=page_size,
        total=total,
    )