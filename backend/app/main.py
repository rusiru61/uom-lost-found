from fastapi import FastAPI

from app.db.database import db
from app.routes.auth import router as auth_router

app = FastAPI(
    title="UoM Lost & Found"
)

app.include_router(auth_router)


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