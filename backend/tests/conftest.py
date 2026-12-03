import os

# Must be set before the app is imported
os.environ["TESTING"] = "true"
os.environ["CREATE_INDEXES"] = "true"
os.environ["DATABASE_NAME"] = "uom_lost_found_test"

import pytest

from fastapi.testclient import TestClient

from app.main import app


@pytest.fixture
def client():
    with TestClient(app) as test_client:
        yield test_client