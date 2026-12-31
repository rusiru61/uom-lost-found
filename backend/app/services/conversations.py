from datetime import UTC, datetime, timedelta

from bson import ObjectId
from fastapi import BackgroundTasks
from pymongo.errors import DuplicateKeyError

from app.db.database import db
from app.services.visibility import is_banned, is_hidden
from app.exceptions import BadRequestError, ForbiddenError, NotFoundError
from app.schemas.chat import MessageCreate
from app.schemas.listing import ListingStatus
from app.services import notifications
from app.services.listings import get_listing_or_404
from app.utils.chat_manager import chat_manager
from app.utils.messages import message_content
from app.utils.object_id import parse_object_id
from app.utils.pagination import build_page
from app.utils.time import as_utc, to_iso

# The other person is emailed only at the start of a burst of messages
EMAIL_QUIET_PERIOD = timedelta(minutes=30)
PREVIEW_LENGTH = 120


def room_key(conversation_id: str) -> str:
    return f"conv:{conversation_id}"


def _map_message(doc: dict) -> dict:
    return {
        "id": str(doc["_id"]),
        "conversation_id": doc["conversation_id"],
        "sender_id": doc["sender_id"],
        **message_content(doc),
        "created_at": to_iso(doc["created_at"]),
    }


def _is_unread(conversation: dict, user_id: str) -> bool:
    sender = conversation.get("last_message_sender")
    if sender in (None, user_id):
        return False

    read_at = (conversation.get("read_at") or {}).get(user_id)
    return read_at is None or as_utc(read_at) < as_utc(conversation["last_message_at"])


async def get_conversation_for_user(conversation_id: str, user_id: str) -> dict:
    """The conversation, or a 404 for anyone who isn't its buyer or seller."""
    doc = await db.conversations.find_one(
        {"_id": parse_object_id(conversation_id, "Conversation")}
    )

    if not doc or user_id not in (doc["buyer_id"], doc["seller_id"]):
        raise NotFoundError("Conversation not found")

    return doc


async def _build_responses(docs: list[dict], user_id: str) -> list[dict]:
    """Add listing and name details to a page of conversations, in two queries."""
    if not docs:
        return []

    listing_ids = [ObjectId(d["listing_id"]) for d in docs]
    other_ids = {
        ObjectId(d["seller_id"] if d["buyer_id"] == user_id else d["buyer_id"])
        for d in docs
    }

    listings = {
        str(listing["_id"]): listing
        async for listing in db.listings.find({"_id": {"$in": listing_ids}})
    }
    names = {
        str(user["_id"]): user["name"]
        async for user in db.users.find(
            {"_id": {"$in": list(other_ids)}}, projection={"name": 1}
        )
    }

    rows = []
    for doc in docs:
        role = "buyer" if doc["buyer_id"] == user_id else "seller"
        other_id = doc["seller_id"] if role == "buyer" else doc["buyer_id"]
        listing = listings.get(doc["listing_id"])

        rows.append(
            {
                "id": str(doc["_id"]),
                "role": role,
                "other_name": names.get(other_id),
                "listing": (
                    {
                        "id": str(listing["_id"]),
                        "title": listing["title"],
                        "price": listing["price"],
                        "image_url": listing.get("image_url"),
                        "status": listing["status"],
                    }
                    if listing
                    else None
                ),
                "last_message": {
                    "text": doc["last_message_text"],
                    "created_at": to_iso(doc["last_message_at"]),
                    "mine": doc["last_message_sender"] == user_id,
                },
                "unread": _is_unread(doc, user_id),
            }
        )

    return rows


async def _store_and_push(
    conversation: dict,
    sender_id: str,
    text: str,
    listing_title: str,
    background_tasks: BackgroundTasks,
) -> dict:
    conversation_id = str(conversation["_id"])
    other_id = (
        conversation["seller_id"]
        if sender_id == conversation["buyer_id"]
        else conversation["buyer_id"]
    )
    if await is_banned(other_id):
        raise ForbiddenError("This account is suspended.")
    room = room_key(conversation_id)
    now = datetime.now(UTC)

    other_online = await chat_manager.is_online(room, other_id)

    # Decide before inserting, so "recent" doesn't count this message
    recently_sent = await db.messages.find_one(
        {
            "conversation_id": conversation_id,
            "sender_id": sender_id,
            "created_at": {"$gte": now - EMAIL_QUIET_PERIOD},
        }
    )
    should_email = not other_online and not recently_sent

    doc = {
        "conversation_id": conversation_id,
        "sender_id": sender_id,
        "text": text,
        "created_at": now,
    }
    result = await db.messages.insert_one(doc)
    message = _map_message({**doc, "_id": result.inserted_id})

    changes = {
        "last_message_at": now,
        "last_message_sender": sender_id,
        "last_message_text": text[:PREVIEW_LENGTH],
        f"read_at.{sender_id}": now,
    }
    if other_online:
        # They have the chat open, so they're reading it right now
        changes[f"read_at.{other_id}"] = now

    await db.conversations.update_one({"_id": conversation["_id"]}, {"$set": changes})

    await chat_manager.broadcast(room, {"type": "message", "message": message})

    if should_email:
        background_tasks.add_task(
            notifications.notify_conversation_message,
            other_id,
            conversation_id,
            listing_title,
        )

    return message


