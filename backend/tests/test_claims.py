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
            "title": "Claim Test Item",
            "description": "Lost near EOE",
            "category": "calculator",
            "location": "EOE"
        }
    )

    return response.json()["item_id"]


def create_claim(
    client,
    item_id,
    token,
    proof="My initials are inside the cover."
):
    return client.post(
        f"/items/{item_id}/claims",
        headers={
            "Authorization": f"Bearer {token}"
        },
        json={
            "proof": proof
        }
    )


def test_create_claim_success(client):
    owner = register_and_login(client)

    item_id = create_item(
        client,
        owner["token"]
    )

    claimant = register_and_login(client)

    response = create_claim(
        client,
        item_id,
        claimant["token"]
    )

    assert response.status_code == 200

    data = response.json()

    assert data["item_id"] == item_id
    assert data["status"] == "pending"


def test_cannot_claim_own_item(client):
    owner = register_and_login(client)

    item_id = create_item(
        client,
        owner["token"]
    )

    response = create_claim(
        client,
        item_id,
        owner["token"]
    )

    assert response.status_code == 400

    assert response.json() == {
        "detail": "Cannot claim your own item"
    }


def test_duplicate_claim_blocked(client):
    owner = register_and_login(client)

    item_id = create_item(
        client,
        owner["token"]
    )

    claimant = register_and_login(client)

    create_claim(
        client,
        item_id,
        claimant["token"]
    )

    response = create_claim(
        client,
        item_id,
        claimant["token"]
    )

    assert response.status_code == 400


def test_approve_claim(client):
    owner = register_and_login(client)

    item_id = create_item(
        client,
        owner["token"]
    )

    claimant = register_and_login(client)

    claim_response = create_claim(
        client,
        item_id,
        claimant["token"]
    )

    claim_id = claim_response.json()["id"]

    response = client.patch(
        f"/items/{item_id}/claims/{claim_id}/approve",
        headers={
            "Authorization": f"Bearer {owner['token']}"
        }
    )

    assert response.status_code == 200

    item_response = client.get(
        f"/items/{item_id}"
    )

    assert (
        item_response.json()["status"]
        == "resolved"
    )


def test_cannot_claim_resolved_item(client):
    owner = register_and_login(client)

    item_id = create_item(
        client,
        owner["token"]
    )

    claimant_a = register_and_login(
        client
    )

    claim_response = create_claim(
        client,
        item_id,
        claimant_a["token"]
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

    claimant_b = register_and_login(
        client
    )

    response = create_claim(
        client,
        item_id,
        claimant_b["token"]
    )

    assert response.status_code == 400

    assert response.json() == {
        "detail": "Cannot claim a resolved item"
    }


def test_single_approved_claim_rule(
    client
):
    owner = register_and_login(client)

    item_id = create_item(
        client,
        owner["token"]
    )

    claimant_a = register_and_login(
        client
    )

    claimant_b = register_and_login(
        client
    )

    claim_a = create_claim(
        client,
        item_id,
        claimant_a["token"],
        "Proof A"
    )

    claim_b = create_claim(
        client,
        item_id,
        claimant_b["token"],
        "Proof B"
    )

    claim_a_id = claim_a.json()["id"]

    claim_b_id = claim_b.json()["id"]

    client.patch(
        f"/items/{item_id}/claims/{claim_a_id}/approve",
        headers={
            "Authorization": (
                f"Bearer {owner['token']}"
            )
        }
    )

    response = client.patch(
        f"/items/{item_id}/claims/{claim_b_id}/approve",
        headers={
            "Authorization": (
                f"Bearer {owner['token']}"
            )
        }
    )

    assert response.status_code == 400

    assert response.json() == {
        "detail": (
            "Item already has an approved claim"
        )
    }