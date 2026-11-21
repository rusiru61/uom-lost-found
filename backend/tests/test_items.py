from tests.helpers import unique_user


def register_and_login(client):
    user = unique_user()

    client.post(
        "/auth/register",
        json=user
    )

    response = client.post(
        "/auth/login",
        json={
            "email": user["email"],
            "password": user["password"]
        }
    )

    token = response.json()["access_token"]

    return {
        "user": user,
        "token": token
    }


def create_item(client, token):
    response = client.post(
        "/items",
        headers={
            "Authorization": f"Bearer {token}"
        },
        json={
            "title": "Casio FX-991ES",
            "description": "Lost near EOE",
            "category": "calculator",
            "location": "EOE"
        }
    )

    return response


def test_create_item_success(client):
    auth = register_and_login(client)

    response = create_item(
        client,
        auth["token"]
    )

    assert response.status_code == 200

    data = response.json()

    assert "item_id" in data


def test_create_item_without_token(client):
    response = client.post(
        "/items",
        json={
            "title": "Casio FX-991ES",
            "description": "Lost near EOE",
            "category": "calculator",
            "location": "EOE"
        }
    )

    assert response.status_code == 401


def test_get_created_item(client):
    auth = register_and_login(client)

    create_response = create_item(
        client,
        auth["token"]
    )

    item_id = create_response.json()[
        "item_id"
    ]

    response = client.get(
        f"/items/{item_id}"
    )

    assert response.status_code == 200

    data = response.json()

    assert data["id"] == item_id
    assert data["title"] == "Casio FX-991ES"


def test_update_own_item(client):
    auth = register_and_login(client)

    create_response = create_item(
        client,
        auth["token"]
    )

    item_id = create_response.json()[
        "item_id"
    ]

    response = client.put(
        f"/items/{item_id}",
        headers={
            "Authorization": (
                f"Bearer {auth['token']}"
            )
        },
        json={
            "title": "Updated Calculator",
            "description": "Updated",
            "category": "calculator",
            "location": "EOE",
            "status": "lost"
        }
    )

    assert response.status_code == 200

    assert response.json() == {
        "message": "Item updated successfully"
    }


def test_block_update_other_users_item(
    client
):
    owner = register_and_login(
        client
    )

    other_user = register_and_login(
        client
    )

    create_response = create_item(
        client,
        owner["token"]
    )

    item_id = create_response.json()[
        "item_id"
    ]

    response = client.put(
        f"/items/{item_id}",
        headers={
            "Authorization": (
                f"Bearer {other_user['token']}"
            )
        },
        json={
            "title": "Hacked",
            "description": "Hacked",
            "category": "calculator",
            "location": "EOE",
            "status": "lost"
        }
    )

    assert response.status_code == 403


def test_delete_own_item(client):
    auth = register_and_login(client)

    create_response = create_item(
        client,
        auth["token"]
    )

    item_id = create_response.json()[
        "item_id"
    ]

    response = client.delete(
        f"/items/{item_id}",
        headers={
            "Authorization": (
                f"Bearer {auth['token']}"
            )
        }
    )

    assert response.status_code == 200

    assert response.json() == {
        "message": "Item deleted successfully"
    }


def test_get_nonexistent_item(client):
    response = client.get(
        "/items/000000000000000000000000"
    )

    assert response.status_code in [
        404,
        500
    ]