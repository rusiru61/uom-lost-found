from uuid import uuid4

import pytest

from tests.helpers import auth_headers, listing_payload, unique_user


def make_user(client):
    user = unique_user()
    client.post("/auth/register", json=user)
    login = client.post(
        "/auth/login", json={"email": user["email"], "password": user["password"]}
    )
    return {"Authorization": f"Bearer {login.json()['access_token']}"}, user["email"]


@pytest.fixture
def admin(client, monkeypatch):
    headers, email = make_user(client)
    monkeypatch.setenv("ADMIN_EMAILS", email)
    return headers


def post_listing(client, headers, **overrides):
    response = client.post(
        "/listings", json=listing_payload(**overrides), headers=headers
    )
    assert response.status_code == 200, response.text
    return response.json()["listing_id"]


def ids_of(response):
    return [listing["id"] for listing in response.json()["items"]]


def reports_for(client, admin, target_id, status="open"):
    response = client.get(
        f"/admin/reports?status={status}&page_size=100", headers=admin
    )
    return [r for r in response.json()["items"] if r["target_id"] == target_id]


def test_create_and_read_a_listing(client):
    seller = auth_headers(client)
    listing_id = post_listing(client, seller)

    response = client.get(f"/listings/{listing_id}")

    assert response.status_code == 200
    listing = response.json()
    assert listing["title"] == "Engineering Mathematics textbook"
    assert listing["price"] == 1500
    assert listing["status"] == "active"
    assert listing["seller_name"] == "Test User"
    assert listing["image_url"] is None


def test_listing_validation(client):
    seller = auth_headers(client)
    bad_values = [
        {"price": -1},
        {"price": 1_000_001},
        {"price": 12.5},
        {"title": "   "},
        {"category": "Weapons"},
        {"condition": "broken"},
        {"location": "Moon"},
    ]

    for override in bad_values:
        response = client.post(
            "/listings", json=listing_payload(**override), headers=seller
        )
        assert response.status_code == 422, override


def test_free_listings_are_allowed(client):
    seller = auth_headers(client)
    listing_id = post_listing(client, seller, price=0)

    assert client.get(f"/listings/{listing_id}").json()["price"] == 0


def test_creating_a_listing_requires_login(client):
    response = client.post("/listings", json=listing_payload())

    assert response.status_code in (401, 403)


def test_sold_listings_are_hidden_until_asked_for(client):
    seller = auth_headers(client)
    token = uuid4().hex
    available = post_listing(client, seller, title=f"Textbook {token}")
    sold = post_listing(client, seller, title=f"Calculator {token}")
    client.patch(f"/listings/{sold}/status", json={"status": "sold"}, headers=seller)

    assert ids_of(client.get(f"/listings?search={token}")) == [available]
    assert ids_of(client.get(f"/listings?search={token}&status=sold")) == [sold]


def test_filters_by_category_and_price(client):
    seller = auth_headers(client)
    token = uuid4().hex
    cheap = post_listing(
        client, seller, title=f"Casio {token}", category="Calculators", price=500
    )
    pricey = post_listing(
        client, seller, title=f"Novel {token}", category="Books", price=5000
    )
    free = post_listing(
        client, seller, title=f"Notes {token}", category="Other", price=0
    )
    base = f"/listings?search={token}"

    assert ids_of(client.get(f"{base}&category=Calculators")) == [cheap]
    assert set(ids_of(client.get(f"{base}&max_price=1000"))) == {cheap, free}
    assert ids_of(client.get(f"{base}&max_price=0")) == [free]
    assert set(ids_of(client.get(f"{base}&max_price=5000"))) == {cheap, pricey, free}


def test_sorting_by_price(client):
    seller = auth_headers(client)
    for price in (300, 100, 200):
        post_listing(client, seller, price=price)

    def prices(sort):
        items = client.get(f"/listings?sort={sort}&page_size=100").json()["items"]
        return [item["price"] for item in items]

    low = prices("price_low")
    high = prices("price_high")

    assert low == sorted(low)
    assert high == sorted(high, reverse=True)


