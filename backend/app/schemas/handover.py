from typing import Literal

from pydantic import BaseModel


class ContactInfo(BaseModel):
    name: str
    phone: str | None = None


class HandoverResponse(BaseModel):
    # Your own side of the handover; `contact` is the other person
    your_role: Literal["owner", "claimant"]
    contact: ContactInfo