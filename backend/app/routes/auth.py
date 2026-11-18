from fastapi import APIRouter, HTTPException

from app.db.database import db
from app.schemas.user import (
    UserRegister,
    UserLogin,
)
from app.utils.security import (
    hash_password,
    verify_password,
    create_access_token,
)

router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)


@router.post("/register")
async def register(user: UserRegister):

    existing_user = await db.users.find_one(
        {"email": user.email}
    )

    if existing_user:
        raise HTTPException(
            status_code=400,
            detail="Email already registered"
        )

    new_user = {
        "name": user.name,
        "email": user.email,
        "password": hash_password(user.password)
    }

    await db.users.insert_one(new_user)

    return {
        "message": "User registered successfully"
    }


@router.post("/login")
async def login(user: UserLogin):

    existing_user = await db.users.find_one(
        {"email": user.email}
    )

    if not existing_user:
        raise HTTPException(
            status_code=401,
            detail="Invalid credentials",
        )

    if not verify_password(
        user.password,
        existing_user["password"]
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid credentials",
        )

    token = create_access_token(
        {"sub": str(existing_user["_id"])}
    )

    return {
        "access_token": token,
        "token_type": "bearer",
    }