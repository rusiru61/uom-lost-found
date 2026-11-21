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


def create_item(client, token, index):
    client.post(
        "/items",
        headers={
            "Authorization": f"Bearer {token}"
        },
        json={
            "title": f"Item {index}",
            "description": "Pagination Test",
            "category": "calculator",
            "location": "EOE"
        }
    )


def test_item_pagination(client):
    token = register_and_login(client)

    for i in range(25):
        create_item(
            client,
            token,
            i
        )

    response = client.get(
        "/items?page=1&page_size=10"
    )

    assert response.status_code == 200

    data = response.json()

    assert data["page"] == 1
    assert data["page_size"] == 10
    assert len(data["items"]) <= 10


def test_pagination_metadata(client):
    response = client.get(
        "/items?page=1&page_size=5"
    )

    assert response.status_code == 200

    data = response.json()

    assert "has_next" in data
    assert "has_previous" in data
    assert "total_pages" in data
    assert "next_page" in data
    assert "previous_page" in data