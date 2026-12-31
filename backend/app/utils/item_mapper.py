from app.schemas.item import ItemResponse
from app.services.visibility import is_hidden


def map_item(item: dict) -> ItemResponse:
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
    )