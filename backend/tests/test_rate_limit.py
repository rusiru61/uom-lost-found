import pytest

from app.utils.rate_limit import limiter, storage_uri
from tests.helpers import auth_headers, item_payload


@pytest.fixture
def limits_on():
    limiter.enabled = True
    limiter.reset()
    yield
    limiter.enabled = False
    limiter.reset()


def test_login_is_rate_limited(client, limits_on):
    payload = {"email": "nobody@example.com", "password": "wrongpass123"}

    codes = [client.post("/auth/login", json=payload).status_code for _ in range(11)]

    assert codes[:10] == [401] * 10
    assert codes[10] == 429


def test_rate_limit_response_uses_detail_field(client, limits_on):
    payload = {"email": "nobody@example.com", "password": "wrongpass123"}

    for _ in range(10):
        client.post("/auth/login", json=payload)
    response = client.post("/auth/login", json=payload)

    assert response.status_code == 429
    assert "Too many requests" in response.json()["detail"]


def test_item_limit_is_per_user_not_per_ip(client, limits_on):
    heavy_user = auth_headers(client)
    other_user = auth_headers(client)

    codes = [
        client.post("/items", json=item_payload(), headers=heavy_user).status_code
        for _ in range(21)
    ]
    assert codes[20] == 429

    # Same IP, different account: not blocked
    response = client.post("/items", json=item_payload(), headers=other_user)
    assert response.status_code == 200


def test_rate_limits_live_in_memory_without_redis():
    assert storage_uri(None) == "memory://"
    assert storage_uri("") == "memory://"


def test_rate_limits_use_redis_when_configured():
    assert storage_uri("redis://localhost:6379/0") == "redis://localhost:6379/0"