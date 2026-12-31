from typing import Annotated

from pydantic import BaseModel, StringConstraints


class BanRequest(BaseModel):
    # Shown to the banned person when they try to log in
    reason: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=3, max_length=200)
    ]


class AdminUser(BaseModel):
    id: str
    name: str
    email: str
    banned: bool = False
    ban_reason: str | None = None
    is_admin: bool = False
    created_at: str | None = None


class AdminAction(BaseModel):
    id: str
    action: str
    target_type: str
    target_id: str
    label: str | None = None
    reason: str | None = None
    admin_name: str | None = None
    created_at: str