def test_get_item_with_malformed_id_returns_404(client):
    response = client.get("/items/not-a-real-id")

    assert response.status_code == 404
    assert response.json()["detail"] == "Item not found"


def test_register_rejects_short_password(client):
    response = client.post(
        "/auth/register",
        json={"name": "Short", "email": "short@example.com", "password": "123"},
    )

    assert response.status_code == 422


def test_register_rejects_blank_name(client):
    response = client.post(
        "/auth/register",
        json={"name": "   ", "email": "blank@example.com", "password": "password123"},
    )

    assert response.status_code == 422