from uuid import uuid4


def unique_email():
    return f"test_{uuid4().hex}@example.com"


def unique_user():
    return {
        "name": "Test User",
        "email": unique_email(),
        "password": "Password123"
    }