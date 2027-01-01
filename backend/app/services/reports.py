from datetime import UTC, datetime

from bson import ObjectId
from fastapi import BackgroundTasks
from pymongo.errors import DuplicateKeyError

from app.db.database import db
from app.exceptions import BadRequestError, NotFoundError
from app.schemas.report import ReportCreate, ReportStatus, ReportTarget
from app.services import admin_log, auto_hide, notifications
from app.services import chat as chat_service
from app.services import conversations as conversation_service
from app.services.handover import get_participants
from app.services.items import get_item_or_404
from app.utils.chat_manager import chat_manager
from app.utils.messages import REMOVED_TEXT
from app.utils.object_id import parse_object_id
from app.utils.pagination import build_page
from app.utils.time import to_iso
from app.services.listings import get_listing_or_404


async def _save_report(
    target_type: ReportTarget,
    target_id: str,
    item_id: str,
    reporter_id: str,
    data: ReportCreate,
    background_tasks: BackgroundTasks,
    extra: dict | None = None,
) -> dict:
    try:
        await db.reports.insert_one(
            {
                "target_type": target_type.value,
                "target_id": target_id,
                "item_id": item_id,
                "reporter_id": reporter_id,
                "reason": data.reason.value,
                "details": data.details or None,
                "status": ReportStatus.OPEN.value,
                "created_at": datetime.now(UTC),
                **(extra or {}),
            }
        )
    except DuplicateKeyError:
        raise BadRequestError("You already reported this.")

    if await auto_hide.hide_if_reported_enough(target_type.value, target_id):
        background_tasks.add_task(
            notifications.notify_content_hidden, target_type.value, target_id
        )

    return {"message": "Thanks, your report was sent."}


async def report_item(item_id: str, reporter_id: str, data: ReportCreate, background_tasks: BackgroundTasks) -> dict:
    item = await get_item_or_404(item_id)

    if item["created_by"] == reporter_id:
        raise BadRequestError("You can't report your own item.")

    return await _save_report(ReportTarget.ITEM, item_id, item_id, reporter_id, data, background_tasks)


async def report_comment(
    item_id: str, comment_id: str, reporter_id: str, data: ReportCreate, background_tasks: BackgroundTasks
) -> dict:
    await get_item_or_404(item_id)

    comment = await db.comments.find_one(
        {"_id": parse_object_id(comment_id, "Comment"), "item_id": item_id}
    )
    if not comment:
        raise NotFoundError("Comment not found")

    if comment["user_id"] == reporter_id:
        raise BadRequestError("You can't report your own comment.")

    return await _save_report(
        ReportTarget.COMMENT, comment_id, item_id, reporter_id, data, background_tasks
    )


async def report_listing(listing_id: str, reporter_id: str, data: ReportCreate, background_tasks: BackgroundTasks) -> dict:
    listing = await get_listing_or_404(listing_id)

    if listing["seller_id"] == reporter_id:
        raise BadRequestError("You can't report your own listing.")

    # `item_id` holds the parent record's id for every kind of report
    return await _save_report(
        ReportTarget.LISTING, listing_id, listing_id, reporter_id, data, background_tasks
    )


async def report_message(
    message_id: str,
    reporter_id: str,
    data: ReportCreate,
    background_tasks: BackgroundTasks,
) -> dict:
    message = await db.messages.find_one(
        {"_id": parse_object_id(message_id, "Message")}
    )
    if not message:
        raise NotFoundError("Message not found")

    # Only the two people in the chat may report what was said in it
    if "conversation_id" in message:
        parent_id = message["conversation_id"]
        await conversation_service.get_conversation_for_user(parent_id, reporter_id)
    else:
        parent_id = message["item_id"]
        await get_participants(parent_id, reporter_id)

    if message["sender_id"] == reporter_id:
        raise BadRequestError("You can't report your own message.")
    if message.get("removed"):
        raise BadRequestError("This message was already removed.")

    # Keep a copy, so the admin sees it even if the chat is deleted
    return await _save_report(
        ReportTarget.MESSAGE,
        message_id,
        parent_id,
        reporter_id,
        data,
        background_tasks,
        extra={"snapshot": message["text"], "sender_id": message["sender_id"]},
    )


async def remove_message(message_id: str, admin_id: str) -> dict:
    message = await db.messages.find_one(
        {"_id": parse_object_id(message_id, "Message")}
    )
    if not message:
        raise NotFoundError("Message not found")

    result = await db.messages.update_one(
        {"_id": message["_id"], "removed": {"$ne": True}},
        {"$set": {"removed": True, "text": ""}},
    )
    # A deleted account's messages are already blank, but their reports still
    # need closing
    open_report = {
        "target_type": ReportTarget.MESSAGE.value,
        "target_id": message_id,
        "status": ReportStatus.OPEN.value,
    }
    if not result.modified_count and not await db.reports.find_one(open_report):
        raise BadRequestError("This message was already removed.")

    # The inbox shows the latest message, so clear it there too
    if "conversation_id" in message:
        await db.conversations.update_one(
            {
                "_id": ObjectId(message["conversation_id"]),
                "last_message_at": message["created_at"],
            },
            {"$set": {"last_message_text": REMOVED_TEXT}},
        )

    await db.reports.update_many(
        {
            "target_type": ReportTarget.MESSAGE.value,
            "target_id": message_id,
            "status": ReportStatus.OPEN.value,
        },
        {"$set": {"status": ReportStatus.ACTIONED.value}},
    )
    await admin_log.record(
        admin_id,
        "remove_message",
        "message",
        message_id,
        owner_id=message["sender_id"],
    )

    # Open chats swap the message by its id
    removed = {**message, "removed": True, "text": ""}
    if "conversation_id" in message:
        room = conversation_service.room_key(message["conversation_id"])
        mapped = conversation_service._map_message(removed)
    else:
        room = message["item_id"]
        mapped = chat_service._map_message(removed)
    await chat_manager.broadcast(room, {"type": "message", "message": mapped})

    return {"message": "Message removed"}


