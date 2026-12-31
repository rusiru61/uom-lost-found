from contextlib import contextmanager

import pytest
from starlette.websockets import WebSocketDisconnect

from app.utils import mailer
from tests.helpers import listing_payload, unique_user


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


def post_listing(client, headers, **overrides):
    response = client.post(
        "/listings", json=listing_payload(**overrides), headers=headers
    )
    return response.json()["listing_id"]


def start(client, listing_id, headers, text="Is this still available?"):
    return client.post(
        f"/listings/{listing_id}/conversations", json={"text": text}, headers=headers
    )


def say(client, conversation_id, headers, text):
    return client.post(
        f"/conversations/{conversation_id}/messages",
        json={"text": text},
        headers=headers,
    )


def history(client, conversation_id, headers, **params):
    return client.get(
        f"/conversations/{conversation_id}/messages", params=params, headers=headers
    )


def setup_conversation(client, text="Is this still available?"):
    """A listing with one conversation: the buyer has sent the first message."""
    seller, seller_email = make_user(client)
    buyer, buyer_email = make_user(client)
    listing_id = post_listing(client, seller)
    conversation_id = start(client, listing_id, buyer, text).json()["conversation_id"]
    mailer.outbox.clear()

    return {
        "listing_id": listing_id,
        "conversation_id": conversation_id,
        "seller": seller,
        "seller_email": seller_email,
        "buyer": buyer,
        "buyer_email": buyer_email,
    }


@contextmanager
def socket(client, conversation_id, token, origin=None):
    headers = {"origin": origin} if origin else {}
    with client.websocket_connect(
        f"/conversations/{conversation_id}/ws", headers=headers
    ) as ws:
        ws.send_json({"type": "auth", "token": token})
        yield ws


def expect_closed(ws):
    with pytest.raises(WebSocketDisconnect) as closed:
        ws.receive_json()
    assert closed.value.code == 4401


def test_buyer_starts_a_conversation_and_seller_reads_it(client):
    seller, _ = make_user(client)
    buyer, _ = make_user(client)
    listing_id = post_listing(client, seller)

    response = start(client, listing_id, buyer, "Is this still available?")

    assert response.status_code == 200
    body = response.json()
    assert body["message"]["text"] == "Is this still available?"
    page = history(client, body["conversation_id"], seller).json()
    assert [m["text"] for m in page["messages"]] == ["Is this still available?"]
    assert page["messages"][0]["sender_id"] == body["message"]["sender_id"]


def test_messaging_again_reuses_the_same_conversation(client):
    seller, _ = make_user(client)
    buyer, _ = make_user(client)
    listing_id = post_listing(client, seller)

    first = start(client, listing_id, buyer, "Is this still available?").json()
    second = start(client, listing_id, buyer, "Can we meet tomorrow?").json()

    assert second["conversation_id"] == first["conversation_id"]
    texts = [m["text"] for m in history(client, first["conversation_id"], buyer).json()["messages"]]
    assert texts == ["Is this still available?", "Can we meet tomorrow?"]


def test_each_buyer_gets_their_own_conversation(client):
    seller, _ = make_user(client)
    buyer_a, _ = make_user(client)
    buyer_b, _ = make_user(client)
    listing_id = post_listing(client, seller)

    a = start(client, listing_id, buyer_a).json()["conversation_id"]
    b = start(client, listing_id, buyer_b).json()["conversation_id"]

    assert a != b
    inbox = client.get("/conversations", headers=seller).json()
    assert inbox["total"] == 2
    assert {c["id"] for c in inbox["items"]} == {a, b}


def test_you_cannot_message_yourself_about_your_own_listing(client):
    seller, _ = make_user(client)
    listing_id = post_listing(client, seller)

    response = start(client, listing_id, seller)

    assert response.status_code == 400
    assert response.json()["detail"] == "You can't message yourself about your own listing."


def test_sold_listings_take_no_new_conversations_but_existing_ones_continue(client):
    seller, _ = make_user(client)
    buyer_a, _ = make_user(client)
    buyer_b, _ = make_user(client)
    listing_id = post_listing(client, seller)
    first = start(client, listing_id, buyer_a).json()
    client.patch(f"/listings/{listing_id}/status", json={"status": "sold"}, headers=seller)

    late = start(client, listing_id, buyer_b)

    assert late.status_code == 400
    assert late.json()["detail"] == "This listing has been sold."
    assert say(client, first["conversation_id"], buyer_a, "Still happy to buy").status_code == 200


def test_starting_on_a_missing_listing_is_404(client):
    buyer, _ = make_user(client)

    assert start(client, "not-an-id", buyer).status_code == 404


def test_both_parties_chat_and_history_paginates(client):
    chat = setup_conversation(client, text="m0")
    cid = chat["conversation_id"]
    for number, who in enumerate(["seller", "buyer", "seller", "buyer"], start=1):
        say(client, cid, chat[who], f"m{number}")

    latest = history(client, cid, chat["seller"], limit=2).json()
    assert [m["text"] for m in latest["messages"]] == ["m3", "m4"]
    assert latest["has_more"] is True

    older = history(client, cid, chat["seller"], limit=2, before=latest["messages"][0]["id"]).json()
    assert [m["text"] for m in older["messages"]] == ["m1", "m2"]
    assert older["has_more"] is True

    oldest = history(client, cid, chat["seller"], limit=2, before=older["messages"][0]["id"]).json()
    assert [m["text"] for m in oldest["messages"]] == ["m0"]
    assert oldest["has_more"] is False


def test_strangers_cannot_see_or_join_a_conversation(client):
    chat = setup_conversation(client)
    stranger, _ = make_user(client)
    cid = chat["conversation_id"]

    assert client.get(f"/conversations/{cid}", headers=stranger).status_code == 404
    assert history(client, cid, stranger).status_code == 404
    assert say(client, cid, stranger, "hi").status_code == 404


