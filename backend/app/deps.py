import uuid
from typing import Annotated

from fastapi import Cookie, Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select

from app.config import settings
from app.db import Db
from app.models import Admin, AdminSession, Course, RefreshToken, User, now
from app.security import hash_token, read_access_token

# The __Host- prefix makes browsers insist on HTTPS and keep the cookie on this host only.
ADMIN_COOKIE = "__Host-careercompass_admin"

bearer = HTTPBearer(auto_error=False)


def client_ip(request: Request) -> str:
    return request.client.host if request.client else "unknown"


ClientIp = Annotated[str, Depends(client_ip)]


def token_ids(
    request: Request,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
) -> tuple[uuid.UUID, uuid.UUID] | None:
    """The student and the login that a request's token says it is from."""
    ids = read_access_token(credentials.credentials) if credentials else None
    if ids:
        request.state.user_id = ids[0]  # for the request log
    return ids


TokenIds = Annotated[tuple[uuid.UUID, uuid.UUID] | None, Depends(token_ids)]


def current_user(db: Db, ids: TokenIds) -> User:
    if ids:
        user_id, family_id = ids
        # Checking the family makes logout and password resets take effect at once.
        signed_in = (
            select(RefreshToken.id)
            .where(
                RefreshToken.family_id == family_id,
                RefreshToken.user_id == user_id,
                RefreshToken.revoked_at.is_(None),
            )
            .exists()
        )
        user = db.scalar(select(User).where(User.id == user_id, User.is_active, signed_in))
        if user:
            return user
    raise HTTPException(
        status.HTTP_401_UNAUTHORIZED,
        "Please log in again.",
        headers={"WWW-Authenticate": "Bearer"},
    )


CurrentUser = Annotated[User, Depends(current_user)]


def check_origin(request: Request) -> None:
    """Block other websites from sending admin requests with the admin's cookie."""
    if request.method in ("GET", "HEAD"):
        return
    if request.headers.get("origin") not in settings.allowed_origins:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Request blocked.")


def current_admin(
    db: Db, session_token: Annotated[str | None, Cookie(alias=ADMIN_COOKIE)] = None
) -> Admin:
    if session_token:
        admin = db.scalar(
            select(Admin)
            .join(AdminSession, AdminSession.admin_id == Admin.id)
            .where(
                AdminSession.token_hash == hash_token(session_token),
                AdminSession.expires_at > now(),
            )
        )
        if admin:
            return admin
    raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Please log in.")


CurrentAdmin = Annotated[Admin, Depends(current_admin)]


def not_for_staff(admin: CurrentAdmin) -> None:
    if admin.role != "admin":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Only an admin can do this.")


def find_course(code: str, db: Db) -> Course:
    course = db.scalar(select(Course).where(Course.code == code))
    if not course:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "There is no course with that code.")
    return course
