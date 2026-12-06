from tests.helpers import auth_headers, item_payload


def make_item(client, headers, **overrides):
    response = client.post("/items", json=item_payload(**overrides), headers=headers)
    return response.json()["item_id"]


def test_my_items_lists_only_own_items_with_pending_count(client):
    owner = auth_headers(client)
    other = auth_headers(client)
    claimant = auth_headers(client)

    mine = make_item(client, owner)
    make_item(client, other)
    client.post(f"/items/{mine}/claims", json={"proof": "It is mine"}, headers=claimant)

    data = client.get("/me/items", headers=owner).json()

    assert data["total"] == 1
    assert data["items"][0]["id"] == mine
    assert data["items"][0]["pending_claims"] == 1


def test_my_items_can_filter_by_status(client):
    owner = auth_headers(client)
    open_id = make_item(client, owner)
    closed_id = make_item(client, owner)
    client.patch(f"/items/{closed_id}/resolve", headers=owner)

    resolved = client.get("/me/items?status=resolved", headers=owner).json()

    assert resolved["total"] == 1
    assert resolved["items"][0]["id"] == closed_id
    assert open_id not in [item["id"] for item in resolved["items"]]


def test_my_claims_include_item_summary(client):
    owner = auth_headers(client)
    claimant = auth_headers(client)
    item_id = make_item(client, owner, title="Blue bottle")
    client.post(f"/items/{item_id}/claims", json={"proof": "My bottle"}, headers=claimant)

    data = client.get("/me/claims", headers=claimant).json()

    assert data["total"] == 1
    assert data["items"][0]["status"] == "pending"
    assert data["items"][0]["item"]["id"] == item_id
    assert data["items"][0]["item"]["title"] == "Blue bottle"


def test_summary_counts(client):
    owner = auth_headers(client)
    claimant = auth_headers(client)
    first = make_item(client, owner)
    make_item(client, owner)
    client.post(f"/items/{first}/claims", json={"proof": "Mine"}, headers=claimant)

    assert client.get("/me/summary", headers=owner).json() == {
        "items": 2,
        "claims_sent": 0,
        "pending_to_review": 1,
    }
    assert client.get("/me/summary", headers=claimant).json() == {
        "items": 0,
        "claims_sent": 1,
        "pending_to_review": 0,
    }


def test_activity_endpoints_require_login(client):
    for path in ("/me/summary", "/me/items", "/me/claims"):
        assert client.get(path).status_code in (401, 403)