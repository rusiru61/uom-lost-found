from typing import Literal

from pydantic import BaseModel


class ConversationMessage(BaseModel):
    id: str
    conversation_id: str
    sender_id: str
    text: str
    created_at: str
    removed: bool = False


class ConversationMessagePage(BaseModel):
    # Oldest first; `has_more` means older messages exist
    messages: list[ConversationMessage]
    has_more: bool
    other_suspended: bool = False
    other_read_id: str | None = None


class ListingSummary(BaseModel):
    id: str
    title: str
    price: int
    image_url: str | None = None
    status: str


class LastMessage(BaseModel):
    text: str
    created_at: str
    mine: bool


class ConversationResponse(BaseModel):
    id: str
    role: Literal["buyer", "seller"]
    other_name: str | None = None
    # None when the listing has been removed
    listing: ListingSummary | None = None
    last_message: LastMessage
    unread: bool


class StartedConversation(BaseModel):
    conversation_id: str
    message: ConversationMessage


class ConversationRef(BaseModel):
    conversation_id: str | None = None


class UnreadCount(BaseModel):
    count: int