async def list_reports(status: ReportStatus, *, page: int, page_size: int):
    query = {"status": status.value}
    total = await db.reports.count_documents(query)

    docs = (
        await db.reports.find(query)
        .sort("created_at", -1)
        .skip((page - 1) * page_size)
        .limit(page_size)
        .to_list(length=page_size)
    )

    # Look up everything this page needs in three queries, not one per row
    item_ids = [ObjectId(d["target_id"]) for d in docs if d["target_type"] == "item"]
    comment_ids = [
        ObjectId(d["target_id"]) for d in docs if d["target_type"] == "comment"
    ]
    listing_ids = [
        ObjectId(d["target_id"]) for d in docs if d["target_type"] == "listing"
    ]
    reporter_ids = list({ObjectId(d["reporter_id"]) for d in docs})

    items = (
        {str(i["_id"]): i async for i in db.items.find({"_id": {"$in": item_ids}})}
        if item_ids
        else {}
    )
    comments = (
        {
            str(c["_id"]): c
            async for c in db.comments.find({"_id": {"$in": comment_ids}})
        }
        if comment_ids
        else {}
    )
    reporters = (
        {str(u["_id"]): u async for u in db.users.find({"_id": {"$in": reporter_ids}})}
        if reporter_ids
        else {}
    )

    listings = (
        {
            str(listing["_id"]): listing
            async for listing in db.listings.find({"_id": {"$in": listing_ids}})
        }
        if listing_ids
        else {}
    )

    rows = []
    for doc in docs:
        target = None

        if doc["target_type"] == ReportTarget.ITEM.value:
            item = items.get(doc["target_id"])
            if item:
                target = {
                    "title": item["title"],
                    "image_url": item.get("image_url"),
                    "item_status": item["status"],
                    "owner_id": item["created_by"],
                    "hidden": item.get("hidden", False),
                }
        elif doc["target_type"] == ReportTarget.LISTING.value:
            listing = listings.get(doc["target_id"])
            if listing:
                target = {
                    "title": listing["title"],
                    "image_url": listing.get("image_url"),
                    "item_status": listing["status"],
                    "owner_id": listing["seller_id"],
                    "hidden": listing.get("hidden", False),
                }
        elif doc["target_type"] == ReportTarget.MESSAGE.value:
            target = {
                "text": doc.get("snapshot", "Message erased"),
                "owner_id": doc["sender_id"],
            }
        else:
            comment = comments.get(doc["target_id"])
            if comment:
                target = {
                    "text": comment["message"],
                    "owner_id": comment["user_id"],
                    "hidden": comment.get("hidden", False),
                }

        reporter = reporters.get(doc["reporter_id"])

        rows.append(
            {
                "id": str(doc["_id"]),
                "target_type": doc["target_type"],
                "target_id": doc["target_id"],
                "item_id": doc["item_id"],
                "reason": doc["reason"],
                "details": doc.get("details"),
                "status": doc["status"],
                "created_at": to_iso(doc["created_at"]),
                "reporter_name": reporter["name"] if reporter else None,
                "target": target,
            }
        )

    return build_page(rows, page=page, page_size=page_size, total=total)


async def dismiss_report(report_id: str, admin_id: str) -> dict:
    report = await db.reports.find_one({"_id": parse_object_id(report_id, "Report")})

    if not report:
        raise NotFoundError("Report not found")
    # The status condition lets only one of two admins handle a report
    result = await db.reports.update_one(
        {"_id": report["_id"], "status": ReportStatus.OPEN.value},
        {"$set": {"status": ReportStatus.DISMISSED.value}},
    )
    if not result.modified_count:
        raise BadRequestError("This report was already handled.")

    await admin_log.record(admin_id, "dismiss_report", "report", report_id)

    return {"message": "Report dismissed"}


async def remove_comment(comment_id: str, admin_id: str) -> dict:
    comment = await db.comments.find_one(
        {"_id": parse_object_id(comment_id, "Comment")}
    )
    if not comment:
        raise NotFoundError("Comment not found")

    await db.comments.delete_one({"_id": comment["_id"]})
    await db.reports.update_many(
        {
            "target_type": ReportTarget.COMMENT.value,
            "target_id": comment_id,
            "status": ReportStatus.OPEN.value,
        },
        {"$set": {"status": ReportStatus.ACTIONED.value}},
    )
    # No label: the log shouldn't keep a copy of what was removed
    await admin_log.record(
        admin_id, "remove_comment", "comment", comment_id, owner_id=comment["user_id"]
    )

    return {"message": "Comment removed"}