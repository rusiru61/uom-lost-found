from uuid import uuid4

import pytest
from bson import ObjectId

from tests.helpers import item_payload, listing_payload
from tests.test_bans import admin, database, make_account  # noqa: F401
from tests.test_moderation import make_comment, report_comment, report_item


@pytest.fixture(autouse=True)
def new_accounts_count(monkeypatch):
    # Test accounts are seconds old
    monkeypatch.setenv("REPORT_MIN_ACCOUNT_DAYS", "0")


def make_item(client, owner):
    category = uuid4().hex
    response = client.post(
        "/items", json=item_payload(category=category), headers=owner["headers"]
    )
    return response.json()["item_id"], category


def report_by(client, item_id, count):
    reporters = [make_account(client) for _ in range(count)]
    for reporter in reporters:
        report_item(client, item_id, reporter["headers"])
    return reporters


def public_status(client, item_id):
    return client.get(f"/items/{item_id}").status_code


def listed(client, category):
    return client.get("/items", params={"category": category}).json()["items"]


def test_three_reports_hide_an_item_from_the_public(client):
    item_id, category = make_item(client, make_account(client))

    report_by(client, item_id, 3)

    assert public_status(client, item_id) == 404
    assert listed(client, category) == []


def test_two_reports_are_not_enough(client):
    item_id, category = make_item(client, make_account(client))

    report_by(client, item_id, 2)

    assert public_status(client, item_id) == 200
    assert len(listed(client, category)) == 1


def test_the_owner_and_admins_still_see_a_hidden_item(client, admin):
    owner = make_account(client)
    item_id, _ = make_item(client, owner)
    report_by(client, item_id, 3)

    for viewer in (owner, admin):
        response = client.get(f"/items/{item_id}", headers=viewer["headers"])
        assert response.json()["hidden"] is True


def test_reports_from_brand_new_accounts_do_not_count(client, monkeypatch):
    monkeypatch.delenv("REPORT_MIN_ACCOUNT_DAYS")
    item_id, _ = make_item(client, make_account(client))

    report_by(client, item_id, 3)

    assert public_status(client, item_id) == 200


@pytest.mark.parametrize("field, value", [("demo", True), ("email_verified", False)])
def test_demo_and_unverified_accounts_do_not_count(client, database, field, value):
    item_id, _ = make_item(client, make_account(client))
    reporters = [make_account(client) for _ in range(3)]
    database.users.update_one(
        {"_id": ObjectId(reporters[0]["id"])}, {"$set": {field: value}}
    )

    for reporter in reporters:
        report_item(client, item_id, reporter["headers"])

    assert public_status(client, item_id) == 200


def test_dismissed_reports_do_not_count(client, admin, database):
    item_id, _ = make_item(client, make_account(client))
    report_by(client, item_id, 2)
    for report in database.reports.find({"target_id": item_id}):
        client.patch(
            f"/admin/reports/{report['_id']}/dismiss", headers=admin["headers"]
        )

    report_by(client, item_id, 1)

    assert public_status(client, item_id) == 200


def test_a_hidden_item_takes_no_new_claims_or_comments(client):
    owner = make_account(client)
    claimant = make_account(client)
    stranger = make_account(client)
    item_id, _ = make_item(client, owner)
    claim = {"proof": "My initials are inside the wallet"}
    client.post(f"/items/{item_id}/claims", json=claim, headers=claimant["headers"])
    report_by(client, item_id, 3)

    new_claim = client.post(
        f"/items/{item_id}/claims", json=claim, headers=stranger["headers"]
    )
    comment = client.post(
        f"/items/{item_id}/comments",
        json={"message": "Hello"},
        headers=stranger["headers"],
    )

    assert new_claim.status_code == 404
    assert comment.status_code == 404
    # The person who had already claimed it can still open the page
    seen = client.get(f"/items/{item_id}", headers=claimant["headers"])
    assert seen.status_code == 200


def test_a_hidden_listing_leaves_the_marketplace(client):
    seller = make_account(client)
    buyer = make_account(client)
    title = f"Lamp {uuid4().hex}"
    listing_id = client.post(
        "/listings", json=listing_payload(title=title), headers=seller["headers"]
    ).json()["listing_id"]

    for _ in range(3):
        client.post(
            f"/listings/{listing_id}/report",
            json={"reason": "scam"},
            headers=make_account(client)["headers"],
        )

    everyone = client.get("/listings?page_size=100").json()["items"]
    mine = client.get("/me/listings", headers=seller["headers"]).json()["items"]
    message = client.post(
        f"/listings/{listing_id}/messages",
        json={"text": "Still available?"},
        headers=buyer["headers"],
    )

    assert client.get(f"/listings/{listing_id}").status_code == 404
    assert listing_id not in [row["id"] for row in everyone]
    assert [(row["id"], row["hidden"]) for row in mine] == [(listing_id, True)]
    assert message.status_code == 404


def test_a_hidden_comment_is_only_shown_to_its_author(client):
    owner = make_account(client)
    author = make_account(client)
    item_id, _ = make_item(client, owner)
    comment_id = make_comment(client, item_id, author["headers"], "Rude words")
    for _ in range(3):
        report_comment(client, item_id, comment_id, make_account(client)["headers"])

    def comments(headers=None):
        return client.get(f"/items/{item_id}/comments", headers=headers).json()

    assert comments()["items"] == []
    assert comments(owner["headers"])["items"] == []
    assert comments(author["headers"])["items"][0]["hidden"] is True


def test_a_bad_token_on_a_public_page_is_still_refused(client):
    item_id, _ = make_item(client, make_account(client))

    response = client.get(
        f"/items/{item_id}", headers={"Authorization": "Bearer nonsense"}
    )

    assert response.status_code == 401