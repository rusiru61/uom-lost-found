from enum import Enum
from typing import Annotated

from pydantic import BaseModel, StringConstraints


def _text(max_length: int):
    return Annotated[
        str,
        StringConstraints(strip_whitespace=True, min_length=1, max_length=max_length),
    ]


Title = _text(100)
Description = _text(2000)
Category = _text(50)


class ItemStatus(str, Enum):
    LOST = "lost"
    FOUND = "found"
    RESOLVED = "resolved"


class Location(str, Enum):
    EOE = "EOE"
    E1 = "E1"
    E2 = "E2"
    LIBRARY = "Library"
    CANTEEN = "Canteen"
    HOSTEL = "Hostel"


class ItemSort(str, Enum):
    NEWEST = "newest"
    OLDEST = "oldest"


class ItemCreate(BaseModel):
    title: Title
    description: Description
    category: Category
    location: Location
    status: ItemStatus = ItemStatus.LOST


class ItemUpdate(BaseModel):
    title: Title
    description: Description
    category: Category
    location: Location
    status: ItemStatus


class ItemResponse(BaseModel):
    id: str
    title: str
    description: str
    category: str
    location: Location
    status: ItemStatus
    image_url: str | None = None
    created_by: str
    created_at: str