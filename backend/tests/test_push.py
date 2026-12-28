import json
import time
from types import SimpleNamespace
from uuid import uuid4

import pytest
from pywebpush import WebPushException

from app.services import push
from tests.helpers import item_payload, listing_payload, unique_user

PUBLIC = "B" + "p" * 86
PRIVATE = "private-key-for-tests"


class FakeWebPush:
    """Stands in for the browsers' push services."""

    def __init__(self):
        self.calls = []
        self.status_for = {}  # device address -> the failure status it should answer with

    def __call__(self, subscription_info, data=None, **options):
        endpoint = subscription_info["endpoint"]
        self.calls.append(
            {"endpoint": endpoint, "payload": json.loads(data), "options": options}
        )

        status = self.status_for.get(endpoint)
        if status:
            raise WebPushException(
                "push failed", response=SimpleNamespace(status_code=status)
            )

    def to(self, endpoint):
        return [c for c in self.calls if c["endpoint"] == endpoint]


@pytest.fixture
def pushes(monkeypatch):
    monkeypatch.setenv("VAPID_PUBLIC_KEY", PUBLIC)
    monkeypatch.setenv("VAPID_PRIVATE_KEY", PRIVATE)
    fake = FakeWebPush()
    monkeypatch.setattr(push, "webpush", fake)
    return fake


def register(client):
    user = unique_user()
    client.post("/auth/register", json=user)
    login = client.post(
        "/auth/login", json={"email": user["email"], "password": user["password"]}
    )
    return user, {"Authorization": f"Bearer {login.json()['access_token']}"}


def make_user(client):
    return register(client)[1]


def device(host="https://fcm.googleapis.com/fcm/send/"):
    return {
        "endpoint": f"{host}{uuid4().hex}",
        "keys": {"p256dh": "B" + "x" * 86, "auth": "a" * 22},
    }


def subscribe(client, headers, sub):
    return client.post("/me/push-subscriptions", json=sub, headers=headers)


def send_test_push(client, headers):
    return client.post("/me/push-test", headers=headers)


def test_push_is_off_until_keys_are_configured(client):
    assert client.get("/push/config").json() == {"enabled": False, "public_key": None}


def test_config_shares_only_the_public_key(client, pushes):
    response = client.get("/push/config")

    assert response.json() == {"enabled": True, "public_key": PUBLIC}
    assert PRIVATE not in response.text


def test_subscribing_needs_a_login(client, pushes):
    response = client.post("/me/push-subscriptions", json=device())

    assert response.status_code in (401, 403)


def test_subscribing_needs_the_server_to_be_configured(client):
    user = make_user(client)

    response = subscribe(client, user, device())

    assert response.status_code == 503
    assert response.json()["detail"] == "Notifications aren't available on this server."


def test_subscribe_and_unsubscribe_a_device(client, pushes):
    user = make_user(client)
    phone = device()

    assert subscribe(client, user, phone).status_code == 200
    assert send_test_push(client, user).json() == {"devices": 1}

    removed = client.post(
        "/me/push-subscriptions/unsubscribe",
        json={"endpoint": phone["endpoint"]},
        headers=user,
    )

    assert removed.status_code == 200
    assert send_test_push(client, user).json() == {"devices": 0}


def test_a_device_handed_to_a_new_user_stops_notifying_the_old_one(client, pushes):
    first, second = make_user(client), make_user(client)
    shared_computer = device()

    subscribe(client, first, shared_computer)
    subscribe(client, second, shared_computer)

    assert send_test_push(client, first).json() == {"devices": 0}
    assert send_test_push(client, second).json() == {"devices": 1}


def test_only_real_push_services_are_accepted(client, pushes):
    user = make_user(client)
    bad = [
        "http://fcm.googleapis.com/fcm/send/abc",
        "https://evil.example/fcm.googleapis.com/abc",
        "https://fcm.googleapis.com@evil.example/abc",
        "https://fcm.googleapis.com.evil.example/abc",
        "https://localhost/abc",
        "https://169.254.169.254/latest/meta-data",
    ]
    good = [
        "https://fcm.googleapis.com/fcm/send/",
        "https://updates.push.services.mozilla.com/wpush/v2/",
        "https://web.push.apple.com/",
        "https://wns2-par02p.notify.windows.com/w/",
    ]

    for endpoint in bad:
        sub = {**device(), "endpoint": f"{endpoint}{uuid4().hex}"}
        assert subscribe(client, user, sub).status_code == 400, endpoint
    assert send_test_push(client, user).json() == {"devices": 0}

    for prefix in good:
        assert subscribe(client, user, device(prefix)).status_code == 200, prefix


