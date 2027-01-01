from datetime import date
from enum import Enum

from pydantic import BaseModel, Field


class LoanStatus(str, Enum):
    REQUESTED = "requested"
    APPROVED = "approved"
    DECLINED = "declined"
    CANCELLED = "cancelled"
    HANDED_OVER = "handed_over"
    RETURNED = "returned"


class LoanCreate(BaseModel):
    due_on: date
    message: str = Field(default="", max_length=500)


class DueDate(BaseModel):
    due_on: date


class LoanResponse(BaseModel):
    id: str
    borrower_id: str
    borrower_name: str | None = None
    status: LoanStatus
    due_on: str
    message: str
    created_at: str
    # The borrower says it's back, and the owner hasn't confirmed yet
    return_reported: bool = False


class MyLoan(BaseModel):
    id: str
    listing_id: str
    listing_title: str
    role: str  # "borrower" or "owner"
    status: LoanStatus
    due_on: str
    return_reported: bool = False