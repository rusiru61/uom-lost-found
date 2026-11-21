from tests.helpers import unique_user


def register_and_login(client):
    user = unique_user()

    client.post(
        "/auth/register",
        json=user
    )

    login_response = client.post(
        "/auth/login",
        json={
            "email": user["email"],
            "password": user["password"]
        }
    )

    return login_response.json()["access_token"]


def create_item(
    client,
    token,
    title,
    description,
    category
):
    return client.post(
        "/items",
        headers={
            "Authorization": f"Bearer {token}"
        },
        json={
            "title": title,
            "description": description,
            "category": category,
            "location": "EOE"
        }
    )


def test_search_by_title(client):
    token = register_and_login(client)

    create_item(
        client,
        token,
        "Casio FX-991ES",
        "Scientific calculator",
        "calculator"
    )

    response = client.get(
        "/items?search=Casio"
    )

    assert response.status_code == 200

    items = response.json()["items"]

    assert any(
        item["title"] == "Casio FX-991ES"
        for item in items
    )


def test_filter_by_status(client):
    token = register_and_login(client)

    create_item(
        client,
        token,
        "Lost Calculator",
        "Test",
        "calculator"
    )

    response = client.get(
        "/items?status=lost"
    )

    assert response.status_code == 200


def test_filter_by_location(client):
    token = register_and_login(client)

    create_item(
        client,
        token,
        "EOE Calculator",
        "Test",
        "calculator"
    )

    response = client.get(
        "/items?location=EOE"
    )

    assert response.status_code == 200