from pydantic import BaseModel

from app.schemas.claim import ClaimResponse
from app.schemas.item import ItemResponse, ItemStatus


class MyItemResponse(ItemResponse):
    pending_claims: int = 0


class ItemSummary(BaseModel):
    id: str
    title: str
    status: ItemStatus
    location: str
    image_url: str | None = None


class MyClaimResponse(ClaimResponse):
    item: ItemSummary | None = None


class ActivitySummary(BaseModel):
    items: int
    claims_sent: int
    pending_to_review: int