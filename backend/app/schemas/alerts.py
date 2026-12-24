from typing import Annotated

from pydantic import BaseModel, StringConstraints, model_validator

from app.schemas.item import ItemStatus, Location

SearchText = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)
]
CategoryName = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=50)
]


class SavedSearchCreate(BaseModel):
    query: SearchText | None = None
    category: CategoryName | None = None
    location: Location | None = None
    status: ItemStatus | None = None

    @model_validator(mode="after")
    def check_criteria(self):
        if self.status == ItemStatus.RESOLVED:
            raise ValueError("Alerts cover lost and found items only.")
        if not any([self.query, self.category, self.location, self.status]):
            raise ValueError("Add a search word or at least one filter.")
        return self


class SavedSearchResponse(BaseModel):
    id: str
    label: str
    query: str | None = None
    category: str | None = None
    location: str | None = None
    status: str | None = None
    created_at: str


class AlertItem(BaseModel):
    id: str
    title: str
    status: str
    location: str
    image_url: str | None = None


class AlertResponse(BaseModel):
    id: str
    search_label: str
    created_at: str
    unread: bool
    # None when the item has been removed
    item: AlertItem | None = None