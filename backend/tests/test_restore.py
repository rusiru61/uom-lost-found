from app.utils import mailer
from tests.helpers import item_payload, listing_payload
from tests.test_auto_hide import make_item, new_accounts_count, report_by  # noqa: F401
from tests.test_bans import admin, ban, database, make_account, unban  # noqa: F401
from tests.test_moderation import make_comment, report_comment, report_item


def emails_to(account):
    return [m for m in mailer.outbox if m["to"] == account["email"]]


def restore(client, admin, target_id, kind="item"):
    return client.post(
        f"/admin/content/{kind}/{target_id}/restore", headers=admin["headers"]
    )


def status_of(client, path):
    return client.get(path).status_code


def test_the_owner_is_told_once_and_not_who_reported(client):
    owner = make_account(client)
    item_id, _ = make_item(client, owner)
    mailer.outbox.clear()

    reporters = report_by(client, item_id, 4)

    [email] = emails_to(owner)
    assert email["subject"] == "Hidden while we check it: Black wallet"
    assert all(r["email"] not in email["text"] for r in reporters)


def test_the_email_about_a_comment_does_not_repeat_it(client):
    author = make_account(client)
    item_id, _ = make_item(client, make_account(client))
    comment_id = make_comment(client, item_id, author["headers"], "Rude words")
    mailer.outbox.clear()

    for _ in range(3):
        report_comment(client, item_id, comment_id, make_account(client)["headers"])

    [email] = emails_to(author)
    assert "Rude words" not in email["text"] + email["subject"]


def test_a_restored_item_is_public_and_stays_public(client, admin):
    item_id, _ = make_item(client, make_account(client))
    report_by(client, item_id, 3)

    assert restore(client, admin, item_id).status_code == 200
    report_by(client, item_id, 3)

    assert status_of(client, f"/items/{item_id}") == 200


def test_restoring_closes_the_reports(client, admin, database):
    item_id, _ = make_item(client, make_account(client))
    report_by(client, item_id, 3)

    restore(client, admin, item_id)

    assert database.reports.count_documents(
        {"target_id": item_id, "status": "open"}
    ) == 0
    assert database.admin_actions.count_documents(
        {"target_id": item_id, "action": "restore_item"}
    ) == 1


def test_an_edited_item_can_be_hidden_again(client, admin):
    owner = make_account(client)
    item_id, category = make_item(client, owner)
    report_by(client, item_id, 3)
    restore(client, admin, item_id)

    client.put(
        f"/items/{item_id}",
        json=item_payload(category=category, title="Something else"),
        headers=owner["headers"],
    )
    report_by(client, item_id, 3)

    assert status_of(client, f"/items/{item_id}") == 404


def test_only_admins_restore_and_only_hidden_content(client, admin):
    owner = make_account(client)
    item_id, _ = make_item(client, owner)

    assert restore(client, owner, item_id).status_code == 403
    assert restore(client, admin, item_id).status_code == 400


def test_the_report_queue_shows_what_is_hidden(client, admin):
    item_id, _ = make_item(client, make_account(client))
    report_by(client, item_id, 3)

    queue = client.get("/admin/reports?page_size=100", headers=admin["headers"])
    rows = [r for r in queue.json()["items"] if r["target_id"] == item_id]

    assert [r["target"]["hidden"] for r in rows] == [True, True, True]


def test_a_ban_hides_their_posts_until_unbanned(client, admin):
    seller = make_account(client)
    item_id, _ = make_item(client, seller)
    listing_id = client.post(
        "/listings", json=listing_payload(), headers=seller["headers"]
    ).json()["listing_id"]
    other_item, _ = make_item(client, make_account(client))
    comment_id = make_comment(client, other_item, seller["headers"], "Hi")

    def comment_ids():
        rows = client.get(f"/items/{other_item}/comments").json()["items"]
        return [row["id"] for row in rows]

    ban(client, admin, seller["id"])

    assert status_of(client, f"/items/{item_id}") == 404
    assert status_of(client, f"/listings/{listing_id}") == 404
    assert comment_ids() == []

    unban(client, admin, seller["id"])

    assert status_of(client, f"/items/{item_id}") == 200
    assert status_of(client, f"/listings/{listing_id}") == 200
    assert comment_ids() == [comment_id]


def test_unbanning_does_not_undo_a_report_hide(client, admin):
    owner = make_account(client)
    item_id, _ = make_item(client, owner)
    report_by(client, item_id, 3)

    ban(client, admin, owner["id"])
    unban(client, admin, owner["id"])

    assert status_of(client, f"/items/{item_id}") == 404


def test_banned_users_get_no_notification_emails(client, admin):
    owner = make_account(client)
    item_id, _ = make_item(client, owner)
    ban(client, admin, owner["id"])
    mailer.outbox.clear()

    report_by(client, item_id, 3)

    assert emails_to(owner) == []