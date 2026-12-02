from tests.helpers import auth_headers, item_payload

QUESTION = "What sticker is on the back?"


def make_item(client, headers, **overrides):
    response = client.post("/items", json=item_payload(**overrides), headers=headers)
    return response.json()["item_id"]


def test_question_is_visible_on_item(client):
    owner = auth_headers(client)
    item_id = make_item(client, owner, verification_question=QUESTION)

    assert client.get(f"/items/{item_id}").json()["verification_question"] == QUESTION


def test_blank_question_is_ignored(client):
    owner = auth_headers(client)
    item_id = make_item(client, owner, verification_question="   ")

    assert client.get(f"/items/{item_id}").json()["verification_question"] is None


def test_too_short_question_is_rejected(client):
    owner = auth_headers(client)

    response = client.post(
        "/items",
        json=item_payload(verification_question="Why?"),
        headers=owner,
    )

    assert response.status_code == 422


def test_claim_needs_answer_when_item_has_question(client):
    owner = auth_headers(client)
    claimant = auth_headers(client)
    item_id = make_item(client, owner, verification_question=QUESTION)

    response = client.post(
        f"/items/{item_id}/claims", json={"proof": "It is mine"}, headers=claimant
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "Answer the verification question."


def test_owner_sees_claim_answer(client):
    owner = auth_headers(client)
    claimant = auth_headers(client)
    item_id = make_item(client, owner, verification_question=QUESTION)

    created = client.post(
        f"/items/{item_id}/claims",
        json={"proof": "It is mine", "answer": "A red dragon"},
        headers=claimant,
    )
    assert created.status_code == 200

    claims = client.get(f"/items/{item_id}/claims", headers=owner).json()

    assert claims["items"][0]["answer"] == "A red dragon"


def test_claim_without_question_needs_no_answer(client):
    owner = auth_headers(client)
    claimant = auth_headers(client)
    item_id = make_item(client, owner)

    response = client.post(
        f"/items/{item_id}/claims", json={"proof": "It is mine"}, headers=claimant
    )

    assert response.status_code == 200