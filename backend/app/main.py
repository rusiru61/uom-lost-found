from fastapi import FastAPI

from app.db.database import db
from app.routes.auth import router as auth_router
from app.routes.items import router as items_router
from app.routes.claims import router as claims_router
from app.routes.comments import router as comments_router
from app.routes.admin import router as admin_router
from app.db.indexes import create_indexes

app = FastAPI(
    title="UoM Lost & Found"
)


@app.on_event("startup")
async def startup():
    await create_indexes()


app.include_router(auth_router)
app.include_router(items_router)
app.include_router(claims_router)
app.include_router(comments_router)
app.include_router(admin_router)


@app.get("/")
def root():
    return {
        "message": "Welcome to UoM Lost & Found"
    }


@app.get("/health/db")
async def db_health():
    await db.command("ping")
    return {
        "database": "connected"
    }

@app.get("/debug/db")
async def debug_db():
    return {
        "db_name": db.name
    }


from fastapi import Depends
from app.utils.auth import get_current_user
@app.get("/me")
async def me(
    user_id: str = Depends(get_current_user)
):
    return {
        "user_id": user_id
    }