from uuid import uuid4


def unique_email():
    return f"test_{uuid4().hex}@example.com"


def unique_user():
    return {
        "name": "Test User",
        "email": unique_email(),
        "password": "Password123"
    }


def auth_headers(client):
    user = unique_user()
    client.post("/auth/register", json=user)
    login = client.post(
        "/auth/login",
        json={"email": user["email"], "password": user["password"]},
    )
    return {"Authorization": f"Bearer {login.json()['access_token']}"}


def item_payload(**overrides):
    payload = {
        "title": "Black wallet",
        "description": "Found near the canteen",
        "category": "Other",
        "location": "Canteen",
        "status": "found",
    }
    payload.update(overrides)
    return payload


def listing_payload(**overrides):
    payload = {
        "title": "Engineering Mathematics textbook",
        "description": "Lightly used, no highlighting",
        "category": "Books",
        "condition": "good",
        "price": 1500,
        "location": "Hostel",
    }
    payload.update(overrides)
    return payload