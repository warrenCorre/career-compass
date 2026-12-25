import base64
import hashlib
import hmac
import secrets
import time
import uuid
from datetime import timedelta

import jwt
import pyotp
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError
from cryptography.fernet import Fernet

from app.config import settings
from app.models import now

ACCESS_TOKEN_LIFETIME = timedelta(minutes=15)

# OWASP's minimum. The library's default takes 64 MB each time, too much for a class at once.
_hasher = PasswordHasher(time_cost=2, memory_cost=19456, parallelism=1)
_secret = settings.secret_key.get_secret_value().encode()
# Checked when an account doesn't exist, so both cases take the same time.
_dummy_hash = _hasher.hash(secrets.token_urlsafe())


def _derive(purpose: str) -> bytes:
    return hmac.digest(_secret, purpose.encode(), "sha256")


_jwt_key = _derive("access-token")
_totp_box = Fernet(base64.urlsafe_b64encode(_derive("totp-secret")))


def hash_password(password: str) -> str:
    return _hasher.hash(password)


def verify_password(password: str, password_hash: str | None) -> bool:
    try:
        _hasher.verify(password_hash or _dummy_hash, password)
    except (VerificationError, InvalidHashError):
        return False
    return password_hash is not None


def is_outdated(password_hash: str) -> bool:
    return _hasher.check_needs_rehash(password_hash)


def new_token() -> str:
    return secrets.token_urlsafe(32)


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def hash_reset_code(user_id: uuid.UUID, code: str) -> str:
    # Keyed, because six digits are easy to guess from a plain hash.
    return hmac.new(_derive("reset-code"), f"{user_id}:{code}".encode(), "sha256").hexdigest()


def create_access_token(user_id: uuid.UUID, family_id: uuid.UUID) -> str:
    claims = {"sub": str(user_id), "sid": str(family_id), "exp": now() + ACCESS_TOKEN_LIFETIME}
    return jwt.encode(claims, _jwt_key, algorithm="HS256")


def read_access_token(token: str) -> tuple[uuid.UUID, uuid.UUID] | None:
    try:
        claims = jwt.decode(
            token, _jwt_key, algorithms=["HS256"], options={"require": ["sub", "sid", "exp"]}
        )
        return uuid.UUID(claims["sub"]), uuid.UUID(claims["sid"])
    except (jwt.InvalidTokenError, ValueError):
        return None


def encrypt_totp_secret(secret: str) -> str:
    return _totp_box.encrypt(secret.encode()).decode()


def decrypt_totp_secret(encrypted_secret: str) -> str:
    return _totp_box.decrypt(encrypted_secret.encode()).decode()


def match_totp(encrypted_secret: str, code: str, last_step: int) -> int | None:
    """Return the time step the code belongs to, or None if it's wrong or already used."""
    totp = pyotp.TOTP(decrypt_totp_secret(encrypted_secret))
    current = int(time.time()) // totp.interval
    for step in (current - 1, current, current + 1):
        if step > last_step and hmac.compare_digest(totp.generate_otp(step), code):
            return step
    return None
