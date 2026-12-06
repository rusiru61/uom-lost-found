from html import escape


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