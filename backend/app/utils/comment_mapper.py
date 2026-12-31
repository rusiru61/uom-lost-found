from app.schemas.comment import CommentResponse
from app.services.visibility import is_hidden


def map_comment(comment: dict) -> CommentResponse:
    return CommentResponse(
        id=str(comment["_id"]),
        item_id=comment["item_id"],
        user_id=comment["user_id"],
        message=comment["message"],
        created_at=comment["created_at"].isoformat(),
        hidden=is_hidden(comment),
    )