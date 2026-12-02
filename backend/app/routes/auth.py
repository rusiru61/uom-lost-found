from fastapi import APIRouter, Request

from app.schemas.user import UserLogin, UserRegister
from app.services import auth as auth_service
from app.utils.rate_limit import limiter

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register")
@limiter.limit("20/hour")
async def register(request: Request, user: UserRegister):
    return await auth_service.register_user(user)


@router.post("/login")
@limiter.limit("10/minute")
async def login(request: Request, user: UserLogin):
    return await auth_service.login_user(user)