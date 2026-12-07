import pytest

from app.utils import mailer
from tests.helpers import item_payload, unique_user


@pytest.fixture(autouse=True)
def clear_outbox():
    mailer.outbox.clear()
    yield
    mailer.outbox.clear()


def make_user(client):
    user = unique_user()
    client.post("/auth/register", json=user)
    login = client.post(
        "/auth/login", json={"email": user["email"], "password": user["password"]}
    )
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    return headers, user["email"]


def mail_to(email):
    return [m for m in mailer.outbox if m["to"] == email]


def make_item(client, headers):
    response = client.post("/items", json=item_payload(), headers=headers)
    return response.json()["item_id"]


def send_claim(client, item_id, headers, proof="It is mine"):
    return client.post(
        f"/items/{item_id}/claims", json={"proof": proof}, headers=headers
    ).json()["id"]


def opt_out(client, headers):
    return client.put(
        "/me/profile",
        json={"name": "Test User", "phone": None, "email_notifications": False},
        headers=headers,
    )


def test_new_claim_notifies_owner_without_leaking_proof(client):
    owner, owner_email = make_user(client)
    claimant, claimant_email = make_user(client)
    item_id = make_item(client, owner)

    send_claim(client, item_id, claimant, proof="very secret proof words")

    inbox = mail_to(owner_email)
    assert len(inbox) == 1
    assert "claimed" in inbox[0]["subject"]
    assert f"/items/{item_id}" in inbox[0]["text"]
    assert "secret" not in inbox[0]["text"]
    assert mail_to(claimant_email) == []


def test_approving_notifies_winner_and_turned_down_claimants(client):
    owner, _ = make_user(client)
    winner, winner_email = make_user(client)
    loser, loser_email = make_user(client)
    item_id = make_item(client, owner)
    winning_claim = send_claim(client, item_id, winner)
    send_claim(client, item_id, loser)
    mailer.outbox.clear()

    client.patch(f"/items/{item_id}/claims/{winning_claim}/approve", headers=owner)

    assert "was approved" in mail_to(winner_email)[0]["subject"]
    assert "was not approved" in mail_to(loser_email)[0]["subject"]
    assert len(mail_to(winner_email)) == 1
    assert len(mail_to(loser_email)) == 1


def test_rejecting_twice_sends_one_email(client):
    owner, _ = make_user(client)
    claimant, claimant_email = make_user(client)
    item_id = make_item(client, owner)
    claim_id = send_claim(client, item_id, claimant)
    mailer.outbox.clear()

    client.patch(f"/items/{item_id}/claims/{claim_id}/reject", headers=owner)
    client.patch(f"/items/{item_id}/claims/{claim_id}/reject", headers=owner)

    inbox = mail_to(claimant_email)
    assert len(inbox) == 1
    assert "was not approved" in inbox[0]["subject"]


def test_marking_returned_notifies_pending_claimants(client):
    owner, _ = make_user(client)
    claimant, claimant_email = make_user(client)
    item_id = make_item(client, owner)
    send_claim(client, item_id, claimant)
    mailer.outbox.clear()

    client.patch(f"/items/{item_id}/resolve", headers=owner)

    inbox = mail_to(claimant_email)
    assert len(inbox) == 1
    assert "was not approved" in inbox[0]["subject"]


def test_owner_can_opt_out_of_claim_emails(client):
    owner, owner_email = make_user(client)
    claimant, _ = make_user(client)
    opt_out(client, owner)
    item_id = make_item(client, owner)

    send_claim(client, item_id, claimant)

    assert mail_to(owner_email) == []


def test_claimant_can_opt_out_of_decision_emails(client):
    owner, _ = make_user(client)
    claimant, claimant_email = make_user(client)
    opt_out(client, claimant)
    item_id = make_item(client, owner)
    claim_id = send_claim(client, item_id, claimant)

    client.patch(f"/items/{item_id}/claims/{claim_id}/approve", headers=owner)

    assert mail_to(claimant_email) == []


def test_notification_preference_defaults_on_and_can_change(client):
    headers, _ = make_user(client)

    assert client.get("/me/profile", headers=headers).json()["email_notifications"] is True

    opt_out(client, headers)

    assert client.get("/me/profile", headers=headers).json()["email_notifications"] is False


def test_profile_update_without_preference_keeps_it(client):
    headers, _ = make_user(client)
    opt_out(client, headers)

    client.put("/me/profile", json={"name": "New Name", "phone": None}, headers=headers)

    profile = client.get("/me/profile", headers=headers).json()
    assert profile["name"] == "New Name"
    assert profile["email_notifications"] is False