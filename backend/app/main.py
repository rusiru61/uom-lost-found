import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.db.database import db
from app.routes.auth import router as auth_router
from app.routes.items import router as items_router
from app.routes.claims import router as claims_router
from app.routes.comments import router as comments_router
from app.routes.admin import router as admin_router
from app.db.indexes import create_indexes
from contextlib import asynccontextmanager
from app.db.database import init_db, close_db

@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    if os.getenv("TESTING") != "true":
        await create_indexes()
    try:
        yield
    finally:
        close_db()

app = FastAPI(
    title="UoM Lost & Found",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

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