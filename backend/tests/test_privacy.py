import io

from PIL import Image

from app.utils.images import strip_metadata
from tests.helpers import listing_payload
from tests.test_bans import make_account
from tests.test_chat import setup_chat

GPS_TAG, ORIENTATION_TAG = 0x8825, 0x0112


def photo_with_exif():
    exif = Image.Exif()
    exif[ORIENTATION_TAG] = 6  # taken sideways
    exif[GPS_TAG] = {1: "N", 2: (6.0, 47.0, 0.0)}
    out = io.BytesIO()
    Image.new("RGB", (40, 20), (200, 30, 30)).save(out, format="JPEG", exif=exif)
    return out.getvalue()


def export(client, headers):
    return client.get("/me/export", headers=headers)


def test_location_is_removed_from_photos_and_they_stay_upright():
    clean = Image.open(io.BytesIO(strip_metadata(photo_with_exif())))

    assert dict(clean.getexif()) == {}
    assert clean.size == (20, 40)


def test_export_needs_a_login(client):
    assert client.get("/me/export").status_code in (401, 403)


def test_export_holds_my_things_but_no_secrets(client):
    user = make_account(client)
    client.post("/listings", json=listing_payload(), headers=user["headers"])

    data = export(client, user["headers"]).json()

    assert data["profile"]["email"] == user["email"]
    assert "password" not in data["profile"]
    assert len(data["listings"]) == 1
    assert data["logins"] and "token_hash" not in data["logins"][0]


def test_export_leaves_out_other_peoples_words(client):
    chat = setup_chat(client)
    path = f"/items/{chat['item_id']}/chat"
    client.post(path, json={"text": "From the owner"}, headers=chat["owner"])
    client.post(path, json={"text": "From the claimant"}, headers=chat["claimant"])

    owner = export(client, chat["owner"])
    claimant = export(client, chat["claimant"]).json()

    assert [m["text"] for m in owner.json()["messages_you_sent"]] == ["From the owner"]
    assert "From the claimant" not in owner.text
    # The claimant's proof is theirs, not the owner's
    assert claimant["claims"][0]["proof"] not in owner.text