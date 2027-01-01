from datetime import UTC, datetime

from pymongo.errors import DuplicateKeyError

from app.config import FRONTEND_URL, allowed_email_domains, email_verification_required
from app.db.database import db
from app.exceptions import BadRequestError, ForbiddenError, UnauthorizedError
from app.schemas.user import PasswordReset, UserLogin, UserRegister
from app.services import email_tokens, sessions
from app.utils.mail_templates import reset_email, verification_email
from app.utils.mailer import send_email
from app.utils.object_id import parse_object_id
from app.utils.security import hash_password, verify_password
from app.utils.email_block import is_blocked


def _normalize_email(email: str) -> str:
    return email.strip().lower()


def _check_domain(email: str) -> None:
    allowed = allowed_email_domains()
    if not allowed:
        return

    domain = email.rsplit("@", 1)[-1]
    if not any(domain == d or domain.endswith(f".{d}") for d in allowed):
        raise BadRequestError("Use your university email address.")


def _registered(verification_required: bool) -> dict:
    return {
        "message": (
            "Account created. Check your email to verify it."
            if verification_required
            else "User registered successfully"
        ),
        "verification_required": verification_required,
    }


async def _send_verification(user: dict) -> None:
    token = await email_tokens.create_token(str(user["_id"]), email_tokens.VERIFY)
    link = f"{FRONTEND_URL}/verify-email?token={token}"
    subject, html, text = verification_email(user["name"], link)
    await send_email(user["email"], subject, html, text)


async def register_user(data: UserRegister) -> dict:
    email = _normalize_email(data.email)
    _check_domain(email)
    verify = email_verification_required()

    if await is_blocked(email):
        raise BadRequestError("This email can't be used to sign up.")

    existing = await db.users.find_one({"email": email})

    if existing:
        # Accounts created before verification existed count as verified
        if existing.get("email_verified", True):
            raise BadRequestError("Email already registered")

        # Nobody has proven they own this address yet, so a new sign-up may take it over
        await db.users.update_one(
            {"_id": existing["_id"]},
            {"$set": {"name": data.name, "password": hash_password(data.password)}},
        )
        await _send_verification({**existing, "name": data.name})
        return _registered(True)

    try:
        result = await db.users.insert_one(
            {
                "name": data.name,
                "email": email,
                "password": hash_password(data.password),
                "email_verified": not verify,
                "created_at": datetime.now(UTC),
            }
        )
    except DuplicateKeyError:
        raise BadRequestError("Email already registered")

    if verify:
        await _send_verification(
            {"_id": result.inserted_id, "name": data.name, "email": email}
        )

    return _registered(verify)


async def login_user(data: UserLogin) -> dict:
    user = await db.users.find_one({"email": _normalize_email(data.email)})

    if not user or not verify_password(data.password, user["password"]):
        raise UnauthorizedError("Invalid credentials")

    # Also after the password, so only the account's owner learns it's suspended
    if user.get("banned"):
        raise ForbiddenError(f"This account is suspended. Reason: {user['ban_reason']}")

    # Checked after the password, so strangers can't probe which emails are unverified
    if email_verification_required() and not user.get("email_verified", True):
        raise ForbiddenError("Verify your email first. Check your inbox for the link.")

    return await sessions.start_session(user)


async def verify_email(token: str) -> dict:
    user_id = await email_tokens.consume_token(token, email_tokens.VERIFY)

    await db.users.update_one(
        {"_id": parse_object_id(user_id, "User")},
        {"$set": {"email_verified": True}},
    )

    return {"message": "Email verified. You can log in now."}


async def resend_verification(email: str) -> dict:
    user = await db.users.find_one({"email": _normalize_email(email)})

    if user and not user.get("email_verified", True):
        await _send_verification(user)

    # Same answer whether or not the account exists
    return {"message": "If that account needs verifying, we've sent a new link."}


async def forgot_password(email: str) -> dict:
    user = await db.users.find_one({"email": _normalize_email(email)})

    if user:
        token = await email_tokens.create_token(str(user["_id"]), email_tokens.RESET)
        link = f"{FRONTEND_URL}/reset-password?token={token}"
        subject, html, text = reset_email(user["name"], link)
        await send_email(user["email"], subject, html, text)

    return {"message": "If an account exists for that email, we've sent a reset link."}


async def reset_password(data: PasswordReset) -> dict:
    user_id = await email_tokens.consume_token(data.token, email_tokens.RESET)

    # Following the emailed link also proves they control the inbox
    await db.users.update_one(
        {"_id": parse_object_id(user_id, "User")},
        {"$set": {"password": hash_password(data.password), "email_verified": True}},
    )
    await db.email_tokens.delete_many({"user_id": user_id})
    await sessions.revoke_all(user_id)

    return {"message": "Password updated. You can log in now."}


async def check_reset_token(token: str) -> dict:
    await email_tokens.peek_token(token, email_tokens.RESET)
    return {"valid": True}