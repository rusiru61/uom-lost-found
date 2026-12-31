from typing import Annotated

from pydantic import BaseModel, StringConstraints


class MessageCreate(BaseModel):
    text: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=1000)
    ]


class MessageResponse(BaseModel):
    id: str
    item_id: str
    sender_id: str
    text: str
    created_at: str
    removed: bool = False


class MessagePage(BaseModel):
    # Oldest first; `has_more` means older messages exist
    messages: list[MessageResponse]
    has_more: bool
    other_suspended: bool = False
    # The newest message the other person has seen, if receipts are on for both
    other_read_id: str | None = None


class ReadMark(BaseModel):
    message_id: str