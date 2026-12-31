from pymongo.errors import DuplicateKeyError

from app.db.database import db
from app.exceptions import NotFoundError
from app.services.conversations import get_conversation_for_user, room_key
from app.services.handover import get_participants
from app.utils.chat_manager import chat_manager
from app.utils.object_id import parse_object_id
from app.utils.receipts import receipts_on


async def _find_message(message_id: str, chat: dict) -> dict:
    message = await db.messages.find_one(
        {"_id": parse_object_id(message_id, "Message"), **chat}
    )
    if not message:
        raise NotFoundError("Message not found")
    return message


async def _record(room: str, user_id: str, other_id: str, message_id: str) -> None:
    if not await receipts_on(user_id, other_id):
        return

    try:
        # Only ever moves forward. If a newer id is stored, the filter misses and
        # the upsert runs into the unique index.
        await db.read_receipts.update_one(
            {"room": room, "user_id": user_id, "message_id": {"$lt": message_id}},
            {"$set": {"message_id": message_id}},
            upsert=True,
        )
    except DuplicateKeyError:
        return

    await chat_manager.broadcast(
        room, {"type": "read", "reader_id": user_id, "message_id": message_id}
    )


async def mark_item_read(item_id: str, message_id: str, user_id: str) -> None:
    parties = await get_participants(item_id, user_id)
    await _find_message(message_id, {"item_id": item_id})
    await _record(item_id, user_id, parties["other_id"], message_id)


async def mark_conversation_read(
    conversation_id: str, message_id: str, user_id: str
) -> None:
    conversation = await get_conversation_for_user(conversation_id, user_id)
    message = await _find_message(message_id, {"conversation_id": conversation_id})

    # The inbox's unread dot works whether or not receipts are on
    await db.conversations.update_one(
        {"_id": conversation["_id"]},
        {"$max": {f"read_at.{user_id}": message["created_at"]}},
    )

    other_id = (
        conversation["seller_id"]
        if user_id == conversation["buyer_id"]
        else conversation["buyer_id"]
    )
    await _record(room_key(conversation_id), user_id, other_id, message_id)