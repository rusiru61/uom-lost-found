import logging

import cloudinary
import cloudinary.uploader
from fastapi import UploadFile
from fastapi.concurrency import run_in_threadpool

from app.config import (
    CLOUDINARY_API_KEY,
    CLOUDINARY_API_SECRET,
    CLOUDINARY_CLOUD_NAME,
)
from app.exceptions import BadRequestError, UpstreamError
from app.utils.images import heif_to_jpeg, is_heif, strip_metadata

logger = logging.getLogger(__name__)

MAX_IMAGE_BYTES = 5 * 1024 * 1024

cloudinary.config(
    cloud_name=CLOUDINARY_CLOUD_NAME,
    api_key=CLOUDINARY_API_KEY,
    api_secret=CLOUDINARY_API_SECRET,
    secure=True,
)


def _is_supported_image(data: bytes) -> bool:
    """Check the file's own header bytes: JPEG, PNG, WebP or HEIC."""
    return (
        data.startswith(b"\xff\xd8\xff")
        or data.startswith(b"\x89PNG\r\n\x1a\n")
        or (data[:4] == b"RIFF" and data[8:12] == b"WEBP")
        or is_heif(data)
    )


def public_id(url: str) -> str | None:
    """"…/image/upload/v1/uom-lost-found/abc.jpg" -> "uom-lost-found/abc"."""
    if "res.cloudinary.com" not in url or "/upload/" not in url:
        return None
    path = url.split("/upload/", 1)[1]
    first, _, rest = path.partition("/")
    if rest and first.startswith("v") and first[1:].isdigit():
        path = rest
    return path.rsplit(".", 1)[0]


async def delete_image(url: str | None) -> None:
    """Best effort: a Cloudinary outage mustn't stop the post being deleted."""
    image_id = public_id(url) if url else None
    if not image_id:
        return
    try:
        await run_in_threadpool(
            lambda: cloudinary.uploader.destroy(image_id, invalidate=True)
        )
    except Exception:
        logger.exception("Couldn't delete the photo %s", url)


async def upload_image(file: UploadFile) -> str:
    # Read one byte past the limit so oversized files are detected cheaply
    data = await file.read(MAX_IMAGE_BYTES + 1)

    if len(data) > MAX_IMAGE_BYTES:
        raise BadRequestError("Image must be smaller than 5 MB.")

    if not _is_supported_image(data):
        raise BadRequestError("Use a JPEG, PNG, WebP or HEIC photo.")

    # Cloudinary keeps originals as uploaded, so hidden details are removed here
    try:
        convert = heif_to_jpeg if is_heif(data) else strip_metadata
        data = await run_in_threadpool(convert, data)
    except ValueError:
        raise BadRequestError("Couldn't read that photo. Try a JPEG or PNG instead.")

    try:
        result = await run_in_threadpool(
            lambda: cloudinary.uploader.upload(
                data,
                folder="uom-lost-found",
                resource_type="image",
            )
        )
    except Exception:
        logger.exception("Cloudinary upload failed")
        raise UpstreamError("Image upload failed. Try again.")

    return result["secure_url"]