from datetime import UTC, datetime, timedelta
from uuid import uuid4

from tests.helpers import auth_headers, item_payload


def today():
    return datetime.now(UTC).date()


def days_ago(n):
    return (today() - timedelta(days=n)).isoformat()


def post(client, headers, **overrides):
    response = client.post("/items", json=item_payload(**overrides), headers=headers)
    assert response.status_code == 200, response.text
    return response.json()["item_id"]


def ids_of(response):
    return [item["id"] for item in response.json()["items"]]


def test_filter_by_category(client):
    owner = auth_headers(client)
    token = uuid4().hex
    calculator = post(client, owner, title=f"Casio {token}", category="Calculator")
    post(client, owner, title=f"Charger {token}", category="Charger")

    response = client.get(f"/items?search={token}&category=Calculator")

    assert ids_of(response) == [calculator]


def test_filter_by_date_range_is_inclusive(client):
    owner = auth_headers(client)
    token = uuid4().hex
    posted = {
        n: post(client, owner, title=f"Item {n} {token}", occurred_on=days_ago(n))
        for n in (1, 5, 10)
    }
    base = f"/items?search={token}"

    in_range = client.get(f"{base}&date_from={days_ago(5)}&date_to={days_ago(1)}")
    since = client.get(f"{base}&date_from={days_ago(5)}")
    until = client.get(f"{base}&date_to={days_ago(1)}")

    assert set(ids_of(in_range)) == {posted[1], posted[5]}
    assert set(ids_of(since)) == {posted[1], posted[5]}
    assert set(ids_of(until)) == {posted[1], posted[5], posted[10]}


def test_new_items_default_to_today_and_show_their_date(client):
    owner = auth_headers(client)
    item_id = post(client, owner)

    item = client.get(f"/items/{item_id}").json()

    assert item["occurred_on"] == today().isoformat()


def test_far_future_dates_are_rejected(client):
    owner = auth_headers(client)

    response = client.post(
        "/items",
        json=item_payload(occurred_on=(today() + timedelta(days=3)).isoformat()),
        headers=owner,
    )

    assert response.status_code == 422


def test_tomorrow_is_allowed_for_timezones_ahead_of_utc(client):
    owner = auth_headers(client)

    response = client.post(
        "/items",
        json=item_payload(occurred_on=(today() + timedelta(days=1)).isoformat()),
        headers=owner,
    )

    assert response.status_code == 200


def test_owner_can_change_the_date(client):
    owner = auth_headers(client)
    item_id = post(client, owner)
    new_date = days_ago(4)
    body = {
        "title": "Black wallet",
        "description": "Found near the canteen",
        "category": "Other",
        "location": "Canteen",
        "status": "found",
        "occurred_on": new_date,
    }

    assert client.put(f"/items/{item_id}", json=body, headers=owner).status_code == 200
    assert client.get(f"/items/{item_id}").json()["occurred_on"] == new_date

    # An update that doesn't mention the date leaves it alone
    body.pop("occurred_on")
    body["title"] = "Renamed wallet"
    client.put(f"/items/{item_id}", json=body, headers=owner)

    item = client.get(f"/items/{item_id}").json()
    assert item["title"] == "Renamed wallet"
    assert item["occurred_on"] == new_date


def test_date_range_must_be_in_order(client):
    response = client.get(f"/items?date_from={days_ago(0)}&date_to={days_ago(2)}")

    assert response.status_code == 400
    assert response.json()["detail"] == "The start date must be before the end date."