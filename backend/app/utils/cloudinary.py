import cloudinary
import cloudinary.uploader

from app.config import (
    CLOUDINARY_CLOUD_NAME,
    CLOUDINARY_API_KEY,
    CLOUDINARY_API_SECRET,
)

cloudinary.config(
    cloud_name=CLOUDINARY_CLOUD_NAME,
    api_key=CLOUDINARY_API_KEY,
    api_secret=CLOUDINARY_API_SECRET,
    secure=True
)


async def upload_image(file):
    result = cloudinary.uploader.upload(
        file.file,
        folder="uom-lost-found"
    )

    return result["secure_url"]