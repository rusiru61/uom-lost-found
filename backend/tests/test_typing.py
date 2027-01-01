from contextlib import contextmanager

from tests.test_chat import setup_chat, socket, token_of


@contextmanager
def both_connected(client):
    chat = setup_chat(client)
    item_id = chat["item_id"]

    with socket(client, item_id, token_of(chat["owner"])) as owner:
        assert owner.receive_json() == {"type": "ready"}
        with socket(client, item_id, token_of(chat["claimant"])) as claimant:
            assert claimant.receive_json() == {"type": "ready"}
            yield chat, owner, claimant


def test_typing_reaches_the_other_person_and_stores_nothing(client):
    with both_connected(client) as (chat, owner, claimant):
        owner.send_text("typing")

        event = claimant.receive_json()

    assert (event["type"], event["name"]) == ("typing", "Test")
    assert "text" not in event
    history = client.get(f"/items/{chat['item_id']}/chat", headers=chat["owner"])
    assert history.json()["messages"] == []


def test_typing_is_limited_by_the_server(client):
    with both_connected(client) as (_, owner, _claimant):
        owner.send_text("typing")
        owner.send_text("typing")
        owner.send_text("ping")

        # One typing event comes back, then the pong: the second was dropped
        assert owner.receive_json()["type"] == "typing"
        assert owner.receive_text() == "pong"


def test_typing_is_sent_again_after_the_interval(client, monkeypatch):
    monkeypatch.setattr("app.utils.chat_socket.TYPING_INTERVAL_SECONDS", 0)

    with both_connected(client) as (_, owner, claimant):
        owner.send_text("typing")
        owner.send_text("typing")

        assert claimant.receive_json()["type"] == "typing"
        assert claimant.receive_json()["type"] == "typing"