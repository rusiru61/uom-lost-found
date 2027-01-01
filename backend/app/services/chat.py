from datetime import UTC, datetime, timedelta

from fastapi import BackgroundTasks

from app.db.database import db
from app.schemas.chat import MessageCreate
from app.services import notifications
from app.services.handover import get_participants
from app.services.visibility import is_unavailable
from app.exceptions import ForbiddenError
from app.utils.chat_manager import chat_manager
from app.utils.messages import message_content
from app.utils.receipts import other_read_id
from app.utils.object_id import parse_object_id

# The other person is emailed only at the start of a burst of messages
EMAIL_QUIET_PERIOD = timedelta(minutes=30)


def _map_message(doc: dict) -> dict:
    created = doc["created_at"]
    if created.tzinfo is None:
        created = created.replace(tzinfo=UTC)

    return {
        "id": str(doc["_id"]),
        "item_id": doc["item_id"],
        "sender_id": doc["sender_id"],
        **message_content(doc),
        "created_at": created.isoformat(),
    }


async def send_message(
    item_id: str,
    data: MessageCreate,
    user_id: str,
    background_tasks: BackgroundTasks,
) -> dict:
    parties = await get_participants(item_id, user_id)
    other_id = parties["other_id"]
    if await is_unavailable(other_id):
        raise ForbiddenError("This account is no longer available.")
    now = datetime.now(UTC)

    other_online = await chat_manager.is_online(item_id, other_id)
    should_email = not other_online and not (
        await db.messages.find_one(
            {
                "item_id": item_id,
                "sender_id": user_id,
                "created_at": {"$gte": now - EMAIL_QUIET_PERIOD},
            }
        )
    )

    doc = {
        "item_id": item_id,
        "sender_id": user_id,
        "text": data.text,
        "created_at": now,
    }
    result = await db.messages.insert_one(doc)
    message = _map_message({**doc, "_id": result.inserted_id})

    await chat_manager.broadcast(item_id, {"type": "message", "message": message})

    if should_email:
        background_tasks.add_task(
            notifications.notify_chat_message,
            other_id,
            item_id,
            parties["item"]["title"],
        )

    return message


async def list_messages(
    item_id: str, user_id: str, *, before: str | None, limit: int
) -> dict:
    parties = await get_participants(item_id, user_id)

    query: dict = {"item_id": item_id}
    if before:
        query["_id"] = {"$lt": parse_object_id(before, "Message")}

    docs = (
        await db.messages.find(query)
        .sort("_id", -1)
        .limit(limit + 1)
        .to_list(length=limit + 1)
    )

    has_more = len(docs) > limit
    docs = docs[:limit]
    docs.reverse()

    return {
        "messages": [_map_message(doc) for doc in docs],
        "has_more": has_more,
        "other_suspended": await is_unavailable(parties["other_id"]),
        "other_read_id": await other_read_id(item_id, user_id, parties["other_id"]),
    }