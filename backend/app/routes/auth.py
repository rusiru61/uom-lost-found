from fastapi import APIRouter

from app.schemas.user import UserLogin, UserRegister
from app.services import auth as auth_service

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register")
async def register(user: UserRegister):
    return await auth_service.register_user(user)


@router.post("/login")
async def login(user: UserLogin):
    return await auth_service.login_user(user)