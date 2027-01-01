"""Borrowing. "open" loans are still going on; an "active" one holds the item."""

from datetime import UTC, date, datetime, timedelta

from bson import ObjectId
from fastapi import BackgroundTasks
from pymongo.errors import DuplicateKeyError

from app.db.database import db
from app.exceptions import BadRequestError, ForbiddenError, NotFoundError
from app.schemas.listing import ListingKind
from app.schemas.loan import LoanCreate, LoanStatus
from app.services import notifications
from app.services.listings import get_listing_or_404
from app.services.visibility import ensure_listing_visible, is_banned, is_hidden
from app.utils.object_id import parse_object_id
from app.utils.time import to_iso

MAX_LOAN_DAYS = 30


def _today() -> date:
    return datetime.now(UTC).date()


def _check_due(due_on: date) -> None:
    # One spare day, because the visitor's local date can be ahead of UTC
    latest = _today() + timedelta(days=MAX_LOAN_DAYS + 1)
    if not _today() <= due_on <= latest:
        raise BadRequestError(f"Pick a return date within {MAX_LOAN_DAYS} days.")


async def request_loan(
    listing_id: str,
    data: LoanCreate,
    user_id: str,
    background_tasks: BackgroundTasks,
) -> dict:
    listing = await get_listing_or_404(listing_id)

    if listing.get("kind") != ListingKind.LEND.value:
        raise BadRequestError("This listing isn't for lending.")
    if listing["seller_id"] == user_id:
        raise BadRequestError("You can't borrow your own item.")
    if is_hidden(listing):
        raise NotFoundError("Listing not found")
    if listing.get("lent_out"):
        raise BadRequestError("It's lent out right now.")

    _check_due(data.due_on)

    try:
        result = await db.loans.insert_one(
            {
                "listing_id": listing_id,
                "owner_id": listing["seller_id"],
                "borrower_id": user_id,
                "due_on": data.due_on.isoformat(),
                "message": data.message.strip(),
                "status": LoanStatus.REQUESTED.value,
                "open": True,
                "created_at": datetime.now(UTC),
            }
        )
    except DuplicateKeyError:
        raise BadRequestError("You've already asked to borrow this.")

    loan_id = str(result.inserted_id)
    background_tasks.add_task(notifications.notify_loan, loan_id, user_id)
    return {"message": "Request sent", "loan_id": loan_id}


async def list_loans(listing_id: str, user_id: str) -> list[dict]:
    """The owner sees open requests. Anyone else sees only their latest one."""
    listing = await get_listing_or_404(listing_id)
    owner = listing["seller_id"] == user_id

    if owner:
        query = {"listing_id": listing_id, "open": True}
        limit = 50
    else:
        await ensure_listing_visible(listing, user_id)
        query = {"listing_id": listing_id, "borrower_id": user_id}
        limit = 1

    docs = await db.loans.find(query).sort("_id", -1).to_list(length=limit)
    names = {
        str(u["_id"]): u["name"]
        async for u in db.users.find(
            {"_id": {"$in": [ObjectId(d["borrower_id"]) for d in docs]}}, {"name": 1}
        )
    }
    return [
        {
            "id": str(d["_id"]),
            "borrower_id": d["borrower_id"],
            "borrower_name": names.get(d["borrower_id"]),
            "status": d["status"],
            "due_on": d["due_on"],
            "message": d["message"],
            "created_at": to_iso(d["created_at"]),
            "return_reported": bool(d.get("return_reported_at")),
        }
        for d in docs
    ]


async def _get_loan(loan_id: str, user_id: str) -> dict:
    loan = await db.loans.find_one({"_id": parse_object_id(loan_id, "Loan")})
    # Outsiders are told it doesn't exist
    if not loan or user_id not in (loan["owner_id"], loan["borrower_id"]):
        raise NotFoundError("Loan not found")
    return loan


async def _set_lent_out(listing_id: str, value: bool) -> None:
    await db.listings.update_one(
        {"_id": ObjectId(listing_id)}, {"$set": {"lent_out": value}}
    )


async def approve(
    loan_id: str, user_id: str, background_tasks: BackgroundTasks
) -> dict:
    loan = await _get_loan(loan_id, user_id)

    if loan["owner_id"] != user_id:
        raise ForbiddenError("Only the owner can approve a request.")
    if await is_banned(loan["borrower_id"]):
        raise BadRequestError("This account is suspended.")
    if loan["due_on"] < _today().isoformat():
        raise BadRequestError("The return date has passed. Ask them to send a new one.")

    try:
        result = await db.loans.update_one(
            {"_id": loan["_id"], "status": LoanStatus.REQUESTED.value},
            {"$set": {"status": LoanStatus.APPROVED.value, "active": True}},
        )
    except DuplicateKeyError:
        raise BadRequestError("It's already lent to someone else.")
    if not result.modified_count:
        raise BadRequestError("This request is no longer waiting.")

    await _set_lent_out(loan["listing_id"], True)
    background_tasks.add_task(notifications.notify_loan, loan_id, user_id)
    return {"message": "Approved"}


