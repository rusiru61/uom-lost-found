from tests.helpers import auth_headers, item_payload

OWNER_PHONE = "0771234567"
CLAIMANT_PHONE = "+94711234567"


def make_item(client, headers):
    return client.post("/items", json=item_payload(), headers=headers).json()["item_id"]


def send_claim(client, item_id, headers):
    return client.post(
        f"/items/{item_id}/claims", json={"proof": "It is mine"}, headers=headers
    ).json()["id"]


def set_profile(client, headers, name, phone):
    return client.put("/me/profile", json={"name": name, "phone": phone}, headers=headers)


def approved_item(client, owner, claimant):
    item_id = make_item(client, owner)
    claim_id = send_claim(client, item_id, claimant)
    client.patch(f"/items/{item_id}/claims/{claim_id}/approve", headers=owner)
    return item_id


def test_profile_returns_account_details(client):
    headers = auth_headers(client)

    profile = client.get("/me/profile", headers=headers).json()

    assert profile["name"] == "Test User"
    assert "@" in profile["email"]
    assert profile["phone"] is None


def test_profile_can_be_updated(client):
    headers = auth_headers(client)

    response = set_profile(client, headers, "Kasun Perera", OWNER_PHONE)

    assert response.status_code == 200
    profile = client.get("/me/profile", headers=headers).json()
    assert profile["name"] == "Kasun Perera"
    assert profile["phone"] == OWNER_PHONE


def test_phone_is_normalized(client):
    headers = auth_headers(client)

    response = set_profile(client, headers, "Finder", "077 123-4567")

    assert response.json()["phone"] == OWNER_PHONE


def test_invalid_phone_is_rejected(client):
    headers = auth_headers(client)

    assert set_profile(client, headers, "Finder", "abc").status_code == 422
    assert set_profile(client, headers, "Finder", "123").status_code == 422


def test_profile_requires_login(client):
    assert client.get("/me/profile").status_code in (401, 403)


def test_handover_shares_contact_both_ways(client):
    owner = auth_headers(client)
    claimant = auth_headers(client)
    set_profile(client, owner, "The Finder", OWNER_PHONE)
    set_profile(client, claimant, "The Owner", CLAIMANT_PHONE)
    item_id = approved_item(client, owner, claimant)

    as_owner = client.get(f"/items/{item_id}/handover", headers=owner).json()
    as_claimant = client.get(f"/items/{item_id}/handover", headers=claimant).json()

    assert as_owner["your_role"] == "owner"
    assert as_owner["contact"] == {"name": "The Owner", "phone": CLAIMANT_PHONE}
    assert as_claimant["your_role"] == "claimant"
    assert as_claimant["contact"] == {"name": "The Finder", "phone": OWNER_PHONE}


def test_handover_forbids_strangers(client):
    owner = auth_headers(client)
    claimant = auth_headers(client)
    stranger = auth_headers(client)
    item_id = approved_item(client, owner, claimant)

    response = client.get(f"/items/{item_id}/handover", headers=stranger)

    assert response.status_code == 403


def test_handover_forbids_claimant_with_pending_claim(client):
    owner = auth_headers(client)
    claimant = auth_headers(client)
    item_id = make_item(client, owner)
    send_claim(client, item_id, claimant)

    response = client.get(f"/items/{item_id}/handover", headers=claimant)

    assert response.status_code == 403


def test_handover_is_404_for_owner_before_approval(client):
    owner = auth_headers(client)
    item_id = make_item(client, owner)

    response = client.get(f"/items/{item_id}/handover", headers=owner)

    assert response.status_code == 404


def test_phone_is_not_exposed_in_public_responses(client):
    owner = auth_headers(client)
    claimant = auth_headers(client)
    set_profile(client, owner, "The Finder", OWNER_PHONE)
    set_profile(client, claimant, "The Owner", CLAIMANT_PHONE)
    item_id = approved_item(client, owner, claimant)

    assert OWNER_PHONE not in client.get(f"/items/{item_id}").text
    assert CLAIMANT_PHONE not in client.get(f"/items/{item_id}").text
    assert CLAIMANT_PHONE not in client.get(f"/items/{item_id}/claims", headers=owner).text
    assert OWNER_PHONE not in client.get("/items").text