def test_at_most_five_devices_per_person(client, pushes):
    user = make_user(client)
    devices = []

    for _ in range(6):
        devices.append(device())
        assert subscribe(client, user, devices[-1]).status_code == 200
        time.sleep(0.01)

    assert send_test_push(client, user).json() == {"devices": 5}
    assert pushes.to(devices[0]["endpoint"]) == []  # the oldest was dropped
    assert len(pushes.to(devices[5]["endpoint"])) == 1


def test_you_cannot_remove_someone_elses_device(client, pushes):
    owner, other = make_user(client), make_user(client)
    phone = device()
    subscribe(client, owner, phone)

    client.post(
        "/me/push-subscriptions/unsubscribe",
        json={"endpoint": phone["endpoint"]},
        headers=other,
    )

    assert send_test_push(client, owner).json() == {"devices": 1}


def test_the_test_notification_reaches_every_device(client, pushes):
    user = make_user(client)
    phone, laptop = device(), device()
    subscribe(client, user, phone)
    subscribe(client, user, laptop)

    assert send_test_push(client, user).json() == {"devices": 2}

    first = pushes.calls[0]
    assert first["payload"]["title"] == "Notifications are working"
    assert first["options"]["vapid_private_key"] == PRIVATE
    assert first["options"]["vapid_claims"] == {"sub": "mailto:admin@example.com"}
    assert first["options"]["ttl"] == 3600


def test_dead_devices_are_removed_and_other_failures_keep_the_device(client, pushes):
    user = make_user(client)
    gone, flaky, healthy = device(), device(), device()
    for d in (gone, flaky, healthy):
        subscribe(client, user, d)
    pushes.status_for = {gone["endpoint"]: 410, flaky["endpoint"]: 500}

    assert send_test_push(client, user).json() == {"devices": 1}
    assert send_test_push(client, user).json() == {"devices": 1}

    assert len(pushes.to(gone["endpoint"])) == 1  # tried once, then forgotten
    assert len(pushes.to(flaky["endpoint"])) == 2  # a hiccup isn't the end of the device


def test_a_new_claim_pushes_to_the_owner_without_private_details(client, pushes):
    owner, claimant = make_user(client), make_user(client)
    phone = device()
    subscribe(client, owner, phone)
    item_id = client.post("/items", json=item_payload(), headers=owner).json()["item_id"]

    client.post(
        f"/items/{item_id}/claims",
        json={"proof": "very secret proof words"},
        headers=claimant,
    )

    [call] = pushes.to(phone["endpoint"])
    assert call["payload"]["title"] == "Someone claimed your item"
    assert call["payload"]["url"] == f"/items/{item_id}"
    assert "secret" not in json.dumps(call["payload"])


def test_a_marketplace_message_pushes_to_an_offline_seller(client, pushes):
    seller, buyer = make_user(client), make_user(client)
    phone = device()
    subscribe(client, seller, phone)
    listing_id = client.post(
        "/listings", json=listing_payload(), headers=seller
    ).json()["listing_id"]

    started = client.post(
        f"/listings/{listing_id}/conversations",
        json={"text": "Is this still available?"},
        headers=buyer,
    ).json()

    [call] = pushes.to(phone["endpoint"])
    assert call["payload"]["title"] == "New message"
    assert call["payload"]["url"] == f"/messages/{started['conversation_id']}"
    assert "Engineering Mathematics textbook" in call["payload"]["body"]
    assert "still available" not in json.dumps(call["payload"])


def test_logging_out_everywhere_removes_devices(client, pushes):
    user, headers = register(client)
    subscribe(client, headers, device())

    assert client.post("/auth/logout-all", headers=headers).status_code == 200

    login = client.post(
        "/auth/login", json={"email": user["email"], "password": user["password"]}
    )
    fresh = {"Authorization": f"Bearer {login.json()['access_token']}"}
    assert send_test_push(client, fresh).json() == {"devices": 0}


def test_nobody_is_pushed_without_a_device(client, pushes):
    owner, claimant = make_user(client), make_user(client)
    item_id = client.post("/items", json=item_payload(), headers=owner).json()["item_id"]

    client.post(f"/items/{item_id}/claims", json={"proof": "It is mine"}, headers=claimant)

    assert pushes.calls == []