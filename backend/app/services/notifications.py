from datetime import date
import logging

from app.config import FRONTEND_URL
from app.config import archive_warning_days
from app.db.database import db
from app.utils.mail_templates import (
    chat_message_email,
    claim_approved_email,
    claim_received_email,
    claim_rejected_email,
    content_hidden_email,
    expiry_warning_email,
    loan_email,
    saved_search_match_email,
)
from app.utils.mailer import send_email
from app.utils.object_id import parse_object_id
from app.services import push

logger = logging.getLogger(__name__)


def _item_link(item_id: str) -> str:
    return f"{FRONTEND_URL}/items/{item_id}"


async def _notify(user_id: str, build) -> None:
    """Look up the user, respect their email preference, then send."""
    try:
        user = await db.users.find_one({"_id": parse_object_id(user_id, "User")})

        if (
            not user
            or user.get("banned")
            or not user.get("email_notifications", True)
        ):
            return

        subject, html, text = build(user["name"])
        await send_email(user["email"], subject, html, text)
    except Exception:
        logger.exception("Notification failed for user %s", user_id)


async def notify_claim_received(owner_id: str, item_id: str, item_title: str) -> None:
    await _notify(
        owner_id,
        lambda name: claim_received_email(name, item_title, _item_link(item_id)),
    )
    await push.notify_user(
        owner_id, "Someone claimed your item", item_title, f"/items/{item_id}"
    )


async def notify_claim_approved(claimant_id: str, item_id: str, item_title: str) -> None:
    await _notify(
        claimant_id,
        lambda name: claim_approved_email(name, item_title, _item_link(item_id)),
    )
    await push.notify_user(
        claimant_id, "Your claim was approved", item_title, f"/items/{item_id}"
    )


async def notify_claim_rejected(claimant_id: str, item_id: str, item_title: str) -> None:
    await _notify(
        claimant_id,
        lambda name: claim_rejected_email(name, item_title, _item_link(item_id)),
    )
    await push.notify_user(
        claimant_id, "Your claim was not approved", item_title, f"/items/{item_id}"
    )


async def notify_chat_message(recipient_id: str, item_id: str, item_title: str) -> None:
    await _notify(
        recipient_id,
        lambda name: chat_message_email(name, item_title, _item_link(item_id)),
    )
    await push.notify_user(
        recipient_id, "New message", f"About: {item_title}", f"/items/{item_id}"
    )


async def notify_conversation_message(
    recipient_id: str, conversation_id: str, listing_title: str
) -> None:
    await _notify(
        recipient_id,
        lambda name: chat_message_email(
            name, listing_title, f"{FRONTEND_URL}/messages/{conversation_id}"
        ),
    )
    await push.notify_user(
        recipient_id,
        "New message",
        f"About: {listing_title}",
        f"/messages/{conversation_id}",
    )


async def notify_saved_search_match(
    user_id: str, item_id: str, item_title: str, search_label: str
) -> None:
    await _notify(
        user_id,
        lambda name: saved_search_match_email(
            name, item_title, search_label, _item_link(item_id)
        ),
    )
    await push.notify_user(
        user_id, "New match for your saved search", item_title, f"/items/{item_id}"
    )


async def notify_content_hidden(target_type: str, target_id: str) -> None:
    """Tell the author, without saying who reported it or what they wrote."""
    collection = {"item": db.items, "listing": db.listings, "comment": db.comments}
    doc = await collection[target_type].find_one(
        {"_id": parse_object_id(target_id, "Content")}
    )
    if not doc:
        return

    if target_type == "item":
        owner_id, what, path = doc["created_by"], doc["title"], f"/items/{target_id}"
    elif target_type == "listing":
        owner_id, what, path = doc["seller_id"], doc["title"], f"/marketplace/{target_id}"
    else:
        owner_id, what, path = doc["user_id"], "your comment", f"/items/{doc['item_id']}"

    await _notify(
        owner_id,
        lambda name: content_hidden_email(name, what, f"{FRONTEND_URL}{path}"),
    )
    await push.notify_user(owner_id, "Hidden while we check it", what, path)


async def notify_expiry_warning(item: dict) -> None:
    path = f"/items/{item['_id']}"
    days = archive_warning_days()

    await _notify(
        item["created_by"],
        lambda name: expiry_warning_email(
            name, item["title"], days, f"{FRONTEND_URL}{path}"
        ),
    )
    await push.notify_user(
        item["created_by"], "Renew your post?", item["title"], path
    )


async def notify_loan(loan_id: str, actor_id: str, event: str | None = None) -> None:
    """Tell the other person. The borrower's message is never included."""
    loan = await db.loans.find_one({"_id": parse_object_id(loan_id, "Loan")})
    if not loan:
        return
    listing = await db.listings.find_one(
        {"_id": parse_object_id(loan["listing_id"], "Listing")}
    )
    if not listing:
        return

    to = loan["owner_id"] if actor_id == loan["borrower_id"] else loan["borrower_id"]
    headline = {
        "requested": "Someone wants to borrow",
        "approved": "You can borrow",
        "declined": "Request declined",
        "cancelled": "Loan cancelled",
        "handed_over": "Marked as handed over",
        "returned": "Return confirmed",
        "return_reported": "The borrower says it's returned",
        "due_moved": "New return date",
    }[event or loan["status"]]
    path = f"/marketplace/{loan['listing_id']}"
    due = f"{date.fromisoformat(loan['due_on']):%d %b %Y}"

    await _notify(
        to,
        lambda name: loan_email(
            name, headline, listing["title"], due, f"{FRONTEND_URL}{path}"
        ),
    )
    await push.notify_user(to, headline, listing["title"], path)


async def notify_loan_reminder(loan: dict, key: str) -> None:
    listing = await db.listings.find_one(
        {"_id": parse_object_id(loan["listing_id"], "Listing")}
    )
    if not listing:
        return

    headline = {"soon": "Due back soon", "today": "Due back today"}.get(key, "Overdue")
    path = f"/marketplace/{loan['listing_id']}"
    due = f"{date.fromisoformat(loan['due_on']):%d %b %Y}"

    await _notify(
        loan["borrower_id"],
        lambda name: loan_email(
            name, headline, listing["title"], due, f"{FRONTEND_URL}{path}"
        ),
    )
    await push.notify_user(
        loan["borrower_id"], headline, f"{listing['title']}, {due}", path
    )