def test_inbox_shows_role_other_person_and_last_message(client):
    chat = setup_conversation(client, text="Is it still there?")
    stranger, _ = make_user(client)

    buyer_row = client.get("/conversations", headers=chat["buyer"]).json()["items"][0]
    seller_row = client.get("/conversations", headers=chat["seller"]).json()["items"][0]

    assert buyer_row["id"] == chat["conversation_id"]
    assert buyer_row["role"] == "buyer"
    assert buyer_row["listing"]["title"] == "Engineering Mathematics textbook"
    assert buyer_row["last_message"] == {
        "text": "Is it still there?",
        "created_at": buyer_row["last_message"]["created_at"],
        "mine": True,
    }
    assert seller_row["role"] == "seller"
    assert seller_row["last_message"]["mine"] is False
    assert client.get("/conversations", headers=stranger).json()["items"] == []


def test_unread_flags_follow_who_has_read(client):
    chat = setup_conversation(client)
    cid = chat["conversation_id"]

    def inbox_unread(who):
        return client.get("/conversations", headers=chat[who]).json()["items"][0]["unread"]

    def count(who):
        return client.get("/conversations/unread-count", headers=chat[who]).json()["count"]

    assert inbox_unread("seller") is True
    assert count("seller") == 1
    assert inbox_unread("buyer") is False
    assert count("buyer") == 0

    [message] = history(client, cid, chat["seller"]).json()["messages"]
    assert inbox_unread("seller") is True  # loading alone isn't reading

    client.post(
        f"/receipts/conversations/{cid}",
        json={"message_id": message["id"]},
        headers=chat["seller"],
    )
    assert inbox_unread("seller") is False
    assert count("seller") == 0

    say(client, cid, chat["buyer"], "Hello?")
    assert inbox_unread("seller") is True
    assert count("seller") == 1


def test_finding_your_conversation_for_a_listing(client):
    seller, _ = make_user(client)
    buyer, _ = make_user(client)
    listing_id = post_listing(client, seller)
    url = f"/listings/{listing_id}/conversation"

    assert client.get(url, headers=buyer).json() == {"conversation_id": None}

    cid = start(client, listing_id, buyer).json()["conversation_id"]

    assert client.get(url, headers=buyer).json() == {"conversation_id": cid}
    assert client.get(url, headers=seller).json() == {"conversation_id": None}


def test_deleting_a_listing_removes_its_conversations(client):
    chat = setup_conversation(client)

    client.delete(f"/listings/{chat['listing_id']}", headers=chat["seller"])

    cid = chat["conversation_id"]
    assert client.get(f"/conversations/{cid}", headers=chat["buyer"]).status_code == 404
    assert client.get("/conversations", headers=chat["buyer"]).json()["total"] == 0


def test_message_validation(client):
    chat = setup_conversation(client)
    cid = chat["conversation_id"]

    assert say(client, cid, chat["buyer"], "   ").status_code == 422
    assert say(client, cid, chat["buyer"], "x" * 1001).status_code == 422
    assert start(client, chat["listing_id"], chat["buyer"], "  ").status_code == 422


def test_messaging_requires_login(client):
    for path in (
        "/conversations",
        "/conversations/unread-count",
        "/conversations/abc",
        "/conversations/abc/messages",
        "/listings/abc/conversation",
    ):
        assert client.get(path).status_code in (401, 403), path

    for path in ("/conversations/abc/messages", "/listings/abc/conversations"):
        assert client.post(path, json={"text": "hi"}).status_code in (401, 403), path


def test_websocket_pushes_messages_to_the_other_party(client):
    chat = setup_conversation(client)

    with socket(client, chat["conversation_id"], token_of(chat["seller"])) as ws:
        assert ws.receive_json() == {"type": "ready"}

        sent = say(client, chat["conversation_id"], chat["buyer"], "Still there?").json()
        pushed = ws.receive_json()

        assert pushed["type"] == "message"
        assert pushed["message"]["id"] == sent["id"]
        assert pushed["message"]["text"] == "Still there?"


def test_websocket_rejects_strangers_and_bad_tokens(client):
    chat = setup_conversation(client)
    stranger, _ = make_user(client)

    with socket(client, chat["conversation_id"], token_of(stranger)) as ws:
        expect_closed(ws)

    with socket(client, chat["conversation_id"], "not-a-token") as ws:
        expect_closed(ws)


def test_offline_person_gets_one_email_per_burst_without_the_text(client):
    seller, seller_email = make_user(client)
    buyer, buyer_email = make_user(client)
    listing_id = post_listing(client, seller)
    mailer.outbox.clear()

    started = start(client, listing_id, buyer, "secret opening words").json()
    cid = started["conversation_id"]
    say(client, cid, buyer, "second message")

    inbox = mail_to(seller_email)
    assert len(inbox) == 1
    assert "New message about" in inbox[0]["subject"]
    assert "Engineering Mathematics textbook" in inbox[0]["subject"]
    assert f"/messages/{cid}" in inbox[0]["text"]
    assert "secret" not in inbox[0]["text"]

    say(client, cid, seller, "Yes, it's available")

    assert len(mail_to(buyer_email)) == 1
    assert len(mail_to(seller_email)) == 1


def test_no_email_when_the_other_person_is_connected(client):
    chat = setup_conversation(client)

    with socket(client, chat["conversation_id"], token_of(chat["buyer"])) as ws:
        assert ws.receive_json() == {"type": "ready"}
        say(client, chat["conversation_id"], chat["seller"], "Yes, still available")
        assert ws.receive_json()["type"] == "message"

    assert mail_to(chat["buyer_email"]) == []