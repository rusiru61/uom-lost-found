"""Remove location and camera details from photos uploaded before the fix.

Run from the backend/ folder:
    python -m scripts.clean_photos           only lists what would change
    python -m scripts.clean_photos --apply   replaces those photos
"""

import asyncio
import io
import sys
from urllib.request import urlopen

import cloudinary.uploader
from PIL import Image

from app.db.database import close_db, db, init_db
from app.utils.cloudinary import delete_image, public_id
from app.utils.images import strip_metadata


async def main(apply: bool) -> None:
    init_db()
    found = 0
    try:
        for collection in (db.items, db.listings):
            query = {"image_url": {"$regex": "res.cloudinary.com"}}
            async for doc in collection.find(query, {"image_url": 1, "title": 1}):
                url = doc["image_url"]
                if not public_id(url):
                    continue
                data = urlopen(url, timeout=30).read()
                if not dict(Image.open(io.BytesIO(data)).getexif()):
                    continue

                found += 1
                print(f"Has hidden details: {doc.get('title')}")
                if apply:
                    result = cloudinary.uploader.upload(
                        strip_metadata(data), folder="uom-lost-found"
                    )
                    await collection.update_one(
                        {"_id": doc["_id"]},
                        {"$set": {"image_url": result["secure_url"]}},
                    )
                    await delete_image(url)

        print(f"{'Cleaned' if apply else 'Would clean'} {found} photos.")
    finally:
        close_db()


if __name__ == "__main__":
    asyncio.run(main("--apply" in sys.argv))