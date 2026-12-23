"""Give older items a date: the day they were posted.

Run from the backend/ folder:   python -m scripts.backfill_dates
"""

import asyncio

from app.db.database import close_db, db, init_db


async def main() -> None:
    init_db()
    try:
        updated = 0
        async for item in db.items.find(
            {"occurred_on": {"$exists": False}}, projection={"created_at": 1}
        ):
            await db.items.update_one(
                {"_id": item["_id"]},
                {"$set": {"occurred_on": item["created_at"].date().isoformat()}},
            )
            updated += 1

        print(f"Gave a date to {updated} items.")
    finally:
        close_db()


if __name__ == "__main__":
    asyncio.run(main())