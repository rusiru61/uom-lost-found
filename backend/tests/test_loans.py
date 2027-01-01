from datetime import UTC, datetime, timedelta

import pytest

from app.utils import mailer
from tests.helpers import listing_payload
from tests.test_bans import admin, ban, make_account  # noqa: F401


def day(offset):
    return (datetime.now(UTC).date() + timedelta(days=offset)).isoformat()


@pytest.fixture
def lend(client):
    owner = make_account(client)
    listing_id = client.post(
        "/listings",
        json=listing_payload(kind="lend", price=500),
        headers=owner["headers"],
    ).json()["listing_id"]
    return owner, listing_id


def ask(client, listing_id, account, due=None, message="For the exam"):
    return client.post(
        f"/listings/{listing_id}/loans",
        json={"due_on": due or day(7), "message": message},
        headers=account["headers"],
    )


def act(client, loan_id, action, account):
    return client.patch(f"/loans/{loan_id}/{action}", headers=account["headers"])


def loans(client, listing_id, account):
    path = f"/listings/{listing_id}/loans"
    return client.get(path, headers=account["headers"]).json()


def lent_out(client, listing_id):
    return client.get(f"/listings/{listing_id}").json()["lent_out"]


def test_lending_is_free_and_can_be_filtered(client, lend):
    _, listing_id = lend

    listing = client.get(f"/listings/{listing_id}").json()
    sales = client.get("/listings?kind=sale&page_size=100").json()["items"]

    assert (listing["kind"], listing["price"]) == ("lend", 0)
    assert listing_id not in [row["id"] for row in sales]


def test_a_request_reaches_the_owner_without_the_message_in_the_email(client, lend):
    owner, listing_id = lend
    mailer.outbox.clear()

    ask(client, listing_id, make_account(client), message="Secret reason")

    [email] = [m for m in mailer.outbox if m["to"] == owner["email"]]
    assert email["subject"].startswith("Someone wants to borrow")
    assert "Secret reason" not in email["text"]
    assert loans(client, listing_id, owner)[0]["message"] == "Secret reason"


@pytest.mark.parametrize("offset", [-2, 40])
def test_the_return_date_must_be_within_30_days(client, lend, offset):
    _, listing_id = lend

    response = ask(client, listing_id, make_account(client), due=day(offset))

    assert response.status_code == 400


def test_one_open_request_each_and_none_on_your_own(client, lend):
    owner, listing_id = lend
    borrower = make_account(client)

    assert ask(client, listing_id, borrower).status_code == 200
    assert ask(client, listing_id, borrower).status_code == 400
    assert ask(client, listing_id, owner).status_code == 400


def test_only_one_loan_can_be_approved(client, lend):
    owner, listing_id = lend
    first, second = make_account(client), make_account(client)
    one = ask(client, listing_id, first).json()["loan_id"]
    two = ask(client, listing_id, second).json()["loan_id"]

    assert act(client, one, "approve", owner).status_code == 200
    assert act(client, two, "approve", owner).status_code == 400
    assert lent_out(client, listing_id) is True
    assert ask(client, listing_id, make_account(client)).status_code == 400


def test_requests_are_private(client, lend):
    _, listing_id = lend
    borrower, outsider = make_account(client), make_account(client)
    loan_id = ask(client, listing_id, borrower).json()["loan_id"]

    assert loans(client, listing_id, outsider) == []
    assert act(client, loan_id, "approve", outsider).status_code == 404
    assert act(client, loan_id, "approve", borrower).status_code == 403


def test_cancelling_an_approved_loan_frees_the_item(client, lend):
    owner, listing_id = lend
    borrower = make_account(client)
    loan_id = ask(client, listing_id, borrower).json()["loan_id"]
    act(client, loan_id, "approve", owner)

    assert act(client, loan_id, "cancel", borrower).status_code == 200

    assert lent_out(client, listing_id) is False
    assert ask(client, listing_id, borrower).status_code == 200


def test_a_declined_borrower_is_told_and_can_ask_again(client, lend):
    owner, listing_id = lend
    borrower = make_account(client)
    loan_id = ask(client, listing_id, borrower).json()["loan_id"]

    act(client, loan_id, "decline", owner)

    assert loans(client, listing_id, borrower)[0]["status"] == "declined"
    assert loans(client, listing_id, owner) == []
    assert ask(client, listing_id, borrower).status_code == 200


def test_a_suspended_borrower_cannot_be_approved(client, lend, admin):
    owner, listing_id = lend
    borrower = make_account(client)
    loan_id = ask(client, listing_id, borrower).json()["loan_id"]

    ban(client, admin, borrower["id"])

    assert act(client, loan_id, "approve", owner).status_code == 400


def test_something_to_lend_cannot_be_marked_sold(client, lend):
    owner, listing_id = lend

    response = client.patch(
        f"/listings/{listing_id}/status",
        json={"status": "sold"},
        headers=owner["headers"],
    )

    assert response.status_code == 400