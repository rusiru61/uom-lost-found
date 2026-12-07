import re
from uuid import uuid4

import pytest

from app.utils import mailer
from tests.helpers import unique_user


@pytest.fixture
def verification_on(monkeypatch):
    monkeypatch.setenv("REQUIRE_EMAIL_VERIFICATION", "true")
    mailer.outbox.clear()
    yield
    mailer.outbox.clear()


def register(client, user):
    return client.post("/auth/register", json=user)


def login(client, user, password=None):
    return client.post(
        "/auth/login",
        json={"email": user["email"], "password": password or user["password"]},
    )


def messages_to(email):
    return [m for m in mailer.outbox if m["to"] == email]


def last_token(email):
    return re.search(r"token=([\w-]+)", messages_to(email)[-1]["text"]).group(1)


def verify(client, token):
    return client.post("/auth/verify-email", json={"token": token})


def test_register_requires_verification_before_login(client, verification_on):
    user = unique_user()

    response = register(client, user)

    assert response.status_code == 200
    assert response.json()["verification_required"] is True
    assert login(client, user).status_code == 403

    assert verify(client, last_token(user["email"])).status_code == 200
    assert login(client, user).status_code == 200


def test_verification_token_is_single_use(client, verification_on):
    user = unique_user()
    register(client, user)
    token = last_token(user["email"])

    assert verify(client, token).status_code == 200
    assert verify(client, token).status_code == 400


def test_invalid_verification_token_is_rejected(client, verification_on):
    assert verify(client, "x" * 30).status_code == 400


def test_unverified_login_checks_password_first(client, verification_on):
    user = unique_user()
    register(client, user)

    assert login(client, user, password="WrongPassword1").status_code == 401


def test_resend_invalidates_old_link(client, verification_on):
    user = unique_user()
    register(client, user)
    first = last_token(user["email"])

    response = client.post("/auth/resend-verification", json={"email": user["email"]})
    second = last_token(user["email"])

    assert response.status_code == 200
    assert first != second
    assert verify(client, first).status_code == 400
    assert verify(client, second).status_code == 200


def test_resend_for_unknown_email_is_silent(client, verification_on):
    email = f"nobody_{uuid4().hex}@example.com"

    response = client.post("/auth/resend-verification", json={"email": email})

    assert response.status_code == 200
    assert messages_to(email) == []


def test_password_reset_flow(client, verification_on):
    user = unique_user()
    register(client, user)
    verify(client, last_token(user["email"]))

    client.post("/auth/forgot-password", json={"email": user["email"]})
    token = last_token(user["email"])

    response = client.post(
        "/auth/reset-password", json={"token": token, "password": "NewPassword456"}
    )

    assert response.status_code == 200
    assert login(client, user).status_code == 401
    assert login(client, user, password="NewPassword456").status_code == 200


def test_forgot_password_unknown_email_is_silent(client, verification_on):
    email = f"nobody_{uuid4().hex}@example.com"

    response = client.post("/auth/forgot-password", json={"email": email})

    assert response.status_code == 200
    assert messages_to(email) == []


def test_reset_rejects_bad_token_and_short_password(client, verification_on):
    bad_token = client.post(
        "/auth/reset-password", json={"token": "y" * 30, "password": "NewPassword456"}
    )
    short_password = client.post(
        "/auth/reset-password", json={"token": "y" * 30, "password": "short"}
    )

    assert bad_token.status_code == 400
    assert short_password.status_code == 422


def test_domain_restriction(client, monkeypatch):
    monkeypatch.setenv("ALLOWED_EMAIL_DOMAINS", "uom.lk")

    def attempt(address):
        return register(
            client, {"name": "Student", "email": address, "password": "Password123"}
        )

    tag = uuid4().hex
    assert attempt(f"s{tag}@gmail.com").status_code == 400
    assert attempt(f"s{tag}@uom.lk").status_code == 200
    assert attempt(f"t{tag}@students.uom.lk").status_code == 200


def test_unverified_signup_can_be_taken_over(client, verification_on):
    user = unique_user()
    register(client, user)
    takeover = {**user, "password": "DifferentPass789"}

    assert register(client, takeover).status_code == 200
    verify(client, last_token(user["email"]))

    assert login(client, user).status_code == 401
    assert login(client, takeover).status_code == 200


def test_check_reset_token_accepts_live_link_without_using_it(client, verification_on):
    user = unique_user()
    register(client, user)
    verify(client, last_token(user["email"]))
    client.post("/auth/forgot-password", json={"email": user["email"]})
    token = last_token(user["email"])

    assert client.post("/auth/check-reset-token", json={"token": token}).status_code == 200

    # Checking didn't use the link up
    response = client.post(
        "/auth/reset-password", json={"token": token, "password": "NewPassword456"}
    )
    assert response.status_code == 200


def test_check_reset_token_rejects_used_link(client, verification_on):
    user = unique_user()
    register(client, user)
    verify(client, last_token(user["email"]))
    client.post("/auth/forgot-password", json={"email": user["email"]})
    token = last_token(user["email"])
    client.post(
        "/auth/reset-password", json={"token": token, "password": "NewPassword456"}
    )

    assert client.post("/auth/check-reset-token", json={"token": token}).status_code == 400


def test_check_reset_token_rejects_unknown_token(client, verification_on):
    response = client.post("/auth/check-reset-token", json={"token": "z" * 30})

    assert response.status_code == 400