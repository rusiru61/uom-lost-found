from datetime import date
from enum import Enum

from pydantic import BaseModel, Field


class LoanStatus(str, Enum):
    REQUESTED = "requested"
    APPROVED = "approved"
    DECLINED = "declined"
    CANCELLED = "cancelled"


class LoanCreate(BaseModel):
    due_on: date
    message: str = Field(default="", max_length=500)


class LoanResponse(BaseModel):
    id: str
    borrower_id: str
    borrower_name: str | None = None
    status: LoanStatus
    due_on: str
    message: str
    created_at: str