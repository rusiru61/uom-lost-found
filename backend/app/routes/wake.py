from urllib.parse import urlsplit

from fastapi import APIRouter, Query
from fastapi.responses import RedirectResponse

from app.config import CORS_ORIGINS

router = APIRouter(tags=["Wake"])


def _is_our_site(url: str) -> bool:
    """Only send people back to the sites we already trust for CORS."""
    parts = urlsplit(url)
    return f"{parts.scheme}://{parts.netloc}" in CORS_ORIGINS


@router.get("/wake")
async def wake(return_to: str | None = Query(default=None, alias="return")):
    """Where a visitor lands after waking a sleeping free host, then goes back."""
    if return_to and _is_our_site(return_to):
        return RedirectResponse(
            return_to, status_code=302, headers={"Cache-Control": "no-store"}
        )

    return {"status": "awake"}