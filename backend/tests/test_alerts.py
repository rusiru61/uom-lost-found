from uuid import uuid4

import pytest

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


def mail_to(email):
    return [m for m in mailer.outbox if m["to"] == email]


def save_search(client, headers, **body):
    return client.post("/me/saved-searches", json=body, headers=headers)


def post_item(client, headers, **overrides):
    response = client.post("/items", json=item_payload(**overrides), headers=headers)
    assert response.status_code == 200, response.text
    return response.json()["item_id"]


def alerts(client, headers, **params):
    return client.get("/me/alerts", params=params, headers=headers).json()


def alerted_items(client, headers):
    return [a["item"]["id"] for a in alerts(client, headers)["items"]]


def test_save_and_list_searches(client):
    user, _ = make_user(client)
    word = uuid4().hex

    saved = save_search(
        client, user, query=f"  Casio {word} ", category="Calculator",
        location="E1", status="found",
    )

    assert saved.status_code == 200
    body = saved.json()
    assert body["query"] == f"casio {word}"
    assert body["label"] == f'"casio {word}" · Calculator · E1 · found'
    listed = client.get("/me/saved-searches", headers=user).json()
    assert [s["id"] for s in listed] == [body["id"]]


def test_a_search_needs_a_word_or_a_filter(client):
    user, _ = make_user(client)

    for body in ({}, {"query": None}, {"query": "   "}, {"query": "x", "status": "resolved"}):
        assert save_search(client, user, **body).status_code == 422, body


def test_the_same_search_cannot_be_saved_twice(client):
    user, _ = make_user(client)
    word = uuid4().hex
    assert save_search(client, user, query=f"Casio {word}").status_code == 200

    again = save_search(client, user, query=f"  casio {word} ")

    assert again.status_code == 400
    assert again.json()["detail"] == "You already saved this search."


def test_at_most_ten_searches(client):
    user, _ = make_user(client)
    word = uuid4().hex

    for n in range(10):
        assert save_search(client, user, query=f"{word}{n}").status_code == 200
    eleventh = save_search(client, user, query=f"{word}x")

    assert eleventh.status_code == 400
    assert "up to 10" in eleventh.json()["detail"]


def test_you_can_delete_only_your_own_searches(client):
    owner, _ = make_user(client)
    other, _ = make_user(client)
    search_id = save_search(client, owner, query=uuid4().hex).json()["id"]

    assert client.delete(f"/me/saved-searches/{search_id}", headers=other).status_code == 404
    assert client.delete("/me/saved-searches/not-an-id", headers=owner).status_code == 404
    assert client.delete(f"/me/saved-searches/{search_id}", headers=owner).status_code == 200
    assert client.get("/me/saved-searches", headers=owner).json() == []


def test_a_new_matching_item_alerts_the_saver_but_not_the_poster(client):
    saver, _ = make_user(client)
    poster, _ = make_user(client)
    word = uuid4().hex
    save_search(client, saver, query=word)
    save_search(client, poster, query=word)

    item_id = post_item(client, poster, title=f"Wallet {word}")

    page = alerts(client, saver)
    assert page["total"] == 1
    alert = page["items"][0]
    assert alert["unread"] is True
    assert alert["item"]["id"] == item_id
    assert alert["item"]["title"] == f"Wallet {word}"
    assert word in alert["search_label"]
    assert alerts(client, poster)["total"] == 0  # your own posts never alert you


def test_every_search_word_must_appear_whatever_the_case(client):
    saver, _ = make_user(client)
    poster, _ = make_user(client)
    word = uuid4().hex
    save_search(client, saver, query=f"casio CALCULATOR {word}")

    hit = post_item(
        client, poster, title=f"Black CASIO {word}", description="Scientific calculator"
    )
    post_item(client, poster, title=f"Black Casio {word}", description="Charger cable")

    assert alerted_items(client, saver) == [hit]


def test_every_filter_must_match(client):
    saver, _ = make_user(client)
    poster, _ = make_user(client)
    word = uuid4().hex
    save_search(client, saver, query=word, category="Calculator", location="E1", status="found")

    def post(title, **overrides):
        values = {"category": "Calculator", "location": "E1", "status": "found"}
        return post_item(client, poster, title=f"{title} {word}", **{**values, **overrides})

    post("Wrong place", location="EOE")
    post("Wrong status", status="lost")
    post("Wrong category", category="Charger")
    good = post("Right")

    assert alerted_items(client, saver) == [good]


