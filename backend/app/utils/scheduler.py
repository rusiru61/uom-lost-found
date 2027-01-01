import asyncio
import logging

from app.services.archive import run_daily_if_due

logger = logging.getLogger(__name__)

FIRST_CHECK_SECONDS = 30
CHECK_EVERY_SECONDS = 3600


async def daily_task_loop() -> None:
    """Runs the daily job while the API is awake. A database lock limits it to once."""
    await asyncio.sleep(FIRST_CHECK_SECONDS)
    while True:
        try:
            await run_daily_if_due()
        except Exception:
            logger.exception("The daily tasks failed")
        await asyncio.sleep(CHECK_EVERY_SECONDS)