from enum import Enum
from typing import Annotated

from pydantic import BaseModel, Field, StringConstraints, model_validator

from app.schemas.item import Location

MAX_PRICE = 1_000_000


def _text(max_length: int):
    return Annotated[
        str,
        StringConstraints(strip_whitespace=True, min_length=1, max_length=max_length),
    ]


Title = _text(100)
Description = _text(2000)


class ListingCategory(str, Enum):
    BOOKS = "Books"
    CALCULATORS = "Calculators"
    ELECTRONICS = "Electronics"
    STATIONERY = "Stationery"
    HOSTEL = "Hostel items"
    CLOTHING = "Clothing"
    OTHER = "Other"


class ListingCondition(str, Enum):
    NEW = "new"
    LIKE_NEW = "like_new"
    GOOD = "good"
    FAIR = "fair"


class ListingStatus(str, Enum):
    ACTIVE = "active"
    SOLD = "sold"


class ListingKind(str, Enum):
    SALE = "sale"
    LEND = "lend"


class ListingSort(str, Enum):
    NEWEST = "newest"
    OLDEST = "oldest"
    PRICE_LOW = "price_low"
    PRICE_HIGH = "price_high"


class ListingCreate(BaseModel):
    title: Title
    description: Description
    category: ListingCategory
    condition: ListingCondition
    price: int = Field(ge=0, le=MAX_PRICE)  # 0 means free
    location: Location
    kind: ListingKind = ListingKind.SALE

    @model_validator(mode="after")
    def lending_is_free(self):
        if self.kind == ListingKind.LEND:
            self.price = 0
        return self


class ListingUpdate(ListingCreate):
    pass


class ListingStatusUpdate(BaseModel):
    status: ListingStatus


class ListingResponse(BaseModel):
    id: str
    title: str
    description: str
    category: ListingCategory
    condition: ListingCondition
    price: int
    location: Location
    status: ListingStatus
    image_url: str | None = None
    seller_id: str
    seller_name: str | None = None
    created_at: str
    hidden: bool = False
    kind: ListingKind = ListingKind.SALE
    lent_out: bool = False