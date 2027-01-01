import asyncio
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi.errors import RateLimitExceeded
from app.config import CORS_ORIGINS, REDIS_URL

from app.utils.chat_manager import chat_manager
from app.utils.scheduler import daily_task_loop
from app.utils.rate_limit import limiter
from app.db.database import close_db, db, init_db
from app.db.indexes import create_indexes
from app.exceptions import AppError
from app.routes.auth import router as auth_router
from app.routes.claims import router as claims_router
from app.routes.comments import router as comments_router
from app.routes.items import router as items_router
from app.routes.me import router as me_router
from app.routes.chat import router as chat_router
from app.routes.admin import router as admin_router
from app.routes.reports import router as reports_router
from app.routes.listings import router as listings_router
from app.routes.conversations import router as conversations_router
from app.routes.wake import router as wake_router
from app.routes.alerts import router as alerts_router
from app.routes.push import router as push_router
from app.routes.messages import router as messages_router
from app.routes.receipts import router as receipts_router
from app.routes.tasks import router as tasks_router
from app.routes.loans import router as loans_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    if os.getenv("TESTING") != "true" or os.getenv("CREATE_INDEXES") == "true":
        await create_indexes()
    await chat_manager.start(REDIS_URL)
    daily = None
    if os.getenv("TESTING") != "true" and os.getenv("DAILY_TASKS_IN_APP") != "false":
        daily = asyncio.create_task(daily_task_loop())
    try:
        yield
    finally:
        if daily:
            daily.cancel()
        await chat_manager.stop()
        close_db()


app = FastAPI(title="UoM Lost & Found", lifespan=lifespan)
app.state.limiter = limiter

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


@app.exception_handler(RateLimitExceeded)
async def handle_rate_limit(request: Request, exc: RateLimitExceeded):
    return JSONResponse(
        status_code=429,
        content={"detail": "Too many requests. Wait a minute and try again."},
    )


app.include_router(auth_router)
app.include_router(items_router)
app.include_router(claims_router)
app.include_router(comments_router)
app.include_router(me_router)
app.include_router(chat_router)
app.include_router(reports_router)
app.include_router(admin_router)
app.include_router(listings_router)
app.include_router(conversations_router)
app.include_router(wake_router)
app.include_router(alerts_router)
app.include_router(push_router)
app.include_router(messages_router)
app.include_router(receipts_router)
app.include_router(tasks_router)
app.include_router(loans_router)


@app.get("/")
def root():
    return {"message": "Welcome to UoM Lost & Found"}


@app.get("/health/db")
async def db_health():
    await db.command("ping")
    return {"database": "connected"}