from enum import Enum
from typing import Annotated

from pydantic import BaseModel, Field, StringConstraints, field_validator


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
    # Public question that claimants must answer; the finder judges the answer
    verification_question: str | None = Field(default=None, max_length=200)

    @field_validator("verification_question")
    @classmethod
    def clean_question(cls, value):
        if value is None:
            return None
        value = value.strip()
        if not value:
            return None
        if len(value) < 5:
            raise ValueError("Verification question is too short")
        return value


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
    verification_question: str | None = None
    created_by: str
    created_at: str