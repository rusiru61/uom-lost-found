import io

from PIL import Image, ImageOps
from pillow_heif import register_heif_opener

register_heif_opener()

MAX_SIDE = 2400  # longest edge of a converted photo, in pixels

# The "brand" written at the start of a HEIC/HEIF file
HEIF_BRANDS = {
    b"heic", b"heix", b"heim", b"heis",
    b"hevc", b"hevx", b"hevm", b"hevs",
    b"mif1", b"msf1",
}


def is_heif(data: bytes) -> bool:
    """HEIC photos start with a 4-byte length, then 'ftyp', then a brand."""
    return len(data) >= 12 and data[4:8] == b"ftyp" and data[8:12] in HEIF_BRANDS


def heif_to_jpeg(data: bytes) -> bytes:
    """Turn a HEIC photo into an upright JPEG of at most MAX_SIDE pixels."""
    try:
        with Image.open(io.BytesIO(data)) as image:
            image = ImageOps.exif_transpose(image).convert("RGB")
            image.thumbnail((MAX_SIDE, MAX_SIDE))

            out = io.BytesIO()
            image.save(out, format="JPEG", quality=85, optimize=True)
            return out.getvalue()
    except Exception as error:
        # libheif and Pillow raise several different errors for damaged files
        raise ValueError("Unreadable photo") from error