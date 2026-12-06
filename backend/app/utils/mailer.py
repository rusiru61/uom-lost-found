import logging
import os

import httpx

from app.config import BREVO_API_KEY, MAIL_FROM_EMAIL, MAIL_FROM_NAME

logger = logging.getLogger(__name__)

BREVO_URL = "https://api.brevo.com/v3/smtp/email"

# Filled instead of sending when TESTING=true
outbox: list[dict] = []


async def send_email(to: str, subject: str, html: str, text: str) -> bool:
    """Send one email. Never raises, so a mail outage can't break sign-up."""
    if os.getenv("TESTING") == "true":
        outbox.append({"to": to, "subject": subject, "text": text})
        return True

    if not BREVO_API_KEY or not MAIL_FROM_EMAIL:
        logger.warning("Email not configured. To: %s | %s\n%s", to, subject, text)
        return False

    try:
        async with httpx.AsyncClient(timeout=10) as client:
            response = await client.post(
                BREVO_URL,
                headers={"api-key": BREVO_API_KEY, "accept": "application/json"},
                json={
                    "sender": {"name": MAIL_FROM_NAME, "email": MAIL_FROM_EMAIL},
                    "to": [{"email": to}],
                    "subject": subject,
                    "htmlContent": html,
                    "textContent": text,
                },
            )
            response.raise_for_status()
        return True
    except Exception:
        logger.exception("Failed to send email to %s", to)
        return False