def test_two_matching_searches_still_give_one_alert_per_item(client):
    saver, _ = make_user(client)
    poster, _ = make_user(client)
    word = uuid4().hex
    save_search(client, saver, query=word)
    save_search(client, saver, query=word, category="Other")

    post_item(client, poster, title=f"Wallet {word}", category="Other")

    assert alerts(client, saver)["total"] == 1


def test_the_person_with_a_match_gets_one_email_with_a_link(client):
    saver, saver_email = make_user(client)
    poster, _ = make_user(client)
    word = uuid4().hex
    save_search(client, saver, query=word)
    mailer.outbox.clear()

    item_id = post_item(client, poster, title=f"Wallet {word}")

    inbox = mail_to(saver_email)
    assert len(inbox) == 1
    assert "New match" in inbox[0]["subject"]
    assert f"/items/{item_id}" in inbox[0]["text"]
    assert word in inbox[0]["text"]


def test_opting_out_keeps_the_alert_but_stops_the_email(client):
    saver, saver_email = make_user(client)
    poster, _ = make_user(client)
    client.put(
        "/me/profile",
        json={"name": "Test User", "phone": None, "email_notifications": False},
        headers=saver,
    )
    word = uuid4().hex
    save_search(client, saver, query=word)
    mailer.outbox.clear()

    post_item(client, poster, title=f"Wallet {word}")

    assert alerts(client, saver)["total"] == 1
    assert mail_to(saver_email) == []


def test_at_most_ten_alert_emails_a_day(client):
    saver, saver_email = make_user(client)
    poster, _ = make_user(client)
    word = uuid4().hex
    save_search(client, saver, query=word)
    mailer.outbox.clear()

    for n in range(11):
        post_item(client, poster, title=f"Item {n} {word}")

    assert alerts(client, saver)["total"] == 11
    assert len(mail_to(saver_email)) == 10


def test_the_alert_feed_pages_newest_first_and_tracks_what_is_unread(client):
    saver, _ = make_user(client)
    poster, _ = make_user(client)
    word = uuid4().hex
    save_search(client, saver, query=word)
    posted = [post_item(client, poster, title=f"Item {n} {word}") for n in range(3)]

    first = alerts(client, saver, page_size=2)
    assert first["total"] == 3
    assert first["has_next"] is True
    assert [a["item"]["id"] for a in first["items"]] == [posted[2], posted[1]]
    assert all(a["unread"] for a in first["items"])
    assert client.get("/me/alerts/unread-count", headers=saver).json() == {"count": 3}

    marked = client.post("/me/alerts/read", headers=saver)
    assert marked.json() == {"updated": 3}
    assert client.get("/me/alerts/unread-count", headers=saver).json() == {"count": 0}
    assert not any(a["unread"] for a in alerts(client, saver)["items"])

    post_item(client, poster, title=f"Item 4 {word}")
    assert client.get("/me/alerts/unread-count", headers=saver).json() == {"count": 1}


def test_deleting_the_item_removes_its_alerts(client):
    saver, _ = make_user(client)
    poster, _ = make_user(client)
    word = uuid4().hex
    save_search(client, saver, query=word)
    item_id = post_item(client, poster, title=f"Wallet {word}")
    assert alerts(client, saver)["total"] == 1

    client.delete(f"/items/{item_id}", headers=poster)

    assert alerts(client, saver)["total"] == 0


def test_alerts_and_searches_are_private(client):
    saver, _ = make_user(client)
    poster, _ = make_user(client)
    stranger, _ = make_user(client)
    word = uuid4().hex
    save_search(client, saver, query=word)
    post_item(client, poster, title=f"Wallet {word}")

    assert alerts(client, stranger)["total"] == 0
    assert client.get("/me/saved-searches", headers=stranger).json() == []
    assert client.get("/me/alerts/unread-count", headers=stranger).json() == {"count": 0}


def test_resolved_items_never_alert_anyone(client):
    saver, _ = make_user(client)
    poster, _ = make_user(client)
    word = uuid4().hex
    save_search(client, saver, query=word)

    post_item(client, poster, title=f"Wallet {word}", status="resolved")

    assert alerts(client, saver)["total"] == 0


def test_alert_endpoints_need_a_login(client):
    for path in ("/me/saved-searches", "/me/alerts", "/me/alerts/unread-count"):
        assert client.get(path).status_code in (401, 403), path

    assert client.post("/me/saved-searches", json={"query": "x"}).status_code in (401, 403)
    assert client.post("/me/alerts/read").status_code in (401, 403)
    assert client.delete("/me/saved-searches/abc").status_code in (401, 403)