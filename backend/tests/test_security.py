from tests.helpers import unique_user


def auth_headers(client):
    user = unique_user()
    client.post("/auth/register", json=user)
    login = client.post(
        "/auth/login",
        json={"email": user["email"], "password": user["password"]},
    )
    return {"Authorization": f"Bearer {login.json()['access_token']}"}


def create_item(client, headers):
    response = client.post(
        "/items",
        json={
            "title": "Calculator",
            "description": "Black Casio",
            "category": "Calculator",
            "location": "EOE",
            "status": "lost",
        },
        headers=headers,
    )
    return response.json()["item_id"]


def upload(client, headers, item_id, name, content, content_type):
    return client.patch(
        f"/items/{item_id}/image",
        files={"file": (name, content, content_type)},
        headers=headers,
    )


def test_admin_indexes_endpoint_is_removed(client):
    assert client.get("/admin/indexes").status_code == 404


def test_upload_rejects_non_image(client):
    headers = auth_headers(client)
    item_id = create_item(client, headers)

    response = upload(client, headers, item_id, "notes.txt", b"just text", "text/plain")

    assert response.status_code == 400
    assert response.json()["detail"] == "Use a JPEG, PNG, WebP or HEIC photo."


def test_upload_rejects_fake_jpeg(client):
    headers = auth_headers(client)
    item_id = create_item(client, headers)

    response = upload(client, headers, item_id, "photo.jpg", b"not a jpeg", "image/jpeg")

    assert response.status_code == 400


def test_upload_rejects_oversized_image(client):
    headers = auth_headers(client)
    item_id = create_item(client, headers)
    big = b"\xff\xd8\xff" + b"0" * (5 * 1024 * 1024 + 1)

    response = upload(client, headers, item_id, "big.jpg", big, "image/jpeg")

    assert response.status_code == 400
    assert response.json()["detail"] == "Image must be smaller than 5 MB."


def test_comment_on_malformed_item_id_returns_404(client):
    headers = auth_headers(client)

    response = client.post("/items/nope/comments", json={"message": "hi"}, headers=headers)

    assert response.status_code == 404


def test_comment_rejects_blank_message(client):
    headers = auth_headers(client)
    item_id = create_item(client, headers)

    response = client.post(
        f"/items/{item_id}/comments", json={"message": "   "}, headers=headers
    )

    assert response.status_code == 422