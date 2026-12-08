import pytest

from tests.helpers import item_payload, unique_user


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


def make_item(client, headers):
    return client.post("/items", json=item_payload(), headers=headers).json()["item_id"]


def make_comment(client, item_id, headers, text="Is this still here?"):
    return client.post(
        f"/items/{item_id}/comments", json={"message": text}, headers=headers
    ).json()["id"]


def report_item(client, item_id, headers, reason="spam", details=None):
    return client.post(
        f"/items/{item_id}/report",
        json={"reason": reason, "details": details},
        headers=headers,
    )


def report_comment(client, item_id, comment_id, headers, reason="spam"):
    return client.post(
        f"/items/{item_id}/comments/{comment_id}/report",
        json={"reason": reason},
        headers=headers,
    )


def reports_for(client, admin, target_id, status="open"):
    response = client.get(
        f"/admin/reports?status={status}&page_size=100", headers=admin
    )
    return [r for r in response.json()["items"] if r["target_id"] == target_id]


def test_user_can_report_an_item_and_admin_sees_it(client, admin):
    owner, _ = make_user(client)
    reporter, _ = make_user(client)
    item_id = make_item(client, owner)

    response = report_item(client, item_id, reporter, "scam", "Looks fake")

    assert response.status_code == 200
    [report] = reports_for(client, admin, item_id)
    assert report["target_type"] == "item"
    assert report["reason"] == "scam"
    assert report["details"] == "Looks fake"
    assert report["reporter_name"] == "Test User"
    assert report["target"]["title"] == "Black wallet"


def test_cannot_report_your_own_item(client):
    owner, _ = make_user(client)
    item_id = make_item(client, owner)

    response = report_item(client, item_id, owner)

    assert response.status_code == 400
    assert response.json()["detail"] == "You can't report your own item."


def test_cannot_report_the_same_item_twice(client):
    owner, _ = make_user(client)
    reporter, _ = make_user(client)
    item_id = make_item(client, owner)

    assert report_item(client, item_id, reporter).status_code == 200
    second = report_item(client, item_id, reporter)

    assert second.status_code == 400
    assert second.json()["detail"] == "You already reported this."


def test_reporting_a_missing_item_is_404(client):
    reporter, _ = make_user(client)

    assert report_item(client, "not-a-real-id", reporter).status_code == 404


def test_report_needs_a_valid_reason(client):
    owner, _ = make_user(client)
    reporter, _ = make_user(client)
    item_id = make_item(client, owner)

    response = report_item(client, item_id, reporter, reason="nonsense")

    assert response.status_code == 422


def test_comments_can_be_reported_but_not_your_own(client, admin):
    owner, _ = make_user(client)
    commenter, _ = make_user(client)
    reporter, _ = make_user(client)
    item_id = make_item(client, owner)
    comment_id = make_comment(client, item_id, commenter, "Buy cheap watches")

    assert report_comment(client, item_id, comment_id, reporter).status_code == 200
    own = report_comment(client, item_id, comment_id, commenter)

    assert own.status_code == 400
    [report] = reports_for(client, admin, comment_id)
    assert report["target_type"] == "comment"
    assert report["target"]["text"] == "Buy cheap watches"


def test_guests_cannot_report(client):
    response = client.post("/items/abc/report", json={"reason": "spam"})

    assert response.status_code in (401, 403)


def test_admin_endpoints_reject_normal_users(client):
    user, _ = make_user(client)

    assert client.get("/admin/reports", headers=user).status_code == 403
    assert client.patch("/admin/reports/abc/dismiss", headers=user).status_code == 403
    assert client.delete("/admin/items/abc", headers=user).status_code == 403
    assert client.delete("/admin/comments/abc", headers=user).status_code == 403
    assert client.get("/admin/reports").status_code in (401, 403)


def test_admin_can_dismiss_a_report_once(client, admin):
    owner, _ = make_user(client)
    reporter, _ = make_user(client)
    item_id = make_item(client, owner)
    report_item(client, item_id, reporter)
    [report] = reports_for(client, admin, item_id)

    first = client.patch(f"/admin/reports/{report['id']}/dismiss", headers=admin)
    second = client.patch(f"/admin/reports/{report['id']}/dismiss", headers=admin)

    assert first.status_code == 200
    assert second.status_code == 400
    assert reports_for(client, admin, item_id) == []
    assert len(reports_for(client, admin, item_id, status="dismissed")) == 1


def test_admin_removing_an_item_settles_its_reports(client, admin):
    owner, _ = make_user(client)
    reporter, _ = make_user(client)
    item_id = make_item(client, owner)
    report_item(client, item_id, reporter)

    assert client.delete(f"/admin/items/{item_id}", headers=admin).status_code == 200

    assert client.get(f"/items/{item_id}").status_code == 404
    assert reports_for(client, admin, item_id) == []
    assert len(reports_for(client, admin, item_id, status="actioned")) == 1


def test_admin_removing_a_comment_settles_its_reports(client, admin):
    owner, _ = make_user(client)
    commenter, _ = make_user(client)
    reporter, _ = make_user(client)
    item_id = make_item(client, owner)
    comment_id = make_comment(client, item_id, commenter)
    report_comment(client, item_id, comment_id, reporter)

    response = client.delete(f"/admin/comments/{comment_id}", headers=admin)

    assert response.status_code == 200
    remaining = client.get(f"/items/{item_id}/comments").json()["items"]
    assert comment_id not in [c["id"] for c in remaining]
    assert len(reports_for(client, admin, comment_id, status="actioned")) == 1


def test_owner_deleting_their_item_settles_its_reports(client, admin):
    owner, _ = make_user(client)
    reporter, _ = make_user(client)
    item_id = make_item(client, owner)
    report_item(client, item_id, reporter)

    client.delete(f"/items/{item_id}", headers=owner)

    assert reports_for(client, admin, item_id) == []
    assert len(reports_for(client, admin, item_id, status="actioned")) == 1


def test_profile_shows_who_is_an_admin(client, monkeypatch):
    admin_headers, admin_email = make_user(client)
    other_headers, _ = make_user(client)
    monkeypatch.setenv("ADMIN_EMAILS", admin_email)

    assert client.get("/me/profile", headers=admin_headers).json()["is_admin"] is True
    assert client.get("/me/profile", headers=other_headers).json()["is_admin"] is False