import os

# Must be set before the app is imported
os.environ["TESTING"] = "true"
os.environ["CREATE_INDEXES"] = "true"
os.environ["DATABASE_NAME"] = "uom_lost_found_test"
os.environ["REQUIRE_EMAIL_VERIFICATION"] = "false"
os.environ["ALLOWED_EMAIL_DOMAINS"] = ""
os.environ["ADMIN_EMAILS"] = ""
os.environ["CORS_ORIGINS"] = "http://localhost:5173"
os.environ["REFRESH_REUSE_GRACE_SECONDS"] = "0"
os.environ["VAPID_PUBLIC_KEY"] = ""
os.environ["VAPID_PRIVATE_KEY"] = ""
os.environ["VAPID_SUBJECT"] = ""

import pytest

from fastapi.testclient import TestClient
from pymongo import MongoClient

from app.config import DATABASE_NAME, MONGO_URL
from app.main import app


@pytest.fixture(scope="session", autouse=True)
def clean_test_database():
    """Start every test run from an empty database."""
    assert DATABASE_NAME.endswith("_test"), "Refusing to wipe a non-test database"

    mongo = MongoClient(MONGO_URL)
    database = mongo[DATABASE_NAME]

    for name in database.list_collection_names():
        database.drop_collection(name)

    yield
    mongo.close()


@pytest.fixture
def client():
    with TestClient(app) as test_client:
        yield test_client