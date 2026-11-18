from fastapi import FastAPI

from app.db.database import db

app = FastAPI(title="UoM Lost & Found")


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