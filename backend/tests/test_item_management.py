from tests.helpers import auth_headers, item_payload


def make_item(client, headers, **overrides):
    response = client.post("/items", json=item_payload(**overrides), headers=headers)
    return response.json()["item_id"]


def update_body(**overrides):
    body = {
        "title": "Updated title",
        "description": "Updated description",
        "category": "Other",
        "location": "E1",
        "status": "found",
    }
    body.update(overrides)
    return body


def test_owner_can_update_item(client):
    owner = auth_headers(client)
    item_id = make_item(client, owner)

    response = client.put(f"/items/{item_id}", json=update_body(), headers=owner)

    assert response.status_code == 200
    item = client.get(f"/items/{item_id}").json()
    assert item["title"] == "Updated title"
    assert item["location"] == "E1"


def test_non_owner_cannot_update_item(client):
    owner = auth_headers(client)
    other = auth_headers(client)
    item_id = make_item(client, owner)

    response = client.put(f"/items/{item_id}", json=update_body(), headers=other)

    assert response.status_code == 403


def test_non_owner_cannot_delete_or_resolve(client):
    owner = auth_headers(client)
    other = auth_headers(client)
    item_id = make_item(client, owner)

    assert client.delete(f"/items/{item_id}", headers=other).status_code == 403
    assert client.patch(f"/items/{item_id}/resolve", headers=other).status_code == 403


def test_delete_item_removes_item_and_comments(client):
    owner = auth_headers(client)
    other = auth_headers(client)
    item_id = make_item(client, owner)
    client.post(
        f"/items/{item_id}/comments",
        json={"message": "Is this still here?"},
        headers=other,
    )

    assert client.delete(f"/items/{item_id}", headers=owner).status_code == 200
    assert client.get(f"/items/{item_id}").status_code == 404
    assert client.get(f"/items/{item_id}/comments").status_code == 404


def test_resolving_rejects_pending_claims(client):
    owner = auth_headers(client)
    claimant = auth_headers(client)
    item_id = make_item(client, owner)
    client.post(
        f"/items/{item_id}/claims", json={"proof": "It is mine"}, headers=claimant
    )

    assert client.patch(f"/items/{item_id}/resolve", headers=owner).status_code == 200

    claims = client.get(f"/items/{item_id}/claims", headers=owner).json()
    assert claims["items"][0]["status"] == "rejected"
    assert client.get(f"/items/{item_id}").json()["status"] == "resolved"