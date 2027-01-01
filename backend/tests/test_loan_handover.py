from datetime import timedelta

from bson import ObjectId

from app.services.loan_reminders import campus_today
from app.utils import mailer
from tests.test_archive import run, task_secret  # noqa: F401
from tests.test_bans import admin, database, make_account  # noqa: F401
from tests.test_loans import act, ask, day, lend, lent_out, loans  # noqa: F401


def approved(client, lend):
    owner, listing_id = lend
    borrower = make_account(client)
    loan_id = ask(client, listing_id, borrower).json()["loan_id"]
    act(client, loan_id, "approve", owner)
    return owner, borrower, listing_id, loan_id


def handed_over(client, lend):
    owner, borrower, listing_id, loan_id = approved(client, lend)
    act(client, loan_id, "handover", owner)
    return owner, borrower, listing_id, loan_id


def set_due(database, loan_id, days_from_today):
    due = (campus_today() + timedelta(days=days_from_today)).isoformat()
    database.loans.update_one({"_id": ObjectId(loan_id)}, {"$set": {"due_on": due}})


def reminders_to(account):
    words = ("Due back", "Overdue")
    return [
        m["subject"]
        for m in mailer.outbox
        if m["to"] == account["email"] and m["subject"].startswith(words)
    ]


def test_the_whole_loan_from_handover_to_return(client, lend):
    owner, borrower, listing_id, loan_id = handed_over(client, lend)

    assert act(client, loan_id, "returned", borrower).status_code == 200
    assert loans(client, listing_id, owner)[0]["return_reported"] is True
    assert act(client, loan_id, "confirm-return", owner).status_code == 200

    assert lent_out(client, listing_id) is False
    assert loans(client, listing_id, borrower)[0]["status"] == "returned"
    assert ask(client, listing_id, borrower).status_code == 200


def test_each_step_belongs_to_one_person(client, lend):
    owner, borrower, _, loan_id = approved(client, lend)

    assert act(client, loan_id, "handover", borrower).status_code == 403
    act(client, loan_id, "handover", owner)
    assert act(client, loan_id, "returned", owner).status_code == 403
    assert act(client, loan_id, "confirm-return", borrower).status_code == 403


def test_nothing_is_cancelled_or_deleted_while_it_is_out(client, lend, admin):
    owner, borrower, listing_id, loan_id = handed_over(client, lend)

    assert act(client, loan_id, "cancel", borrower).status_code == 400
    path = f"/listings/{listing_id}"
    assert client.delete(path, headers=owner["headers"]).status_code == 400
    # Moderation can still take it down
    removal = client.delete(f"/admin{path}", headers=admin["headers"])
    assert removal.status_code == 200


def test_the_owner_can_move_the_return_date(client, lend):
    owner, borrower, listing_id, loan_id = handed_over(client, lend)

    def move(account, offset):
        return client.patch(
            f"/loans/{loan_id}/due",
            json={"due_on": day(offset)},
            headers=account["headers"],
        )

    assert move(borrower, 10).status_code == 403
    assert move(owner, 45).status_code == 400
    assert move(owner, 10).status_code == 200
    assert loans(client, listing_id, owner)[0]["due_on"] == day(10)


def test_a_reminder_is_sent_once_the_day_before(client, lend, database):
    _, borrower, _, loan_id = handed_over(client, lend)
    set_due(database, loan_id, 1)
    mailer.outbox.clear()

    run(client, database)
    run(client, database)

    [subject] = reminders_to(borrower)
    assert subject.startswith("Due back soon")


def test_overdue_reminders_stop_after_three(client, lend, database):
    _, borrower, _, loan_id = handed_over(client, lend)
    mailer.outbox.clear()

    for days_late in (1, 2, 4, 7, 10, 20):
        set_due(database, loan_id, -days_late)
        run(client, database)

    assert len(reminders_to(borrower)) == 3


def test_no_reminder_once_the_borrower_says_it_is_back(client, lend, database):
    _, borrower, _, loan_id = handed_over(client, lend)
    act(client, loan_id, "returned", borrower)
    set_due(database, loan_id, -1)
    mailer.outbox.clear()

    run(client, database)

    assert reminders_to(borrower) == []


def test_a_borrower_can_still_open_a_hidden_listing(client, lend, database):
    _, borrower, listing_id, _ = handed_over(client, lend)
    database.listings.update_one(
        {"_id": ObjectId(listing_id)}, {"$set": {"hidden": True}}
    )

    path = f"/listings/{listing_id}"
    assert client.get(path).status_code == 404
    assert client.get(path, headers=borrower["headers"]).status_code == 200


def test_my_loans_lists_both_sides(client, lend):
    owner, borrower, listing_id, _ = handed_over(client, lend)

    mine = client.get("/me/loans", headers=borrower["headers"]).json()
    theirs = client.get("/me/loans", headers=owner["headers"]).json()

    assert [(r["listing_id"], r["role"]) for r in mine] == [(listing_id, "borrower")]
    assert theirs[0]["role"] == "owner"