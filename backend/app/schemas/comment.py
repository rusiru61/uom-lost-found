from pydantic import BaseModel


class CommentCreate(BaseModel):
    message: str


class CommentResponse(BaseModel):
    id: str
    item_id: str
    user_id: str
    message: str
    created_at: str