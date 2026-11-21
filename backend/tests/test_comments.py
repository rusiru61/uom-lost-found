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

    return {
        "user": user,
        "token": response.json()["access_token"]
    }


def create_item(client, token):
    response = client.post(
        "/items",
        headers={
            "Authorization": f"Bearer {token}"
        },
        json={
            "title": "Comment Test Item",
            "description": "Lost near EOE",
            "category": "calculator",
            "location": "EOE"
        }
    )

    return response.json()["item_id"]


def create_comment(
    client,
    item_id,
    token,
    message="Test comment"
):
    return client.post(
        f"/items/{item_id}/comments",
        headers={
            "Authorization": f"Bearer {token}"
        },
        json={
            "message": message
        }
    )


def test_create_comment_success(client):
    owner = register_and_login(client)

    item_id = create_item(
        client,
        owner["token"]
    )

    commenter = register_and_login(
        client
    )

    response = create_comment(
        client,
        item_id,
        commenter["token"]
    )

    assert response.status_code == 200

    data = response.json()

    assert data["item_id"] == item_id
    assert data["message"] == "Test comment"


def test_get_comments(client):
    owner = register_and_login(client)

    item_id = create_item(
        client,
        owner["token"]
    )

    commenter = register_and_login(
        client
    )

    create_comment(
        client,
        item_id,
        commenter["token"]
    )

    response = client.get(
        f"/items/{item_id}/comments"
    )

    assert response.status_code == 200

    data = response.json()

    assert "items" in data
    assert len(data["items"]) >= 1


def test_duplicate_comment_protection(
    client
):
    owner = register_and_login(client)

    item_id = create_item(
        client,
        owner["token"]
    )

    commenter = register_and_login(
        client
    )

    create_comment(
        client,
        item_id,
        commenter["token"],
        "Duplicate message"
    )

    response = create_comment(
        client,
        item_id,
        commenter["token"],
        "Duplicate message"
    )

    assert response.status_code == 400


def test_comment_blocked_on_resolved_item(
    client
):
    owner = register_and_login(client)

    item_id = create_item(
        client,
        owner["token"]
    )

    claimant = register_and_login(
        client
    )

    claim_response = client.post(
        f"/items/{item_id}/claims",
        headers={
            "Authorization": (
                f"Bearer {claimant['token']}"
            )
        },
        json={
            "proof": "Ownership proof"
        }
    )

    claim_id = claim_response.json()["id"]

    client.patch(
        f"/items/{item_id}/claims/{claim_id}/approve",
        headers={
            "Authorization": (
                f"Bearer {owner['token']}"
            )
        }
    )

    another_user = register_and_login(
        client
    )

    response = create_comment(
        client,
        item_id,
        another_user["token"],
        "Can I still comment?"
    )

    assert response.status_code == 400


def test_owner_can_comment_on_resolved_item(
    client
):
    owner = register_and_login(client)

    item_id = create_item(
        client,
        owner["token"]
    )

    claimant = register_and_login(
        client
    )

    claim_response = client.post(
        f"/items/{item_id}/claims",
        headers={
            "Authorization": (
                f"Bearer {claimant['token']}"
            )
        },
        json={
            "proof": "Ownership proof"
        }
    )

    claim_id = claim_response.json()["id"]

    client.patch(
        f"/items/{item_id}/claims/{claim_id}/approve",
        headers={
            "Authorization": (
                f"Bearer {owner['token']}"
            )
        }
    )

    response = create_comment(
        client,
        item_id,
        owner["token"],
        "Item returned successfully."
    )

    assert response.status_code == 200