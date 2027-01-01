from app.schemas.item import ItemResponse
from app.services.visibility import is_hidden
from app.utils.expiry import archive_date
from app.utils.time import to_iso


def map_item(item: dict) -> ItemResponse:
    # Archiving only means something while an item is still open
    is_open = item["status"] != "resolved"
    archived = is_open and item.get("archived", False)
    due = archive_date(item) if is_open and not archived else None

    return ItemResponse(
        id=str(item["_id"]),
        title=item["title"],
        description=item["description"],
        category=item["category"],
        location=item["location"],
        status=item["status"],
        image_url=item.get("image_url"),
        verification_question=item.get("verification_question"),
        occurred_on=item.get("occurred_on"),
        created_by=item["created_by"],
        created_at=item["created_at"].isoformat(),
        hidden=is_hidden(item),
        archived=archived,
        archive_on=to_iso(due) if due else None,
    )