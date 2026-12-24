from fastapi import APIRouter, Depends, Request

from app.schemas.user import (
    EmailRequest,
    PasswordReset,
    RefreshRequest,
    TokenRequest,
    UserLogin,
    UserRegister,
)
from app.services import auth as auth_service
from app.services import sessions as session_service
from app.utils.auth import get_current_user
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


@router.post("/refresh")
@limiter.limit("60/minute")
async def refresh(request: Request, data: RefreshRequest):
    return await session_service.refresh_session(data.refresh_token)


@router.post("/logout")
@limiter.limit("60/minute")
async def logout(request: Request, data: RefreshRequest):
    return await session_service.end_session(data.refresh_token)


@router.post("/logout-all")
async def logout_all(user_id: str = Depends(get_current_user)):
    await session_service.revoke_all(user_id)
    return {"message": "Logged out of all devices"}


@router.post("/verify-email")
@limiter.limit("20/hour")
async def verify_email(request: Request, data: TokenRequest):
    return await auth_service.verify_email(data.token)


@router.post("/resend-verification")
@limiter.limit("5/hour")
async def resend_verification(request: Request, data: EmailRequest):
    return await auth_service.resend_verification(data.email)


@router.post("/forgot-password")
@limiter.limit("5/hour")
async def forgot_password(request: Request, data: EmailRequest):
    return await auth_service.forgot_password(data.email)


@router.post("/check-reset-token")
@limiter.limit("30/hour")
async def check_reset_token(request: Request, data: TokenRequest):
    return await auth_service.check_reset_token(data.token)


@router.post("/reset-password")
@limiter.limit("20/hour")
async def reset_password(request: Request, data: PasswordReset):
    return await auth_service.reset_password(data)