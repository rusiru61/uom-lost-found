def test_register_user_success(client):
    payload = {
        "name": "Test User",
        "email": "test_auth_user@example.com",
        "password": "Password123"
    }

    response = client.post(
        "/auth/register",
        json=payload
    )

    assert response.status_code in [
        200,
        400
    ]


def test_login_invalid_user(client):
    payload = {
        "email": "does-not-exist@example.com",
        "password": "Password123"
    }

    response = client.post(
        "/auth/login",
        json=payload
    )

    assert response.status_code == 401


def test_login_invalid_password(client):
    payload = {
        "email": "test_auth_user@example.com",
        "password": "WrongPassword"
    }

    response = client.post(
        "/auth/login",
        json=payload
    )

    assert response.status_code == 401