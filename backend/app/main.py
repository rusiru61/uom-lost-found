import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import CORS_ORIGINS
from app.db.database import close_db, db, init_db
from app.db.indexes import create_indexes
from app.exceptions import AppError
from app.routes.admin import router as admin_router
from app.routes.auth import router as auth_router
from app.routes.claims import router as claims_router
from app.routes.comments import router as comments_router
from app.routes.items import router as items_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    if os.getenv("TESTING") != "true":
        await create_indexes()
    try:
        yield
    finally:
        close_db()


app = FastAPI(title="UoM Lost & Found", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(AppError)
async def handle_app_error(request: Request, exc: AppError):
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail})


app.include_router(auth_router)
app.include_router(items_router)
app.include_router(claims_router)
app.include_router(comments_router)
app.include_router(admin_router)


@app.get("/")
def root():
    return {"message": "Welcome to UoM Lost & Found"}


@app.get("/health/db")
async def db_health():
    await db.command("ping")
    return {"database": "connected"}