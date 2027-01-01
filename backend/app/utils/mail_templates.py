from html import escape
from app.config import FRONTEND_URL


def verification_email(name: str, link: str) -> tuple[str, str, str]:
    subject = "Verify your UoM Lost & Found account"
    text = (
        f"Hi {name},\n\n"
        f"Confirm your email to activate your account:\n{link}\n\n"
        "This link works for 24 hours. If you didn't sign up, ignore this email.\n"
    )
    html = (
        f"<p>Hi {escape(name)},</p>"
        "<p>Confirm your email to activate your account:</p>"
        f'<p><a href="{link}">Verify my email</a></p>'
        "<p>This link works for 24 hours. If you didn't sign up, you can ignore this email.</p>"
    )
    return subject, html, text


def reset_email(name: str, link: str) -> tuple[str, str, str]:
    subject = "Reset your UoM Lost & Found password"
    text = (
        f"Hi {name},\n\n"
        f"Choose a new password here:\n{link}\n\n"
        "This link works for 1 hour. If you didn't ask for this, ignore this email "
        "and your password stays the same.\n"
    )
    html = (
        f"<p>Hi {escape(name)},</p>"
        "<p>Choose a new password here:</p>"
        f'<p><a href="{link}">Reset my password</a></p>'
        "<p>This link works for 1 hour. If you didn't ask for this, ignore this email "
        "and your password stays the same.</p>"
    )
    return subject, html, text


def _one_line(value: str) -> str:
    """Collapse newlines and extra spaces so user text can't break a subject line."""
    return " ".join(value.split())


def _footer() -> str:
    return f"You can turn these emails off in your profile: {FRONTEND_URL}/profile\n"


def claim_received_email(name: str, item_title: str, link: str) -> tuple[str, str, str]:
    title = _one_line(item_title)
    subject = f"Someone claimed your item: {title}"
    text = (
        f"Hi {name},\n\n"
        f'Someone sent a claim for "{title}". Open it to review the claim and '
        f"approve or reject it:\n{link}\n\n{_footer()}"
    )
    html = (
        f"<p>Hi {escape(name)},</p>"
        f"<p>Someone sent a claim for <strong>{escape(title)}</strong>. "
        "Open it to review the claim and approve or reject it:</p>"
        f'<p><a href="{link}">Review the claim</a></p>'
        f'<p style="color:#6b6672;font-size:12px">You can turn these emails off in '
        f'<a href="{FRONTEND_URL}/profile">your profile</a>.</p>'
    )
    return subject, html, text


def claim_approved_email(name: str, item_title: str, link: str) -> tuple[str, str, str]:
    title = _one_line(item_title)
    subject = f"Your claim was approved: {title}"
    text = (
        f"Hi {name},\n\n"
        f'Good news! Your claim for "{title}" was approved. Open the item to see '
        f"the finder's contact details and arrange the handover:\n{link}\n\n{_footer()}"
    )
    html = (
        f"<p>Hi {escape(name)},</p>"
        f"<p>Good news! Your claim for <strong>{escape(title)}</strong> was approved. "
        "Open the item to see the finder's contact details and arrange the handover:</p>"
        f'<p><a href="{link}">Open the item</a></p>'
        f'<p style="color:#6b6672;font-size:12px">You can turn these emails off in '
        f'<a href="{FRONTEND_URL}/profile">your profile</a>.</p>'
    )
    return subject, html, text


def claim_rejected_email(name: str, item_title: str, link: str) -> tuple[str, str, str]:
    title = _one_line(item_title)
    subject = f"Your claim was not approved: {title}"
    text = (
        f"Hi {name},\n\n"
        f'Your claim for "{title}" was not approved. The item may have gone to '
        f"someone else, or the finder couldn't confirm it was yours.\n{link}\n\n{_footer()}"
    )
    html = (
        f"<p>Hi {escape(name)},</p>"
        f"<p>Your claim for <strong>{escape(title)}</strong> was not approved. "
        "The item may have gone to someone else, or the finder couldn't confirm it was yours.</p>"
        f'<p><a href="{link}">View the item</a></p>'
        f'<p style="color:#6b6672;font-size:12px">You can turn these emails off in '
        f'<a href="{FRONTEND_URL}/profile">your profile</a>.</p>'
    )
    return subject, html, text


