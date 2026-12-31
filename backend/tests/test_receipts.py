from tests.test_bans import database, make_account  # noqa: F401
from tests.test_chat import setup_chat, socket, token_of
from tests.test_message_reports import market_chat


def mark(client, headers, path, message_id):
    return client.post(
        f"/receipts/{path}", json={"message_id": message_id}, headers=headers
    )


def seen(client, path, headers):
    return client.get(path, headers=headers).json()["other_read_id"]


def conversation(client):
    seller, buyer, path, message_id = market_chat(client)
    target = f"conversations/{path.split('/')[2]}"
    return seller, buyer, path, target, message_id


def set_receipts(client, account, on):
    client.put(
        "/me/profile",
        json={"name": "Test User", "read_receipts": on},
        headers=account["headers"],
    )


def test_the_sender_sees_how_far_the_other_person_read(client):
    seller, buyer, path, target, message_id = conversation(client)
    assert seen(client, path, buyer["headers"]) is None

    response = mark(client, seller["headers"], target, message_id)

    assert response.status_code == 204
    assert seen(client, path, buyer["headers"]) == message_id


def test_a_receipt_never_moves_backwards(client):
    seller, buyer, path, target, first = conversation(client)
    second = client.post(
        path, json={"text": "Hello?"}, headers=buyer["headers"]
    ).json()["id"]

    mark(client, seller["headers"], target, second)
    mark(client, seller["headers"], target, first)

    assert seen(client, path, buyer["headers"]) == second


def test_switching_receipts_off_hides_both_sides(client, database):
    seller, buyer, path, target, message_id = conversation(client)
    reply = client.post(path, json={"text": "Yes"}, headers=seller["headers"]).json()
    mark(client, seller["headers"], target, message_id)
    mark(client, buyer["headers"], target, reply["id"])

    set_receipts(client, seller, False)

    assert seen(client, path, buyer["headers"]) is None
    assert seen(client, path, seller["headers"]) is None
    # Their own stored receipt is deleted, not only hidden
    room = f"conv:{target.split('/')[1]}"
    stored = [r["user_id"] for r in database.read_receipts.find({"room": room})]
    assert len(stored) == 1


def test_reading_still_clears_the_unread_dot_with_receipts_off(client):
    seller, _, _, target, message_id = conversation(client)
    set_receipts(client, seller, False)

    mark(client, seller["headers"], target, message_id)

    count = client.get("/conversations/unread-count", headers=seller["headers"])
    assert count.json()["count"] == 0


def test_only_people_in_the_chat_can_mark_it(client):
    _, _, _, target, message_id = conversation(client)
    _, _, _, other_target, _ = conversation(client)
    outsider = make_account(client)

    assert mark(client, outsider["headers"], target, message_id).status_code == 404
    # A message from one chat can't be marked in another
    seller, _, _, third, _ = conversation(client)
    assert mark(client, seller["headers"], third, message_id).status_code == 404


def test_an_open_handover_chat_is_told_when_it_is_read(client):
    chat = setup_chat(client)
    path = f"/items/{chat['item_id']}/chat"
    message_id = client.post(
        path, json={"text": "Hi"}, headers=chat["owner"]
    ).json()["id"]

    with socket(client, chat["item_id"], token_of(chat["owner"])) as ws:
        assert ws.receive_json() == {"type": "ready"}

        mark(client, chat["claimant"], f"items/{chat['item_id']}", message_id)

        event = ws.receive_json()

    assert (event["type"], event["message_id"]) == ("read", message_id)
    assert seen(client, path, chat["owner"]) == message_id