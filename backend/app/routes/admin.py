from fastapi import APIRouter

from app.db.database import db

router = APIRouter(
    prefix="/admin",
    tags=["Admin"]
)


@router.get("/indexes")
async def list_indexes():
    return {
        "users": await db.users.index_information(),
        "items": await db.items.index_information(),
        "claims": await db.claims.index_information(),
        "comments": await db.comments.index_information(),
    }