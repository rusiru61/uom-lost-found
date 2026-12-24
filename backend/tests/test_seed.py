import os
import subprocess
import sys
from pathlib import Path

import pytest

BACKEND = Path(__file__).resolve().parents[1]
PASSWORD = "DemoPass123"
FINDER = "demo.finder@example.com"
OWNER = "demo.owner@example.com"
ADMIN = "demo.admin@example.com"


def run_seed(*flags):
    return subprocess.run(
        [sys.executable, "-m", "scripts.seed", "--yes", *flags],
        cwd=BACKEND,
        env={**os.environ, "DATABASE_NAME": "uom_lost_found_test"},
        capture_output=True,
        text=True,
        timeout=120,
    )


def login(client, email):
    response = client.post("/auth/login", json={"email": email, "password": PASSWORD})
    assert response.status_code == 200, response.text
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


@pytest.fixture(scope="module")
def seeded():
    result = run_seed("--reset")
    assert result.returncode == 0, result.stderr
    return result


def test_demo_accounts_can_log_in_and_never_get_emails(client, seeded):
    profile = client.get("/me/profile", headers=login(client, FINDER)).json()

    assert profile["name"] == "Nimal Perera"
    assert profile["email_notifications"] is False
    assert profile["is_admin"] is False


def test_finder_has_a_claim_to_review(client, seeded):
    finder = login(client, FINDER)
    items = client.get("/me/items?page_size=100", headers=finder).json()["items"]
    id_card = next(i for i in items if i["title"].startswith("Student ID card"))

    assert id_card["pending_claims"] == 1

    claims = client.get(f"/items/{id_card['id']}/claims", headers=finder).json()
    assert claims["total"] == 1
    assert claims["items"][0]["status"] == "pending"
    assert claims["items"][0]["answer"]


def test_a_completed_handover_with_chat_is_included(client, seeded):
    owner = login(client, OWNER)
    claims = client.get("/me/claims?page_size=100", headers=owner).json()["items"]
    approved = next(c for c in claims if c["status"] == "approved")
    item_id = approved["item"]["id"]

    assert approved["item"]["title"] == "Casio fx-991EX calculator"
    assert approved["item"]["status"] == "resolved"

    handover = client.get(f"/items/{item_id}/handover", headers=owner).json()
    assert handover["your_role"] == "claimant"
    assert handover["contact"]["name"] == "Nimal Perera"

    chat = client.get(f"/items/{item_id}/chat", headers=owner).json()
    assert len(chat["messages"]) == 3


def test_marketplace_has_free_and_sold_listings(client, seeded):
    owner_listings = client.get(
        "/me/listings?page_size=100", headers=login(client, OWNER)
    ).json()["items"]
    finder_listings = client.get(
        "/me/listings?page_size=100", headers=login(client, FINDER)
    ).json()["items"]

    assert any(listing["price"] == 0 for listing in owner_listings)
    assert any(listing["status"] == "sold" for listing in finder_listings)
    assert len(owner_listings) + len(finder_listings) == 9


def test_each_demo_user_has_one_unread_conversation(client, seeded):
    for email in (FINDER, OWNER):
        headers = login(client, email)

        count = client.get("/conversations/unread-count", headers=headers).json()
        inbox = client.get("/conversations", headers=headers).json()

        assert count == {"count": 1}
        assert inbox["total"] == 2


def test_admin_has_a_reported_comment_to_review(client, seeded, monkeypatch):
    monkeypatch.setenv("ADMIN_EMAILS", ADMIN)
    admin = login(client, ADMIN)

    reports = client.get("/admin/reports?status=open&page_size=100", headers=admin)
    spam = [
        r
        for r in reports.json()["items"]
        if r["target_type"] == "comment"
        and r["target"]
        and "followers" in r["target"]["text"]
    ]

    assert len(spam) == 1
    assert spam[0]["reason"] == "spam"


def test_seeding_twice_needs_reset_and_reset_replaces_cleanly(client, seeded):
    def finder_item_total():
        finder = login(client, FINDER)
        return client.get("/me/items", headers=finder).json()["total"]

    before = finder_item_total()

    refused = run_seed()
    assert refused.returncode != 0
    assert "--reset" in refused.stderr

    replaced = run_seed("--reset")
    assert replaced.returncode == 0, replaced.stderr
    assert finder_item_total() == before


def test_finder_has_an_unread_alert_for_the_lost_charger(client, seeded):
    finder = login(client, FINDER)

    count = client.get("/me/alerts/unread-count", headers=finder).json()
    alerts = client.get("/me/alerts", headers=finder).json()

    assert count == {"count": 1}
    assert alerts["items"][0]["item"]["title"] == "Black Dell laptop charger"
    assert alerts["items"][0]["unread"] is True