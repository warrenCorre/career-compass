import logging

import httpx

from app.config import settings

logger = logging.getLogger("uvicorn.error")


def send_reset_code(email: str, name: str, code: str) -> None:
    api_key = settings.brevo_api_key.get_secret_value()
    if not api_key:
        if settings.environment == "development":
            logger.info("Password reset code for %s: %s", email, code)
        else:
            logger.error("BREVO_API_KEY is not set, so no reset email was sent.")
        return

    text = (
        f"Hi {name},\n\nYour CareerCompass reset code is {code}. It works for 15 minutes.\n\n"
        "If you didn't ask for this, you can ignore this email."
    )
    try:
        httpx.post(
            "https://api.brevo.com/v3/smtp/email",
            headers={"api-key": api_key},
            json={
                "sender": {"name": "CareerCompass", "email": settings.mail_from},
                "to": [{"email": email}],
                "subject": "Your CareerCompass reset code",
                "textContent": text,
            },
            timeout=15,
        ).raise_for_status()
    except httpx.HTTPError:
        logger.exception("Could not send the reset email.")
