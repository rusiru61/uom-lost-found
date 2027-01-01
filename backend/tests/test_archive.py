from datetime import UTC, datetime, timedelta
from uuid import uuid4

import pytest
from bson import ObjectId

from app.utils import mailer
from tests.helpers import item_payload
from tests.test_bans import database, make_account  # noqa: F401

SECRET = "test-task-secret"


@pytest.fixture(autouse=True)
def task_secret(monkeypatch):
    monkeypatch.setenv("TASK_SECRET", SECRET)


def days_ago(days):
    return datetime.now(UTC) - timedelta(days=days)


def make_item(client, database, age, owner=None):
    owner = owner or make_account(client)
    category = uuid4().hex
    item_id = client.post(
        "/items", json=item_payload(category=category), headers=owner["headers"]
    ).json()["item_id"]
    change(database, item_id, created_at=days_ago(age))
    return owner, item_id, category


def change(database, item_id, **fields):
    database.items.update_one({"_id": ObjectId(item_id)}, {"$set": fields})


def stored(database, item_id):
    return database.items.find_one({"_id": ObjectId(item_id)})


def run(client, database):
    database.task_runs.delete_many({})  # as if a day had passed
    return client.post("/tasks/daily", headers={"X-Task-Secret": SECRET}).json()


def archive(client, database, item_id):
    run(client, database)  # warns
    change(database, item_id, expiry_warned_at=days_ago(8))
    run(client, database)


def emails_to(account):
    return [m for m in mailer.outbox if m["to"] == account["email"]]


def test_the_owner_is_warned_once_a_week_ahead(client, database):
    owner, item_id, _ = make_item(client, database, age=54)
    early, _, _ = make_item(client, database, age=52)
    mailer.outbox.clear()

    run(client, database)
    run(client, database)

    [email] = emails_to(owner)
    assert email["subject"] == "Still open? Black wallet"
    assert emails_to(early) == []
    seen = client.get(f"/items/{item_id}", headers=owner["headers"]).json()
    assert seen["archive_on"] and not seen["archived"]


def test_nothing_is_archived_before_a_full_weeks_notice(client, database):
    _, item_id, _ = make_item(client, database, age=200)

    run(client, database)
    run(client, database)
    assert "archived" not in stored(database, item_id)

    change(database, item_id, expiry_warned_at=days_ago(8))
    run(client, database)
    assert stored(database, item_id)["archived"] is True


def test_an_archived_item_leaves_browse_but_keeps_its_page(client, database):
    _, item_id, category = make_item(client, database, age=61)

    archive(client, database, item_id)

    listed = client.get("/items", params={"category": category}).json()["items"]
    page = client.get(f"/items/{item_id}")
    claim = client.post(
        f"/items/{item_id}/claims",
        json={"proof": "My initials are inside the wallet"},
        headers=make_account(client)["headers"],
    )
    assert listed == []
    assert page.json()["archived"] is True
    assert claim.status_code == 400


def test_a_waiting_claim_holds_archiving_back(client, database):
    _, item_id, _ = make_item(client, database, age=61)
    client.post(
        f"/items/{item_id}/claims",
        json={"proof": "My initials are inside the wallet"},
        headers=make_account(client)["headers"],
    )

    run(client, database)

    assert "expiry_warned_at" not in stored(database, item_id)


def test_demo_and_resolved_items_are_left_alone(client, database):
    demo, demo_item, _ = make_item(client, database, age=200)
    database.users.update_one({"_id": ObjectId(demo["id"])}, {"$set": {"demo": True}})
    _, resolved, _ = make_item(client, database, age=200)
    change(database, resolved, status="resolved")

    run(client, database)

    assert "expiry_warned_at" not in stored(database, demo_item)
    assert "expiry_warned_at" not in stored(database, resolved)


def test_renewing_brings_it_back_and_restarts_the_clock(client, database):
    owner, item_id, category = make_item(client, database, age=61)
    archive(client, database, item_id)

    response = client.post(f"/items/{item_id}/renew", headers=owner["headers"])
    run(client, database)

    assert response.json()["archived"] is False
    assert len(client.get("/items", params={"category": category}).json()["items"]) == 1
    assert "expiry_warned_at" not in stored(database, item_id)


def test_only_the_owner_renews_and_only_when_needed(client, database):
    owner, item_id, _ = make_item(client, database, age=1)
    stranger = make_account(client)

    def renew(account):
        return client.post(f"/items/{item_id}/renew", headers=account["headers"])

    assert renew(stranger).status_code == 403
    assert renew(owner).status_code == 400


def test_the_task_endpoint_needs_its_secret(client, monkeypatch):
    wrong = client.post("/tasks/daily", headers={"X-Task-Secret": "guess"})
    monkeypatch.delenv("TASK_SECRET")
    switched_off = client.post("/tasks/daily", headers={"X-Task-Secret": ""})

    assert wrong.status_code == 401
    assert switched_off.status_code == 404


def test_the_job_runs_only_once_a_day(client, database):
    assert run(client, database)["ran"] is True

    again = client.post("/tasks/daily", headers={"X-Task-Secret": SECRET})

    assert again.json()["ran"] is False