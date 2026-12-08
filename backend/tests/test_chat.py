from contextlib import contextmanager

import pytest
from starlette.websockets import WebSocketDisconnect

from app.utils import mailer
from tests.helpers import item_payload, unique_user


@pytest.fixture(autouse=True)
def clear_outbox():
    mailer.outbox.clear()
    yield
    mailer.outbox.clear()


def make_user(client):
    user = unique_user()
    client.post("/auth/register", json=user)
    login = client.post(
        "/auth/login", json={"email": user["email"], "password": user["password"]}
    )
    return {"Authorization": f"Bearer {login.json()['access_token']}"}, user["email"]


def token_of(headers):
    return headers["Authorization"].split(" ", 1)[1]


def mail_to(email):
    return [m for m in mailer.outbox if m["to"] == email]


def setup_chat(client):
    """An item whose claim was approved, so owner and claimant may chat."""
    owner, owner_email = make_user(client)
    claimant, claimant_email = make_user(client)
    item_id = client.post("/items", json=item_payload(), headers=owner).json()["item_id"]
    claim_id = client.post(
        f"/items/{item_id}/claims", json={"proof": "It is mine"}, headers=claimant
    ).json()["id"]
    client.patch(f"/items/{item_id}/claims/{claim_id}/approve", headers=owner)
    mailer.outbox.clear()

    return {
        "item_id": item_id,
        "owner": owner,
        "owner_email": owner_email,
        "claimant": claimant,
        "claimant_email": claimant_email,
    }


def say(client, chat, who, text):
    return client.post(
        f"/items/{chat['item_id']}/chat", json={"text": text}, headers=chat[who]
    )


@contextmanager
def socket(client, item_id, token, origin=None):
    headers = {"origin": origin} if origin else {}
    with client.websocket_connect(
        f"/items/{item_id}/chat/ws", headers=headers
    ) as ws:
        ws.send_json({"type": "auth", "token": token})
        yield ws


def expect_closed(ws):
    with pytest.raises(WebSocketDisconnect) as closed:
        ws.receive_json()
    assert closed.value.code == 4401


def test_both_parties_can_chat_and_read_history(client):
    chat = setup_chat(client)

    assert say(client, chat, "owner", "Hi, I have your item").status_code == 200
    assert say(client, chat, "claimant", "Great, where can we meet?").status_code == 200

    for who in ("owner", "claimant"):
        page = client.get(f"/items/{chat['item_id']}/chat", headers=chat[who]).json()
        assert [m["text"] for m in page["messages"]] == [
            "Hi, I have your item",
            "Great, where can we meet?",
        ]
        assert page["has_more"] is False


def test_strangers_cannot_read_or_send(client):
    chat = setup_chat(client)
    stranger, _ = make_user(client)
    url = f"/items/{chat['item_id']}/chat"

    assert client.get(url, headers=stranger).status_code == 403
    assert client.post(url, json={"text": "hi"}, headers=stranger).status_code == 403


def test_pending_claimant_cannot_chat(client):
    owner, _ = make_user(client)
    claimant, _ = make_user(client)
    item_id = client.post("/items", json=item_payload(), headers=owner).json()["item_id"]
    client.post(f"/items/{item_id}/claims", json={"proof": "Mine"}, headers=claimant)

    assert client.get(f"/items/{item_id}/chat", headers=claimant).status_code == 403


def test_chat_is_closed_until_a_claim_is_approved(client):
    owner, _ = make_user(client)
    item_id = client.post("/items", json=item_payload(), headers=owner).json()["item_id"]

    assert client.get(f"/items/{item_id}/chat", headers=owner).status_code == 404


def test_message_validation(client):
    chat = setup_chat(client)

    assert say(client, chat, "owner", "   ").status_code == 422
    assert say(client, chat, "owner", "x" * 1001).status_code == 422


def test_history_paginates_with_before_cursor(client):
    chat = setup_chat(client)
    for i in range(5):
        say(client, chat, "owner", f"message {i}")
    url = f"/items/{chat['item_id']}/chat"

    latest = client.get(f"{url}?limit=2", headers=chat["owner"]).json()
    assert [m["text"] for m in latest["messages"]] == ["message 3", "message 4"]
    assert latest["has_more"] is True

    cursor = latest["messages"][0]["id"]
    older = client.get(f"{url}?limit=2&before={cursor}", headers=chat["owner"]).json()
    assert [m["text"] for m in older["messages"]] == ["message 1", "message 2"]
    assert older["has_more"] is True

    cursor = older["messages"][0]["id"]
    oldest = client.get(f"{url}?limit=2&before={cursor}", headers=chat["owner"]).json()
    assert [m["text"] for m in oldest["messages"]] == ["message 0"]
    assert oldest["has_more"] is False


def test_chat_requires_login(client):
    assert client.get("/items/abc/chat").status_code in (401, 403)
    assert client.post("/items/abc/chat", json={"text": "hi"}).status_code in (401, 403)


def test_websocket_pushes_new_messages(client):
    chat = setup_chat(client)

    with socket(client, chat["item_id"], token_of(chat["claimant"])) as ws:
        assert ws.receive_json() == {"type": "ready"}

        ws.send_text("ping")
        assert ws.receive_text() == "pong"

        sent = say(client, chat, "owner", "Hello there").json()
        pushed = ws.receive_json()

        assert pushed["type"] == "message"
        assert pushed["message"]["id"] == sent["id"]
        assert pushed["message"]["text"] == "Hello there"


def test_websocket_rejects_bad_token(client):
    chat = setup_chat(client)

    with socket(client, chat["item_id"], "not-a-token") as ws:
        expect_closed(ws)


def test_websocket_rejects_strangers(client):
    chat = setup_chat(client)
    stranger, _ = make_user(client)

    with socket(client, chat["item_id"], token_of(stranger)) as ws:
        expect_closed(ws)


def test_websocket_rejects_unknown_origin(client):
    chat = setup_chat(client)

    with socket(
        client, chat["item_id"], token_of(chat["owner"]), origin="https://evil.example"
    ) as ws:
        expect_closed(ws)


def test_offline_recipient_gets_one_email_per_burst(client):
    chat = setup_chat(client)

    say(client, chat, "owner", "First message")
    say(client, chat, "owner", "Second message")

    inbox = mail_to(chat["claimant_email"])
    assert len(inbox) == 1
    assert "New message about" in inbox[0]["subject"]
    assert "First message" not in inbox[0]["text"]


def test_no_email_when_recipient_is_connected(client):
    chat = setup_chat(client)

    with socket(client, chat["item_id"], token_of(chat["claimant"])) as ws:
        assert ws.receive_json() == {"type": "ready"}
        say(client, chat, "owner", "Are you there?")
        assert ws.receive_json()["type"] == "message"

    assert mail_to(chat["claimant_email"]) == []