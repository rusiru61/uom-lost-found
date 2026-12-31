import pytest
from bson import ObjectId
from pymongo import MongoClient

from app.config import DATABASE_NAME, MONGO_URL
from tests.helpers import unique_user
from tests.test_chat import expect_closed, setup_chat, socket, token_of


@pytest.fixture
def database():
    mongo = MongoClient(MONGO_URL)
    yield mongo[DATABASE_NAME]
    mongo.close()


def make_account(client):
    user = unique_user()
    client.post("/auth/register", json=user)
    tokens = log_in(client, user).json()
    headers = {"Authorization": f"Bearer {tokens['access_token']}"}
    user_id = client.get("/me/profile", headers=headers).json()["id"]

    return {**user, "id": user_id, "headers": headers, "tokens": tokens}


def log_in(client, user, password=None):
    return client.post(
        "/auth/login",
        json={"email": user["email"], "password": password or user["password"]},
    )


def refresh(client, account):
    return client.post(
        "/auth/refresh",
        json={"refresh_token": account["tokens"]["refresh_token"]},
    )


@pytest.fixture
def admin(client, monkeypatch):
    account = make_account(client)
    monkeypatch.setenv("ADMIN_EMAILS", account["email"])
    return account


def ban(client, admin, user_id, reason="Posting scam listings"):
    return client.post(
        f"/admin/users/{user_id}/ban",
        json={"reason": reason},
        headers=admin["headers"],
    )


def unban(client, admin, user_id):
    return client.delete(f"/admin/users/{user_id}/ban", headers=admin["headers"])


def test_banning_stops_existing_tokens_at_once(client, admin):
    user = make_account(client)

    assert ban(client, admin, user["id"]).status_code == 200

    assert client.get("/me/profile", headers=user["headers"]).status_code == 401
    assert refresh(client, user).status_code == 401


def test_a_banned_user_cannot_log_in_and_is_told_why(client, admin):
    user = make_account(client)
    ban(client, admin, user["id"])

    response = log_in(client, user)

    assert response.status_code == 403
    assert "Posting scam listings" in response.json()["detail"]


def test_a_wrong_password_does_not_reveal_a_ban(client, admin):
    user = make_account(client)
    ban(client, admin, user["id"])

    response = log_in(client, user, password="WrongPassword1")

    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid credentials"


def test_banning_removes_sessions_and_push_devices(client, admin, database):
    user = make_account(client)
    database.push_subscriptions.insert_one(
        {"user_id": user["id"], "endpoint": f"https://example.com/{user['id']}"}
    )

    ban(client, admin, user["id"])

    assert database.sessions.count_documents({"user_id": user["id"]}) == 0
    assert database.push_subscriptions.count_documents({"user_id": user["id"]}) == 0


def test_the_ban_flag_alone_blocks_tokens_and_renewal(client, database):
    # Covers a login that slips in while the ban is being applied
    user = make_account(client)
    database.users.update_one(
        {"_id": ObjectId(user["id"])}, {"$set": {"banned": True}}
    )

    assert client.get("/me/profile", headers=user["headers"]).status_code == 401
    assert refresh(client, user).status_code == 401


def test_unbanning_allows_a_new_login_but_not_old_tokens(client, admin):
    user = make_account(client)
    ban(client, admin, user["id"])

    assert unban(client, admin, user["id"]).status_code == 200

    assert log_in(client, user).status_code == 200
    assert client.get("/me/profile", headers=user["headers"]).status_code == 401


def test_only_admins_can_ban_or_unban(client):
    user = make_account(client)
    other = make_account(client)

    assert ban(client, user, other["id"]).status_code == 403
    assert unban(client, user, other["id"]).status_code == 403


def test_admins_cannot_be_banned(client, admin, monkeypatch):
    second = make_account(client)
    monkeypatch.setenv("ADMIN_EMAILS", f"{admin['email']},{second['email']}")

    assert ban(client, admin, admin["id"]).status_code == 403
    assert ban(client, admin, second["id"]).status_code == 403


def test_a_ban_needs_a_reason(client, admin):
    user = make_account(client)

    assert ban(client, admin, user["id"], reason="   ").status_code == 422


def test_ban_and_unban_reject_wrong_states(client, admin):
    user = make_account(client)

    assert unban(client, admin, user["id"]).status_code == 400
    assert ban(client, admin, user["id"]).status_code == 200
    assert ban(client, admin, user["id"]).status_code == 400
    assert ban(client, admin, str(ObjectId())).status_code == 404


def test_bans_and_unbans_are_logged(client, admin, database):
    user = make_account(client)

    ban(client, admin, user["id"])
    unban(client, admin, user["id"])

    entries = list(database.admin_actions.find({"target_id": user["id"]}).sort("_id"))
    assert [e["action"] for e in entries] == ["ban_user", "unban_user"]
    assert entries[0]["admin_id"] == admin["id"]
    assert entries[0]["reason"] == "Posting scam listings"




def user_id_of(client, headers):
    return client.get("/me/profile", headers=headers).json()["id"]


def test_banning_closes_an_open_chat(client, admin):
    chat = setup_chat(client)
    claimant_id = user_id_of(client, chat["claimant"])

    with socket(client, chat["item_id"], token_of(chat["claimant"])) as ws:
        assert ws.receive_json() == {"type": "ready"}

        ban(client, admin, claimant_id)

        expect_closed(ws)


def test_logging_out_everywhere_closes_an_open_chat(client):
    chat = setup_chat(client)

    with socket(client, chat["item_id"], token_of(chat["owner"])) as ws:
        assert ws.receive_json() == {"type": "ready"}

        client.post("/auth/logout-all", headers=chat["owner"])

        expect_closed(ws)


def test_a_token_revoked_while_joining_never_gets_ready(client, monkeypatch):
    chat = setup_chat(client)
    answers = iter([user_id_of(client, chat["owner"]), None])

    async def valid_once(token):
        return next(answers)

    monkeypatch.setattr("app.utils.chat_socket.authenticate", valid_once)

    with socket(client, chat["item_id"], token_of(chat["owner"])) as ws:
        expect_closed(ws)