def test_owner_can_update_a_listing(client):
    seller = auth_headers(client)
    listing_id = post_listing(client, seller)
    changes = listing_payload(title="Updated title", price=900, condition="fair")

    response = client.put(f"/listings/{listing_id}", json=changes, headers=seller)

    assert response.status_code == 200
    listing = client.get(f"/listings/{listing_id}").json()
    assert (listing["title"], listing["price"], listing["condition"]) == (
        "Updated title",
        900,
        "fair",
    )


def test_other_users_cannot_change_a_listing(client):
    seller = auth_headers(client)
    other = auth_headers(client)
    listing_id = post_listing(client, seller)
    url = f"/listings/{listing_id}"

    assert client.put(url, json=listing_payload(), headers=other).status_code == 403
    assert client.delete(url, headers=other).status_code == 403
    assert (
        client.patch(f"{url}/status", json={"status": "sold"}, headers=other).status_code
        == 403
    )
    assert client.get(url).json()["status"] == "active"


def test_seller_can_mark_sold_and_reopen(client):
    seller = auth_headers(client)
    listing_id = post_listing(client, seller)
    url = f"/listings/{listing_id}"

    client.patch(f"{url}/status", json={"status": "sold"}, headers=seller)
    assert client.get(url).json()["status"] == "sold"

    client.patch(f"{url}/status", json={"status": "active"}, headers=seller)
    assert client.get(url).json()["status"] == "active"


def test_seller_can_delete_a_listing(client):
    seller = auth_headers(client)
    listing_id = post_listing(client, seller)

    assert client.delete(f"/listings/{listing_id}", headers=seller).status_code == 200
    assert client.get(f"/listings/{listing_id}").status_code == 404


def test_malformed_listing_id_is_404(client):
    assert client.get("/listings/not-an-id").status_code == 404


def test_my_listings_shows_only_my_own_including_sold(client):
    seller = auth_headers(client)
    other = auth_headers(client)
    available = post_listing(client, seller)
    sold = post_listing(client, seller)
    client.patch(f"/listings/{sold}/status", json={"status": "sold"}, headers=seller)
    theirs = post_listing(client, other)

    mine = client.get("/me/listings", headers=seller)

    assert set(ids_of(mine)) == {available, sold}
    assert theirs not in ids_of(mine)
    assert ids_of(client.get("/me/listings?status=sold", headers=seller)) == [sold]
    assert client.get("/me/listings").status_code in (401, 403)


def test_listing_report_rules(client):
    seller = auth_headers(client)
    reporter = auth_headers(client)
    listing_id = post_listing(client, seller)
    url = f"/listings/{listing_id}/report"
    body = {"reason": "spam"}

    own = client.post(url, json=body, headers=seller)
    assert own.status_code == 400
    assert own.json()["detail"] == "You can't report your own listing."

    assert client.post(url, json=body, headers=reporter).status_code == 200
    assert client.post(url, json=body, headers=reporter).status_code == 400
    assert (
        client.post("/listings/not-an-id/report", json=body, headers=reporter).status_code
        == 404
    )


def test_admin_can_review_and_remove_a_reported_listing(client, admin):
    seller = auth_headers(client)
    reporter = auth_headers(client)
    listing_id = post_listing(client, seller, title="Free iPhone giveaway")
    client.post(
        f"/listings/{listing_id}/report", json={"reason": "scam"}, headers=reporter
    )

    [report] = reports_for(client, admin, listing_id)
    assert report["target_type"] == "listing"
    assert report["target"]["title"] == "Free iPhone giveaway"

    assert client.delete(f"/admin/listings/{listing_id}", headers=admin).status_code == 200
    assert client.get(f"/listings/{listing_id}").status_code == 404
    assert reports_for(client, admin, listing_id) == []
    assert len(reports_for(client, admin, listing_id, status="actioned")) == 1


def test_seller_deleting_a_listing_settles_its_reports(client, admin):
    seller = auth_headers(client)
    reporter = auth_headers(client)
    listing_id = post_listing(client, seller)
    client.post(
        f"/listings/{listing_id}/report", json={"reason": "spam"}, headers=reporter
    )

    client.delete(f"/listings/{listing_id}", headers=seller)

    assert reports_for(client, admin, listing_id) == []
    assert len(reports_for(client, admin, listing_id, status="actioned")) == 1