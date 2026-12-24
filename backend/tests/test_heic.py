import io

import pytest
from PIL import Image
from pillow_heif import register_heif_opener

import app.utils.cloudinary as uploads
from app.utils import images
from app.utils.images import heif_to_jpeg, is_heif
from tests.helpers import auth_headers, item_payload

register_heif_opener()

JPEG_START = b"\xff\xd8\xff"


def make_heic(width=64, height=48, color=(200, 30, 30)):
    buffer = io.BytesIO()
    Image.new("RGB", (width, height), color).save(buffer, format="HEIF")
    return buffer.getvalue()


def test_recognises_heic_by_its_content():
    assert is_heif(make_heic())
    assert not is_heif(JPEG_START + b"\x00" * 32)
    assert not is_heif(b"short")


def test_converts_heic_to_an_ordinary_jpeg():
    jpeg = heif_to_jpeg(make_heic(64, 48))

    assert jpeg.startswith(JPEG_START)
    assert Image.open(io.BytesIO(jpeg)).size == (64, 48)


def test_large_photos_are_scaled_down(monkeypatch):
    monkeypatch.setattr(images, "MAX_SIDE", 100)

    width, height = Image.open(io.BytesIO(heif_to_jpeg(make_heic(300, 200)))).size

    assert width == 100
    assert height in (66, 67)


def test_unreadable_heic_raises_a_clear_error():
    with pytest.raises(ValueError):
        heif_to_jpeg(make_heic()[:40])


@pytest.fixture
def captured(monkeypatch):
    """Stands in for Cloudinary and remembers what would have been uploaded."""
    seen = {}

    def fake_upload(data, **options):
        seen["data"] = data
        return {"secure_url": "https://res.cloudinary.com/demo/image/upload/v1/uom/photo.jpg"}

    monkeypatch.setattr(uploads.cloudinary.uploader, "upload", fake_upload)
    return seen


def make_item(client, headers):
    return client.post("/items", json=item_payload(), headers=headers).json()["item_id"]


def upload(client, headers, item_id, name, content_type, data):
    return client.patch(
        f"/items/{item_id}/image",
        files={"file": (name, data, content_type)},
        headers=headers,
    )


@pytest.mark.parametrize(
    "name,content_type",
    [
        ("photo.heic", "image/heic"),
        ("IMG_1.JPG", "image/jpeg"),
        ("photo", "application/octet-stream"),
    ],
)
def test_heic_upload_is_converted_whatever_it_is_called(client, captured, name, content_type):
    owner = auth_headers(client)
    item_id = make_item(client, owner)

    response = upload(client, owner, item_id, name, content_type, make_heic())

    assert response.status_code == 200
    assert response.json()["image_url"].endswith("photo.jpg")
    assert captured["data"].startswith(JPEG_START)


def test_unreadable_heic_upload_is_a_clean_400(client, captured):
    owner = auth_headers(client)
    item_id = make_item(client, owner)
    broken = b"\x00\x00\x00\x18ftypheic\x00\x00\x00\x00mif1heic" + b"junk" * 20

    response = upload(client, owner, item_id, "photo.heic", "image/heic", broken)

    assert response.status_code == 400
    assert response.json()["detail"] == "Couldn't read that photo. Try a JPEG or PNG instead."
    assert "data" not in captured