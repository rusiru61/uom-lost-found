import re
from datetime import UTC, datetime, timedelta

import pytest
from bson import ObjectId
from pymongo import MongoClient

from app.config import DATABASE_NAME, MONGO_URL
from app.utils import mailer
from app.utils.security import create_access_token
from tests.helpers import unique_user


@pytest.fixture
def mongo():
    mongo_client = MongoClient(MONGO_URL)
    yield mongo_client[DATABASE_NAME]
    mongo_client.close()


def log_in(client, user):
    return client.post(
        "/auth/login", json={"email": user["email"], "password": user["password"]}
    )


def login_new_user(client):
    user = unique_user()
    client.post("/auth/register", json=user)
    response = log_in(client, user)
    assert response.status_code == 200, response.text
    return user, response.json()


def bearer(tokens):
    return {"Authorization": f"Bearer {tokens['access_token']}"}


def refresh(client, tokens):
    return client.post("/auth/refresh", json={"refresh_token": tokens["refresh_token"]})


def profile(client, tokens):
    return client.get("/me/profile", headers=bearer(tokens))


def test_login_returns_a_pair_of_tokens(client):
    _, tokens = login_new_user(client)

    assert tokens["token_type"] == "bearer"
    assert tokens["access_token"] and tokens["refresh_token"]
    assert tokens["expires_in"] > 0
    assert profile(client, tokens).status_code == 200


def test_refreshing_gives_a_new_working_pair(client):
    _, tokens = login_new_user(client)

    response = refresh(client, tokens)

    assert response.status_code == 200
    new = response.json()
    assert new["refresh_token"] != tokens["refresh_token"]
    assert profile(client, new).status_code == 200


def test_each_refresh_can_be_followed_by_another(client):
    _, tokens = login_new_user(client)

    for _ in range(3):
        response = refresh(client, tokens)
        assert response.status_code == 200
        tokens = response.json()

    assert profile(client, tokens).status_code == 200


def test_reusing_an_old_refresh_token_closes_the_whole_session(client):
    _, old = login_new_user(client)
    newest = refresh(client, old).json()

    assert refresh(client, old).status_code == 401  # a spent token comes back
    assert refresh(client, newest).status_code == 401  # so the whole family ends


def test_a_quick_retry_with_the_old_token_is_forgiven(client, monkeypatch):
    monkeypatch.setenv("REFRESH_REUSE_GRACE_SECONDS", "30")
    _, old = login_new_user(client)

    assert refresh(client, old).status_code == 200
    assert refresh(client, old).status_code == 200


def test_unknown_refresh_tokens_are_rejected(client):
    response = client.post("/auth/refresh", json={"refresh_token": "x" * 64})

    assert response.status_code == 401


def test_expired_refresh_tokens_are_rejected(client, mongo):
    _, tokens = login_new_user(client)
    user_id = profile(client, tokens).json()["id"]
    mongo.sessions.update_many(
        {"user_id": user_id},
        {"$set": {"expires_at": datetime.now(UTC) - timedelta(days=1)}},
    )

    assert refresh(client, tokens).status_code == 401


def test_logging_out_ends_the_session(client):
    _, tokens = login_new_user(client)

    out = client.post("/auth/logout", json={"refresh_token": tokens["refresh_token"]})

    assert out.status_code == 200
    assert refresh(client, tokens).status_code == 401

    # Logging out with a token the server doesn't know is harmless
    unknown = client.post("/auth/logout", json={"refresh_token": "y" * 64})
    assert unknown.status_code == 200


def test_logging_out_one_device_leaves_the_others(client):
    user, phone = login_new_user(client)
    laptop = log_in(client, user).json()

    client.post("/auth/logout", json={"refresh_token": phone["refresh_token"]})

    assert refresh(client, phone).status_code == 401
    assert refresh(client, laptop).status_code == 200


def test_logging_out_everywhere_ends_every_session_at_once(client):
    user, phone = login_new_user(client)
    laptop = log_in(client, user).json()

    assert client.post("/auth/logout-all", headers=bearer(phone)).status_code == 200

    assert profile(client, phone).status_code == 401
    assert profile(client, laptop).status_code == 401
    assert refresh(client, phone).status_code == 401
    assert refresh(client, laptop).status_code == 401

    again = log_in(client, user)
    assert again.status_code == 200
    assert profile(client, again.json()).status_code == 200


def test_resetting_the_password_logs_out_every_device(client):
    mailer.outbox.clear()
    user, tokens = login_new_user(client)
    client.post("/auth/forgot-password", json={"email": user["email"]})
    email = [m for m in mailer.outbox if m["to"] == user["email"]][-1]
    reset_token = re.search(r"token=([\w-]+)", email["text"]).group(1)

    reset = client.post(
        "/auth/reset-password", json={"token": reset_token, "password": "NewPassword456"}
    )

    assert reset.status_code == 200
    assert profile(client, tokens).status_code == 401
    assert refresh(client, tokens).status_code == 401

    fresh = client.post(
        "/auth/login", json={"email": user["email"], "password": "NewPassword456"}
    )
    assert fresh.status_code == 200
    assert profile(client, fresh.json()).status_code == 200


def test_tokens_of_deleted_accounts_stop_working(client, mongo):
    _, tokens = login_new_user(client)
    user_id = profile(client, tokens).json()["id"]

    mongo.users.delete_one({"_id": ObjectId(user_id)})

    assert profile(client, tokens).status_code == 401
    assert refresh(client, tokens).status_code == 401


def test_older_tokens_without_a_version_keep_working(client):
    _, tokens = login_new_user(client)
    user_id = profile(client, tokens).json()["id"]
    legacy = create_access_token({"sub": user_id})

    response = client.get("/me/profile", headers={"Authorization": f"Bearer {legacy}"})

    assert response.status_code == 200


def test_malformed_refresh_requests_are_rejected(client):
    assert client.post("/auth/refresh", json={"refresh_token": "short"}).status_code == 422
    assert client.post("/auth/refresh", json={}).status_code == 422