def chat_message_email(name: str, item_title: str, link: str) -> tuple[str, str, str]:
    title = _one_line(item_title)
    subject = f"New message about: {title}"
    text = (
        f"Hi {name},\n\n"
        f'You have a new message about "{title}". Open the item to read and reply:\n'
        f"{link}\n\n{_footer()}"
    )
    html = (
        f"<p>Hi {escape(name)},</p>"
        f"<p>You have a new message about <strong>{escape(title)}</strong>. "
        "Open the item to read and reply:</p>"
        f'<p><a href="{link}">Open the chat</a></p>'
        f'<p style="color:#6b6672;font-size:12px">You can turn these emails off in '
        f'<a href="{FRONTEND_URL}/profile">your profile</a>.</p>'
    )
    return subject, html, text


def saved_search_match_email(
    name: str, item_title: str, search_label: str, link: str
) -> tuple[str, str, str]:
    title = _one_line(item_title)
    subject = f"New match for your saved search: {title}"
    text = (
        f"Hi {name},\n\n"
        f'A new item matches your saved search ({search_label}): "{title}".\n'
        f"{link}\n\n{_footer()}"
    )
    html = (
        f"<p>Hi {escape(name)},</p>"
        f"<p>A new item matches your saved search (<em>{escape(search_label)}</em>): "
        f"<strong>{escape(title)}</strong>.</p>"
        f'<p><a href="{link}">View the item</a></p>'
        f'<p style="color:#6b6672;font-size:12px">You can turn these emails off in '
        f'<a href="{FRONTEND_URL}/profile">your profile</a>.</p>'
    )
    return subject, html, text


def content_hidden_email(name: str, what: str, link: str) -> tuple[str, str, str]:
    what = _one_line(what)
    subject = f"Hidden while we check it: {what}"
    text = (
        f"Hi {name},\n\n"
        f"Several people reported {what}, so others can't see it for now. You still "
        f"can, and an admin will restore or remove it.\n{link}\n\n{_footer()}"
    )
    html = (
        f"<p>Hi {escape(name)},</p>"
        f"<p>Several people reported <strong>{escape(what)}</strong>, so others can't "
        "see it for now. You still can, and an admin will restore or remove it.</p>"
        f'<p><a href="{link}">Open it</a></p>'
        f'<p style="color:#6b6672;font-size:12px">You can turn these emails off in '
        f'<a href="{FRONTEND_URL}/profile">your profile</a>.</p>'
    )
    return subject, html, text


def expiry_warning_email(
    name: str, title: str, days: int, link: str
) -> tuple[str, str, str]:
    title = _one_line(title)
    subject = f"Still open? {title}"
    text = (
        f"Hi {name},\n\n"
        f"Your post {title} will be archived in about {days} days. If it's still "
        f"open, renew it on its page. Nothing gets deleted.\n{link}\n\n{_footer()}"
    )
    html = (
        f"<p>Hi {escape(name)},</p>"
        f"<p>Your post <strong>{escape(title)}</strong> will be archived in about "
        f"{days} days. If it's still open, renew it on its page. Nothing gets "
        "deleted.</p>"
        f'<p><a href="{link}">Open your post</a></p>'
        f'<p style="color:#6b6672;font-size:12px">You can turn these emails off in '
        f'<a href="{FRONTEND_URL}/profile">your profile</a>.</p>'
    )
    return subject, html, text


def loan_email(
    name: str, headline: str, title: str, due: str, link: str
) -> tuple[str, str, str]:
    title = _one_line(title)
    subject = f"{headline}: {title}"
    text = (
        f"Hi {name},\n\n{headline}: {title}\nReturn date: {due}\n{link}\n\n"
        f"{_footer()}"
    )
    html = (
        f"<p>Hi {escape(name)},</p>"
        f"<p>{escape(headline)}: <strong>{escape(title)}</strong><br>"
        f"Return date: {due}</p>"
        f'<p><a href="{link}">Open the listing</a></p>'
        f'<p style="color:#6b6672;font-size:12px">You can turn these emails off in '
        f'<a href="{FRONTEND_URL}/profile">your profile</a>.</p>'
    )
    return subject, html, text