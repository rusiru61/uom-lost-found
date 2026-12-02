from enum import Enum
from typing import Annotated

from pydantic import BaseModel, StringConstraints


class ClaimStatus(str, Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"


class ClaimCreate(BaseModel):
    proof: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=1000)
    ]
    answer: (
        Annotated[
            str,
            StringConstraints(strip_whitespace=True, min_length=1, max_length=500),
        ]
        | None
    ) = None


class ClaimResponse(BaseModel):
    id: str
    item_id: str
    user_id: str
    proof: str
    status: ClaimStatus
    created_at: str
    answer: str | None = None