from tests.helpers import unique_user


def test_register_user_success(client):
    payload = unique_user()

    response = client.post(
        "/auth/register",
        json=payload
    )

    assert response.status_code == 200

    assert response.json() == {
        "message": "User registered successfully",
        "verification_required": False
    }


def test_duplicate_email_registration(client):
    payload = unique_user()

    client.post(
        "/auth/register",
        json=payload
    )

    response = client.post(
        "/auth/register",
        json=payload
    )

    assert response.status_code == 400


def test_login_success(client):
    payload = unique_user()

    client.post(
        "/auth/register",
        json=payload
    )

    response = client.post(
        "/auth/login",
        json={
            "email": payload["email"],
            "password": payload["password"]
        }
    )

    assert response.status_code == 200

    data = response.json()

    assert "access_token" in data
    assert data["token_type"] == "bearer"


def test_login_invalid_user(client):
    response = client.post(
        "/auth/login",
        json={
            "email": "unknown@example.com",
            "password": "Password123"
        }
    )

    assert response.status_code == 401


def test_login_invalid_password(client):
    payload = unique_user()

    client.post(
        "/auth/register",
        json=payload
    )

    response = client.post(
        "/auth/login",
        json={
            "email": payload["email"],
            "password": "WrongPassword"
        }
    )

    assert response.status_code == 401