async def decline(
    loan_id: str, user_id: str, background_tasks: BackgroundTasks
) -> dict:
    loan = await _get_loan(loan_id, user_id)

    if loan["owner_id"] != user_id:
        raise ForbiddenError("Only the owner can decline a request.")

    result = await db.loans.update_one(
        {"_id": loan["_id"], "status": LoanStatus.REQUESTED.value},
        {"$set": {"status": LoanStatus.DECLINED.value}, "$unset": {"open": ""}},
    )
    if not result.modified_count:
        raise BadRequestError("This request is no longer waiting.")

    background_tasks.add_task(notifications.notify_loan, loan_id, user_id)
    return {"message": "Declined"}


async def cancel(
    loan_id: str, user_id: str, background_tasks: BackgroundTasks
) -> dict:
    """The borrower can withdraw; the owner can only cancel what they approved."""
    loan = await _get_loan(loan_id, user_id)

    allowed = [LoanStatus.APPROVED.value]
    if loan["borrower_id"] == user_id:
        allowed.append(LoanStatus.REQUESTED.value)

    before = await db.loans.find_one_and_update(
        {"_id": loan["_id"], "status": {"$in": allowed}},
        {
            "$set": {"status": LoanStatus.CANCELLED.value},
            "$unset": {"open": "", "active": ""},
        },
    )
    if not before:
        raise BadRequestError("This can't be cancelled.")

    if before["status"] == LoanStatus.APPROVED.value:
        await _set_lent_out(loan["listing_id"], False)
    background_tasks.add_task(notifications.notify_loan, loan_id, user_id)
    return {"message": "Cancelled"}


async def _owner_loan(loan_id: str, user_id: str) -> dict:
    loan = await _get_loan(loan_id, user_id)
    if loan["owner_id"] != user_id:
        raise ForbiddenError("Only the owner can do this.")
    return loan


async def hand_over(
    loan_id: str, user_id: str, background_tasks: BackgroundTasks
) -> dict:
    loan = await _owner_loan(loan_id, user_id)

    result = await db.loans.update_one(
        {"_id": loan["_id"], "status": LoanStatus.APPROVED.value},
        {"$set": {"status": LoanStatus.HANDED_OVER.value}},
    )
    if not result.modified_count:
        raise BadRequestError("Only an approved loan can be handed over.")

    background_tasks.add_task(notifications.notify_loan, loan_id, user_id)
    return {"message": "Handed over"}


async def report_return(
    loan_id: str, user_id: str, background_tasks: BackgroundTasks
) -> dict:
    loan = await _get_loan(loan_id, user_id)
    if loan["borrower_id"] != user_id:
        raise ForbiddenError("Only the borrower can say it's been returned.")

    result = await db.loans.update_one(
        {
            "_id": loan["_id"],
            "status": LoanStatus.HANDED_OVER.value,
            "return_reported_at": {"$exists": False},
        },
        {"$set": {"return_reported_at": datetime.now(UTC)}},
    )
    if not result.modified_count:
        raise BadRequestError("There's nothing to report for this loan.")

    background_tasks.add_task(
        notifications.notify_loan, loan_id, user_id, "return_reported"
    )
    return {"message": "The owner has been told"}


async def confirm_return(
    loan_id: str, user_id: str, background_tasks: BackgroundTasks
) -> dict:
    loan = await _owner_loan(loan_id, user_id)

    result = await db.loans.update_one(
        {"_id": loan["_id"], "status": LoanStatus.HANDED_OVER.value},
        {
            "$set": {"status": LoanStatus.RETURNED.value},
            "$unset": {"open": "", "active": ""},
        },
    )
    if not result.modified_count:
        raise BadRequestError("This isn't out on loan.")

    await _set_lent_out(loan["listing_id"], False)
    background_tasks.add_task(notifications.notify_loan, loan_id, user_id)
    return {"message": "Return confirmed"}


async def move_due_date(
    loan_id: str, due_on: date, user_id: str, background_tasks: BackgroundTasks
) -> dict:
    loan = await _owner_loan(loan_id, user_id)
    _check_due(due_on)

    result = await db.loans.update_one(
        {"_id": loan["_id"], "active": True},
        # A new date means the reminders start over
        {"$set": {"due_on": due_on.isoformat()}, "$unset": {"reminders": ""}},
    )
    if not result.matched_count:
        raise BadRequestError("This loan can't be changed.")

    background_tasks.add_task(
        notifications.notify_loan, loan_id, user_id, "due_moved"
    )
    return {"message": "Return date updated"}


async def my_loans(user_id: str) -> list[dict]:
    """Everything still going on, whether I'm borrowing or lending."""
    docs = (
        await db.loans.find(
            {"open": True, "$or": [{"borrower_id": user_id}, {"owner_id": user_id}]}
        )
        .sort("due_on", 1)
        .to_list(length=100)
    )
    titles = {
        str(listing["_id"]): listing["title"]
        async for listing in db.listings.find(
            {"_id": {"$in": [ObjectId(d["listing_id"]) for d in docs]}}, {"title": 1}
        )
    }
    return [
        {
            "id": str(d["_id"]),
            "listing_id": d["listing_id"],
            "listing_title": titles.get(d["listing_id"], "Removed listing"),
            "role": "borrower" if d["borrower_id"] == user_id else "owner",
            "status": d["status"],
            "due_on": d["due_on"],
            "return_reported": bool(d.get("return_reported_at")),
        }
        for d in docs
    ]