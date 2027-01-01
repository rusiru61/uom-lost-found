import pytest
from bson import ObjectId

import app.utils.cloudinary as uploads
from tests.helpers import listing_payload
from tests.test_bans import admin, ban, database, log_in, make_account  # noqa: F401
from tests.test_loan_handover import handed_over
from tests.test_loans import lend  # noqa: F401
from tests.test_message_reports import market_chat, report


def delete(client, account, password=None):
    return client.post(
        "/me/delete",
        json={"password": password or account["password"]},
        headers=account["headers"],
    )


def approved_claim(client):
    finder, claimant = make_account(client), make_account(client)
    item_id = client.post(
        "/items",
        json={
            "title": "Keys",
            "description": "On a red ring",
            "category": "Other",
            "location": "Library",
            "status": "found",
        },
        headers=finder["headers"],
    ).json()["item_id"]
    claim_id = client.post(
        f"/items/{item_id}/claims",
        json={"proof": "My private proof"},
        headers=claimant["headers"],
    ).json()["id"]
    client.patch(
        f"/items/{item_id}/claims/{claim_id}/approve", headers=finder["headers"]
    )
    return finder, claimant, item_id


def test_a_wrong_password_deletes_nothing(client):
    user = make_account(client)

    assert delete(client, user, password="WrongPassword1").status_code == 403
    assert log_in(client, user).status_code == 200


def test_the_login_and_posts_are_gone(client):
    user = make_account(client)
    listing_id = client.post(
        "/listings", json=listing_payload(), headers=user["headers"]
    ).json()["listing_id"]

    assert delete(client, user).status_code == 200

    assert client.get(f"/listings/{listing_id}").status_code == 404
    assert log_in(client, user).status_code == 401
    assert client.get("/me/profile", headers=user["headers"]).status_code == 401


def test_their_messages_are_blanked_for_the_other_person(client):
    seller, buyer, path, _ = market_chat(client)

    delete(client, buyer)

    [message] = client.get(path, headers=seller["headers"]).json()["messages"]
    inbox = client.get("/conversations", headers=seller["headers"]).json()["items"]
    reply = client.post(path, json={"text": "Hello?"}, headers=seller["headers"])
    assert (message["text"], message["removed"]) == ("Message removed", True)
    assert inbox[0]["other_name"] == "Deleted user"
    assert reply.status_code == 403


def test_the_finder_keeps_the_handover_chat_without_the_proof(client, database):
    finder, claimant, item_id = approved_claim(client)

    delete(client, claimant)

    handover = client.get(f"/items/{item_id}/handover", headers=finder["headers"])
    assert handover.json()["contact"] == {"name": "Deleted user", "phone": None}
    assert database.claims.find_one({"item_id": item_id})["proof"] == ""


def test_neither_side_can_leave_during_a_loan(client, lend):
    owner, borrower, _, _ = handed_over(client, lend)

    assert delete(client, owner).status_code == 400
    assert delete(client, borrower).status_code == 400


@pytest.mark.parametrize("kind", ["demo", "admin"])
def test_demo_and_admin_accounts_cannot_be_deleted(
    client, database, monkeypatch, kind
):
    user = make_account(client)
    if kind == "demo":
        database.users.update_one(
            {"_id": ObjectId(user["id"])}, {"$set": {"demo": True}}
        )
    else:
        monkeypatch.setenv("ADMIN_EMAILS", user["email"])

    assert delete(client, user).status_code == 403


def test_an_admin_can_delete_a_banned_account_and_block_the_email(client, admin):
    user = make_account(client)
    path = f"/admin/users/{user['id']}"
    assert client.delete(path, headers=admin["headers"]).status_code == 400

    ban(client, admin, user["id"])
    assert client.delete(path, headers=admin["headers"]).status_code == 200

    again = client.post(
        "/auth/register",
        json={key: user[key] for key in ("name", "email", "password")},
    )
    assert again.status_code == 400


def test_a_reported_message_is_erased_once_handled(client, admin, database):
    seller, buyer, _, message_id = market_chat(client)
    report(client, message_id, seller["headers"])

    delete(client, buyer)
    assert database.reports.find_one({"target_id": message_id})["snapshot"]

    client.delete(f"/admin/messages/{message_id}", headers=admin["headers"])
    delete(client, make_account(client))  # any later clean-up erases it

    assert "snapshot" not in database.reports.find_one({"target_id": message_id})


def test_deleting_a_listing_deletes_its_photo(client, database, monkeypatch):
    destroyed = []
    monkeypatch.setattr(
        uploads.cloudinary.uploader,
        "destroy",
        lambda image_id, **kwargs: destroyed.append(image_id),
    )
    user = make_account(client)
    listing_id = client.post(
        "/listings", json=listing_payload(), headers=user["headers"]
    ).json()["listing_id"]
    url = "https://res.cloudinary.com/demo/image/upload/v17/uom-lost-found/abc.jpg"
    database.listings.update_one(
        {"_id": ObjectId(listing_id)}, {"$set": {"image_url": url}}
    )

    delete(client, user)

    assert destroyed == ["uom-lost-found/abc"]