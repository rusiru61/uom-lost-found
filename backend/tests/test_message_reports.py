from tests.helpers import listing_payload
from tests.test_bans import admin, ban, database, make_account  # noqa: F401
from tests.test_chat import setup_chat, socket, token_of


def send(client, path, headers, text):
    return client.post(path, json={"text": text}, headers=headers)


def handover_message(client, text="Meet me now"):
    chat = setup_chat(client)
    path = f"/items/{chat['item_id']}/chat"
    message_id = send(client, path, chat["claimant"], text).json()["id"]
    return chat, path, message_id


def market_chat(client, text="Pay me first"):
    seller, buyer = make_account(client), make_account(client)
    listing_id = client.post(
        "/listings", json=listing_payload(), headers=seller["headers"]
    ).json()["listing_id"]
    started = send(
        client, f"/listings/{listing_id}/conversations", buyer["headers"], text
    ).json()
    path = f"/conversations/{started['conversation_id']}/messages"
    return seller, buyer, path, started["message"]["id"]


def report(client, message_id, headers):
    return client.post(
        f"/messages/{message_id}/report", json={"reason": "scam"}, headers=headers
    )


def queued(client, admin, message_id):
    rows = client.get(
        "/admin/reports?page_size=100", headers=admin["headers"]
    ).json()["items"]
    return [r for r in rows if r["target_id"] == message_id]


def test_a_reported_handover_message_reaches_the_admin(client, admin):
    chat, _, message_id = handover_message(client)

    assert report(client, message_id, chat["owner"]).status_code == 200

    [row] = queued(client, admin, message_id)
    assert row["target_type"] == "message"
    assert row["target"]["text"] == "Meet me now"
    assert row["target"]["owner_id"]


def test_a_marketplace_message_can_be_reported(client, admin):
    seller, _, _, message_id = market_chat(client)

    assert report(client, message_id, seller["headers"]).status_code == 200
    assert report(client, message_id, seller["headers"]).status_code == 400
    assert len(queued(client, admin, message_id)) == 1


def test_only_the_other_person_can_report_a_message(client):
    seller, buyer, _, message_id = market_chat(client)
    outsider = make_account(client)
    chat, _, handover_id = handover_message(client)

    assert report(client, message_id, buyer["headers"]).status_code == 400
    assert report(client, message_id, outsider["headers"]).status_code == 404
    assert report(client, handover_id, outsider["headers"]).status_code in (403, 404)


def test_an_admin_can_remove_a_message(client, admin, database):
    seller, buyer, path, message_id = market_chat(client)
    report(client, message_id, seller["headers"])

    response = client.delete(
        f"/admin/messages/{message_id}", headers=admin["headers"]
    )

    assert response.status_code == 200
    [message] = client.get(path, headers=buyer["headers"]).json()["messages"]
    assert (message["text"], message["removed"]) == ("Message removed", True)

    inbox = client.get("/conversations", headers=seller["headers"]).json()["items"]
    assert inbox[0]["last_message"]["text"] == "Message removed"

    entry = database.admin_actions.find_one({"target_id": message_id})
    assert (entry["action"], entry["label"]) == ("remove_message", None)
    assert database.reports.find_one({"target_id": message_id})["status"] == "actioned"


def test_only_admins_remove_messages(client):
    seller, _, _, message_id = market_chat(client)

    response = client.delete(
        f"/admin/messages/{message_id}", headers=seller["headers"]
    )

    assert response.status_code == 403


def test_nobody_can_message_a_suspended_account(client, admin):
    seller, buyer, path, _ = market_chat(client)

    ban(client, admin, seller["id"])

    assert send(client, path, buyer["headers"], "Hello?").status_code == 403
    page = client.get(path, headers=buyer["headers"])
    assert page.json()["other_suspended"] is True
    assert "Posting scam listings" not in page.text


def test_the_handover_chat_closes_to_a_suspended_account_too(client, admin):
    chat, path, _ = handover_message(client)
    claimant_id = client.get("/me/profile", headers=chat["claimant"]).json()["id"]

    ban(client, admin, claimant_id)

    assert send(client, path, chat["owner"], "Hello?").status_code == 403
    assert client.get(path, headers=chat["owner"]).json()["other_suspended"] is True


def test_an_open_chat_is_told_about_a_removal(client, admin):
    chat, _, message_id = handover_message(client)

    with socket(client, chat["item_id"], token_of(chat["owner"])) as ws:
        assert ws.receive_json() == {"type": "ready"}

        client.delete(f"/admin/messages/{message_id}", headers=admin["headers"])

        event = ws.receive_json()

    assert event["message"]["id"] == message_id
    assert event["message"]["removed"] is True