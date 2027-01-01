import logging
from datetime import UTC, datetime, timedelta

from bson import ObjectId
from pymongo.errors import DuplicateKeyError

from app.db.database import db
from app.services.visibility import VISIBLE
from app.exceptions import BadRequestError, NotFoundError
from app.schemas.alerts import SavedSearchCreate
from app.services import notifications
from app.utils.object_id import parse_object_id
from app.utils.pagination import build_page
from app.utils.time import to_iso

logger = logging.getLogger(__name__)

MAX_SAVED_SEARCHES = 10
MAX_ALERT_EMAILS_PER_DAY = 10
MAX_CANDIDATES = 1000


def _normalize(query: str | None) -> str | None:
    if not query:
        return None
    return " ".join(query.lower().split()) or None


def _label(doc: dict) -> str:
    parts = []
    if doc.get("query"):
        parts.append(f'"{doc["query"]}"')
    for key in ("category", "location", "status"):
        if doc.get(key):
            parts.append(doc[key])
    return " · ".join(parts)


def _map_search(doc: dict) -> dict:
    return {
        "id": str(doc["_id"]),
        "label": doc["label"],
        "query": doc.get("query"),
        "category": doc.get("category"),
        "location": doc.get("location"),
        "status": doc.get("status"),
        "created_at": to_iso(doc["created_at"]),
    }


async def create_saved_search(user_id: str, data: SavedSearchCreate) -> dict:
    if await db.saved_searches.count_documents({"user_id": user_id}) >= MAX_SAVED_SEARCHES:
        raise BadRequestError(
            f"You can save up to {MAX_SAVED_SEARCHES} searches. Delete one first."
        )

    doc = {
        "user_id": user_id,
        "query": _normalize(data.query),
        "category": data.category,
        "location": data.location.value if data.location else None,
        "status": data.status.value if data.status else None,
        "created_at": datetime.now(UTC),
    }
    doc["label"] = _label(doc)

    try:
        result = await db.saved_searches.insert_one(doc)
    except DuplicateKeyError:
        raise BadRequestError("You already saved this search.")

    return _map_search({**doc, "_id": result.inserted_id})


async def list_saved_searches(user_id: str) -> list[dict]:
    docs = (
        await db.saved_searches.find({"user_id": user_id})
        .sort("created_at", -1)
        .to_list(length=MAX_SAVED_SEARCHES + 5)
    )
    return [_map_search(doc) for doc in docs]


async def delete_saved_search(user_id: str, search_id: str) -> dict:
    result = await db.saved_searches.delete_one(
        {"_id": parse_object_id(search_id, "Saved search"), "user_id": user_id}
    )

    if result.deleted_count == 0:
        raise NotFoundError("Saved search not found")

    return {"message": "Search removed"}


def _matches_text(query: str | None, item: dict) -> bool:
    """Every search word must appear somewhere in the item's text, in any case."""
    if not query:
        return True

    text = f"{item['title']} {item['description']} {item['category']}".lower()
    return all(word in text for word in query.split())


async def _alert(user_id: str, search: dict, item: dict) -> None:
    now = datetime.now(UTC)
    item_id = str(item["_id"])

    try:
        await db.alerts.insert_one(
            {
                "user_id": user_id,
                "item_id": item_id,
                "search_id": str(search["_id"]),
                "search_label": search["label"],
                "created_at": now,
                "read_at": None,
                "emailed_at": None,
            }
        )
    except DuplicateKeyError:
        return

    sent_today = await db.alerts.count_documents(
        {"user_id": user_id, "emailed_at": {"$gte": now - timedelta(days=1)}}
    )
    if sent_today >= MAX_ALERT_EMAILS_PER_DAY:
        return

    await db.alerts.update_one(
        {"user_id": user_id, "item_id": item_id}, {"$set": {"emailed_at": now}}
    )
    await notifications.notify_saved_search_match(
        user_id, item_id, item["title"], search["label"]
    )


async def notify_matches(item: dict) -> None:
    """After a new item is posted: alert everyone whose saved search matches it."""
    try:
        if item["status"] == "resolved":
            return

        # The database narrows by the exact filters; the search words are checked here
        candidates = await db.saved_searches.find(
            {
                "user_id": {"$ne": item["created_by"]},
                "category": {"$in": [None, item["category"]]},
                "location": {"$in": [None, item["location"]]},
                "status": {"$in": [None, item["status"]]},
            }
        ).to_list(length=MAX_CANDIDATES)

        alerted: set[str] = set()
        for search in candidates:
            user_id = search["user_id"]

            if user_id in alerted or not _matches_text(search.get("query"), item):
                continue

            alerted.add(user_id)  # one alert per person per item
            await _alert(user_id, search, item)
    except Exception:
        # This runs after the response was sent, so it must never raise
        logger.exception("Matching saved searches failed for item %s", item.get("_id"))


async def list_alerts(user_id: str, *, page: int, page_size: int):
    query = {"user_id": user_id}
    total = await db.alerts.count_documents(query)

    docs = (
        await db.alerts.find(query)
        .sort([("created_at", -1), ("_id", -1)])
        .skip((page - 1) * page_size)
        .limit(page_size)
        .to_list(length=page_size)
    )

    # One query for every item on this page
    item_ids = [ObjectId(doc["item_id"]) for doc in docs]
    items = (
        {str(i["_id"]): i async for i in db.items.find({"_id": {"$in": item_ids}, "archived": {"$ne": True}, **VISIBLE})}
        if item_ids
        else {}
    )

    rows = []
    for doc in docs:
        item = items.get(doc["item_id"])
        rows.append(
            {
                "id": str(doc["_id"]),
                "search_label": doc["search_label"],
                "created_at": to_iso(doc["created_at"]),
                "unread": doc.get("read_at") is None,
                "item": (
                    {
                        "id": str(item["_id"]),
                        "title": item["title"],
                        "status": item["status"],
                        "location": item["location"],
                        "image_url": item.get("image_url"),
                    }
                    if item
                    else None
                ),
            }
        )

    return build_page(rows, page=page, page_size=page_size, total=total)


async def unread_count(user_id: str) -> dict:
    return {"count": await db.alerts.count_documents({"user_id": user_id, "read_at": None})}


async def mark_all_read(user_id: str) -> dict:
    result = await db.alerts.update_many(
        {"user_id": user_id, "read_at": None},
        {"$set": {"read_at": datetime.now(UTC)}},
    )
    return {"updated": result.modified_count}