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


def strip_metadata(data: bytes) -> bytes:
    """Save a JPEG, PNG or WebP again without EXIF, which can hold GPS location."""
    try:
        with Image.open(io.BytesIO(data)) as original:
            # Many phones write "MPO", which is a JPEG with extra pictures inside
            kind = "JPEG" if original.format == "MPO" else original.format
            if kind not in ("JPEG", "PNG", "WEBP"):
                raise ValueError("Unsupported photo")
            colours = original.info.get("icc_profile")
            # Turn it upright first, because the rotation is stored in the EXIF
            image = ImageOps.exif_transpose(original)
            image.info = {k: v for k, v in image.info.items() if k == "transparency"}

            options = {"icc_profile": colours} if colours else {}
            if kind != "PNG":
                options["quality"] = 90

            out = io.BytesIO()
            image.save(out, format=kind, **options)
            return out.getvalue()
    except Exception as error:
        raise ValueError("Unreadable photo") from error