from tests.helpers import listing_payload
from tests.test_bans import admin, ban, make_account  # noqa: F401
from tests.test_moderation import make_comment, make_item, report_item


def search_users(client, admin, **params):
    response = client.get("/admin/users", params=params, headers=admin["headers"])
    return response.json()["items"]


def reports_about(client, admin, target_id):
    response = client.get("/admin/reports?page_size=100", headers=admin["headers"])
    return [r for r in response.json()["items"] if r["target_id"] == target_id]


def actions_on(client, admin, target_id):
    response = client.get("/admin/actions?page_size=100", headers=admin["headers"])
    return [a for a in response.json()["items"] if a["target_id"] == target_id]


def test_user_list_and_log_are_for_admins_only(client):
    user = make_account(client)

    assert client.get("/admin/users", headers=user["headers"]).status_code == 403
    assert client.get("/admin/actions", headers=user["headers"]).status_code == 403


def test_admin_can_find_a_user_by_email(client, admin):
    user = make_account(client)

    [found] = search_users(client, admin, q=user["email"].upper())

    assert found["id"] == user["id"]
    assert found["banned"] is False
    assert "password" not in found


def test_user_list_can_be_filtered_by_ban(client, admin):
    user = make_account(client)
    ban(client, admin, user["id"])

    [found] = search_users(client, admin, q=user["email"], banned=True)

    assert found["ban_reason"] == "Posting scam listings"
    assert search_users(client, admin, q=user["email"], banned=False) == []


def test_user_search_is_plain_text_not_a_pattern(client, admin):
    assert search_users(client, admin, q=".*") == []


def test_reports_say_who_posted_the_content(client, admin):
    owner = make_account(client)
    reporter = make_account(client)
    item_id = make_item(client, owner["headers"])
    report_item(client, item_id, reporter["headers"])

    [report] = reports_about(client, admin, item_id)

    assert report["target"]["owner_id"] == owner["id"]


def test_removals_are_logged(client, admin):
    owner = make_account(client)
    item_id = make_item(client, owner["headers"])
    comment_id = make_comment(client, item_id, owner["headers"], "Secret words")
    listing_id = client.post(
        "/listings", json=listing_payload(), headers=owner["headers"]
    ).json()["listing_id"]

    for path in (
        f"/admin/comments/{comment_id}",
        f"/admin/items/{item_id}",
        f"/admin/listings/{listing_id}",
    ):
        assert client.delete(path, headers=admin["headers"]).status_code == 200

    [item] = actions_on(client, admin, item_id)
    [comment] = actions_on(client, admin, comment_id)
    [listing] = actions_on(client, admin, listing_id)
    assert (item["action"], item["label"]) == ("remove_item", "Black wallet")
    assert (comment["action"], comment["label"]) == ("remove_comment", None)
    assert listing["action"] == "remove_listing"


def test_a_report_dismissed_twice_is_logged_once(client, admin):
    owner = make_account(client)
    reporter = make_account(client)
    item_id = make_item(client, owner["headers"])
    report_item(client, item_id, reporter["headers"])
    [report] = reports_about(client, admin, item_id)
    path = f"/admin/reports/{report['id']}/dismiss"

    client.patch(path, headers=admin["headers"])
    client.patch(path, headers=admin["headers"])

    [entry] = actions_on(client, admin, report["id"])
    assert entry["action"] == "dismiss_report"


def test_the_log_names_the_admin_and_the_banned_user(client, admin):
    user = make_account(client)
    ban(client, admin, user["id"])
    client.delete(f"/admin/users/{user['id']}/ban", headers=admin["headers"])

    newest, oldest = actions_on(client, admin, user["id"])

    assert [newest["action"], oldest["action"]] == ["unban_user", "ban_user"]
    assert oldest["admin_name"] == "Test User"
    assert oldest["label"] == "Test User"
    assert oldest["reason"] == "Posting scam listings"