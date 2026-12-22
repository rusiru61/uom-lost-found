import pytest

ORIGIN = "http://localhost:5173"


def test_wake_sends_the_visitor_back_to_our_site(client):
    response = client.get(
        "/wake",
        params={"return": f"{ORIGIN}/browse?location=EOE"},
        follow_redirects=False,
    )

    assert response.status_code == 302
    assert response.headers["location"] == f"{ORIGIN}/browse?location=EOE"
    assert response.headers["cache-control"] == "no-store"


def test_wake_without_a_destination_just_says_awake(client):
    response = client.get("/wake", follow_redirects=False)

    assert response.status_code == 200
    assert response.json() == {"status": "awake"}


@pytest.mark.parametrize(
    "target",
    [
        "https://evil.example/phish",
        "http://localhost:5173@evil.example/",
        "http://localhost:5173.evil.example/",
        "http://localhost:5174/",
        "javascript:alert(1)",
        "//evil.example/x",
    ],
)
def test_wake_never_redirects_to_other_sites(client, target):
    response = client.get("/wake", params={"return": target}, follow_redirects=False)

    assert response.status_code == 200
    assert response.json() == {"status": "awake"}
    assert "location" not in response.headers