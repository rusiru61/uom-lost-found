import re
from typing import Annotated

from pydantic import (
    BaseModel,
    EmailStr,
    Field,
    StringConstraints,
    field_validator,
)

Name = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)
]


class UserRegister(BaseModel):
    name: Name
    email: EmailStr
    # bcrypt only uses the first 72 characters
    password: str = Field(min_length=8, max_length=72)


class UserLogin(BaseModel):
    email: EmailStr
    password: str = Field(max_length=72)


class ProfileUpdate(BaseModel):
    name: Name
    phone: str | None = None
    email_notifications: bool | None = None
    read_receipts: bool | None = None

    @field_validator("phone")
    @classmethod
    def clean_phone(cls, value):
        if value is None:
            return None
        cleaned = re.sub(r"[\s\-().]", "", value)
        if not cleaned:
            return None
        if not re.fullmatch(r"\+?\d{9,15}", cleaned):
            raise ValueError("Enter a valid phone number")
        return cleaned


class ProfileResponse(BaseModel):
    id: str
    name: str
    email: str
    phone: str | None = None
    email_notifications: bool = True
    read_receipts: bool = True
    is_admin: bool = False


class EmailRequest(BaseModel):
    email: EmailStr


class TokenRequest(BaseModel):
    token: str = Field(min_length=10, max_length=200)


class PasswordReset(BaseModel):
    token: str = Field(min_length=10, max_length=200)
    password: str = Field(min_length=8, max_length=72)


class RefreshRequest(BaseModel):
    refresh_token: str = Field(min_length=20, max_length=200)


class AccountDelete(BaseModel):
    password: str