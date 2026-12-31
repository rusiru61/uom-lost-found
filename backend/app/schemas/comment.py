from typing import Annotated

from pydantic import BaseModel, StringConstraints


class CommentCreate(BaseModel):
    message: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=1000)
    ]


class CommentResponse(BaseModel):
    id: str
    item_id: str
    user_id: str
    message: str
    created_at: str
    hidden: bool = False