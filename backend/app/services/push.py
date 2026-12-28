import json
import logging
from datetime import UTC, datetime
from urllib.parse import urlsplit

from fastapi.concurrency import run_in_threadpool
from pywebpush import WebPushException, webpush

from app.config import vapid_settings
from app.db.database import db
from app.exceptions import BadRequestError, ServiceUnavailableError
from app.schemas.push import PushSubscriptionIn

logger = logging.getLogger(__name__)

MAX_DEVICES = 5
TTL_SECONDS = 3600
SEND_TIMEOUT_SECONDS = 10

# Only the browsers' own push services. The server sends a request to every stored
# address, so without this a stored address could point it at anything.
PUSH_HOSTS = (
    "fcm.googleapis.com",         # Chrome, Edge, Opera, Brave, Samsung Internet
    "push.services.mozilla.com",  # Firefox
    "push.apple.com",             # Safari and iPhone Home Screen apps
    "notify.windows.com",         # Windows notification service
)

UNAVAILABLE = "Notifications aren't available on this server."


def is_configured() -> bool:
    public, private, _ = vapid_settings()
    return bool(public and private)


def is_push_service(endpoint: str) -> bool:
    parts = urlsplit(endpoint)
    host = (parts.hostname or "").lower()

    return parts.scheme == "https" and any(
        host == known or host.endswith(f".{known}") for known in PUSH_HOSTS
    )


def config() -> dict:
    public, private, _ = vapid_settings()
    enabled = bool(public and private)

    return {"enabled": enabled, "public_key": public if enabled else None}


async def save_subscription(user_id: str, data: PushSubscriptionIn) -> dict:
    if not is_configured():
        raise ServiceUnavailableError(UNAVAILABLE)
    if not is_push_service(data.endpoint):
        raise BadRequestError("This browser's push service isn't supported.")

    # A browser address belongs to one person at a time; logging in as someone else
    # on the same device hands it over
    await db.push_subscriptions.update_one(
        {"endpoint": data.endpoint},
        {
            "$set": {
                "user_id": user_id,
                "p256dh": data.keys.p256dh,
                "auth": data.keys.auth,
                "created_at": datetime.now(UTC),
            }
        },
        upsert=True,
    )

    # Keep the newest few devices
    extra = (
        await db.push_subscriptions.find({"user_id": user_id}, projection={"_id": 1})
        .sort([("created_at", -1), ("_id", -1)])
        .skip(MAX_DEVICES)
        .to_list(length=50)
    )
    if extra:
        await db.push_subscriptions.delete_many({"_id": {"$in": [s["_id"] for s in extra]}})

    return {"message": "Notifications are on for this device"}


async def remove_subscription(user_id: str, endpoint: str) -> dict:
    # Only your own device can be removed; anything else is quietly ignored
    await db.push_subscriptions.delete_one({"endpoint": endpoint, "user_id": user_id})
    return {"message": "Notifications are off for this device"}


def _send(subscription: dict, payload: dict) -> None:
    _, private, subject = vapid_settings()

    webpush(
        subscription_info={
            "endpoint": subscription["endpoint"],
            "keys": {"p256dh": subscription["p256dh"], "auth": subscription["auth"]},
        },
        data=json.dumps(payload),
        vapid_private_key=private,
        vapid_claims={"sub": subject},  # a fresh dict: the library adds to it
        ttl=TTL_SECONDS,
        timeout=SEND_TIMEOUT_SECONDS,
    )


async def _send_to(user_id: str, payload: dict) -> int:
    """Send to each of the person's devices. Returns how many accepted it."""
    if not is_configured():
        return 0

    sent = 0
    async for subscription in db.push_subscriptions.find({"user_id": user_id}):
        try:
            await run_in_threadpool(_send, subscription, payload)
            sent += 1
        except WebPushException as error:
            status = getattr(error.response, "status_code", None)

            if status in (404, 410):
                # The browser says this device is gone for good
                await db.push_subscriptions.delete_one({"_id": subscription["_id"]})
            else:
                logger.warning("A push to one device failed (status %s)", status)
        except Exception:
            logger.exception("A push to one device failed unexpectedly")

    return sent


async def notify_user(user_id: str, title: str, body: str, url: str) -> None:
    """Never raises: it runs after the response has been sent."""
    try:
        await _send_to(user_id, {"title": title, "body": body, "url": url})
    except Exception:
        logger.exception("Couldn't send push notifications to user %s", user_id)


async def send_test(user_id: str) -> dict:
    if not is_configured():
        raise ServiceUnavailableError(UNAVAILABLE)

    devices = await _send_to(
        user_id,
        {
            "title": "Notifications are working",
            "body": "You'll hear from UoM Lost & Found here.",
            "url": "/",
        },
    )
    return {"devices": devices}