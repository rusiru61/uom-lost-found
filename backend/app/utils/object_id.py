from bson import ObjectId
from bson.errors import InvalidId

from app.exceptions import NotFoundError


def parse_object_id(value: str, what: str = "Item") -> ObjectId:
    try:
        return ObjectId(value)
    except (InvalidId, TypeError):
        raise NotFoundError(f"{what} not found")