from pydantic import BaseModel, Field


class PushKeys(BaseModel):
    p256dh: str = Field(min_length=20, max_length=200)
    auth: str = Field(min_length=10, max_length=100)


class PushSubscriptionIn(BaseModel):
    """What a browser's subscription.toJSON() produces (extra fields are ignored)."""

    endpoint: str = Field(min_length=10, max_length=2000)
    keys: PushKeys


class PushEndpoint(BaseModel):
    endpoint: str = Field(min_length=10, max_length=2000)


class PushConfig(BaseModel):
    enabled: bool
    public_key: str | None = None


class PushResult(BaseModel):
    devices: int