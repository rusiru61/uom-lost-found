from enum import Enum

from pydantic import BaseModel


class ClaimStatus(str, Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"


class ClaimCreate(BaseModel):
    proof: str


class ClaimResponse(BaseModel):
    id: str
    item_id: str
    user_id: str
    proof: str
    status: ClaimStatus
    created_at: str