async def start_conversation(
    listing_id: str,
    data: MessageCreate,
    user_id: str,
    background_tasks: BackgroundTasks,
) -> dict:
    listing = await get_listing_or_404(listing_id)

    if listing["seller_id"] == user_id:
        raise BadRequestError("You can't message yourself about your own listing.")

    conversation = await db.conversations.find_one(
        {"listing_id": listing_id, "buyer_id": user_id}
    )

    if not conversation:
        if is_hidden(listing):
            raise NotFoundError("Listing not found")
        if listing["status"] == ListingStatus.SOLD.value:
            raise BadRequestError("This listing has been sold.")

        now = datetime.now(UTC)
        doc = {
            "listing_id": listing_id,
            "buyer_id": user_id,
            "seller_id": listing["seller_id"],
            "created_at": now,
            "last_message_at": now,
            "last_message_sender": user_id,
            "last_message_text": data.text[:PREVIEW_LENGTH],
            "read_at": {user_id: now},
        }

        try:
            result = await db.conversations.insert_one(doc)
            conversation = {**doc, "_id": result.inserted_id}
        except DuplicateKeyError:
            # Two requests raced; use the one that won
            conversation = await db.conversations.find_one(
                {"listing_id": listing_id, "buyer_id": user_id}
            )

    message = await _store_and_push(
        conversation, user_id, data.text, listing["title"], background_tasks
    )

    return {"conversation_id": str(conversation["_id"]), "message": message}


async def send_message(
    conversation_id: str,
    data: MessageCreate,
    user_id: str,
    background_tasks: BackgroundTasks,
) -> dict:
    conversation = await get_conversation_for_user(conversation_id, user_id)

    listing = await db.listings.find_one(
        {"_id": ObjectId(conversation["listing_id"])}, projection={"title": 1}
    )
    title = listing["title"] if listing else "your listing"

    return await _store_and_push(
        conversation, user_id, data.text, title, background_tasks
    )


async def list_messages(
    conversation_id: str, user_id: str, *, before: str | None, limit: int
) -> dict:
    conversation = await get_conversation_for_user(conversation_id, user_id)

    query: dict = {"conversation_id": conversation_id}
    if before:
        query["_id"] = {"$lt": parse_object_id(before, "Message")}

    docs = (
        await db.messages.find(query)
        .sort("_id", -1)
        .limit(limit + 1)
        .to_list(length=limit + 1)
    )

    # Opening the chat (not scrolling back through history) counts as reading it
    if not before:
        await db.conversations.update_one(
            {"_id": conversation["_id"]},
            {"$set": {f"read_at.{user_id}": datetime.now(UTC)}},
        )

    has_more = len(docs) > limit
    docs = docs[:limit]
    docs.reverse()

    other_id = (
        conversation["seller_id"]
        if user_id == conversation["buyer_id"]
        else conversation["buyer_id"]
    )

    return {
        "messages": [_map_message(doc) for doc in docs],
        "has_more": has_more,
        "other_suspended": await is_banned(other_id),
    }


async def get_conversation(conversation_id: str, user_id: str) -> dict:
    conversation = await get_conversation_for_user(conversation_id, user_id)
    return (await _build_responses([conversation], user_id))[0]


async def list_conversations(user_id: str, *, page: int, page_size: int):
    query = {"$or": [{"buyer_id": user_id}, {"seller_id": user_id}]}
    total = await db.conversations.count_documents(query)

    docs = (
        await db.conversations.find(query)
        .sort("last_message_at", -1)
        .skip((page - 1) * page_size)
        .limit(page_size)
        .to_list(length=page_size)
    )

    return build_page(
        await _build_responses(docs, user_id),
        page=page,
        page_size=page_size,
        total=total,
    )


async def unread_count(user_id: str) -> dict:
    docs = await db.conversations.find(
        {
            "$or": [{"buyer_id": user_id}, {"seller_id": user_id}],
            "last_message_sender": {"$ne": user_id},
        },
        projection={"last_message_at": 1, "last_message_sender": 1, "read_at": 1},
    ).to_list(length=500)

    return {"count": sum(1 for doc in docs if _is_unread(doc, user_id))}


async def conversation_for_listing(listing_id: str, user_id: str) -> dict:
    """The buyer's existing conversation about this listing, if there is one."""
    await get_listing_or_404(listing_id)

    conversation = await db.conversations.find_one(
        {"listing_id": listing_id, "buyer_id": user_id}, projection={"_id": 1}
    )

    return {"conversation_id": str(conversation["_id"]) if conversation else None}