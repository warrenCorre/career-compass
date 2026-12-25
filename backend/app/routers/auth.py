import hmac
import secrets
import uuid
from datetime import timedelta

from fastapi import APIRouter, BackgroundTasks, HTTPException, status
from sqlalchemy import or_, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app import limits
from app.db import Db
from app.deps import ClientIp
from app.mail import send_reset_code
from app.models import PasswordReset, RefreshToken, User, now
from app.schemas import (
    ForgotPasswordIn,
    LoginIn,
    Message,
    RefreshIn,
    ResetPasswordIn,
    SessionOut,
    SignupIn,
    TokensOut,
    UsernameIn,
    UsernameOut,
    UserOut,
)
from app.security import (
    create_access_token,
    hash_password,
    hash_reset_code,
    hash_token,
    new_token,
    verify_password,
)

router = APIRouter(prefix="/auth", tags=["auth"])

REFRESH_LIFETIME = timedelta(days=60)
# If a phone loses signal before the new token arrives, it can retry with the old one.
REFRESH_RETRY_WINDOW = timedelta(seconds=30)
RESET_CODE_LIFETIME = timedelta(minutes=15)
RESET_CODE_ATTEMPTS = 5


def issue_tokens(db: Session, user: User, family_id: uuid.UUID) -> TokensOut:
    refresh_token = new_token()
    db.add(
        RefreshToken(
            user_id=user.id,
            family_id=family_id,
            token_hash=hash_token(refresh_token),
            expires_at=now() + REFRESH_LIFETIME,
        )
    )
    return TokensOut(
        access_token=create_access_token(user.id, family_id), refresh_token=refresh_token
    )


def start_session(db: Session, user: User) -> SessionOut:
    user.last_login_at = now()
    tokens = issue_tokens(db, user, uuid.uuid4())
    db.commit()
    return SessionOut(user=UserOut.model_validate(user), **tokens.model_dump())


@router.post("/signup", status_code=status.HTTP_201_CREATED)
def signup(data: SignupIn, db: Db, ip: ClientIp) -> SessionOut:
    # High enough for a class signing up together on school Wi-Fi.
    limits.hit(db, "signup", ip, limit=100, per=timedelta(hours=1))
    taken = db.scalars(
        select(User).where(or_(User.email == data.email, User.username == data.username))
    ).all()
    if any(u.email == data.email for u in taken):
        raise HTTPException(status.HTTP_409_CONFLICT, "Email already registered.")
    if taken:
        raise HTTPException(status.HTTP_409_CONFLICT, "Username already taken.")

    user = User(**data.model_dump(exclude={"password"}), password_hash=hash_password(data.password))
    db.add(user)
    try:
        db.flush()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, "Email or username already taken.") from None
    return start_session(db, user)


@router.post("/check-username")
def check_username(data: UsernameIn, db: Db, ip: ClientIp) -> UsernameOut:
    """Signing up says the same when a username is taken, so this gives nothing new away."""
    limits.hit(db, "check-username", ip, limit=1000, per=timedelta(hours=1))
    taken = db.scalar(select(User.id).where(User.username == data.username))
    return UsernameOut(available=taken is None)


@router.post("/login")
def login(data: LoginIn, db: Db, ip: ClientIp) -> SessionOut:
    window = timedelta(minutes=15)
    limits.hit(db, "login-ip", ip, limit=200, per=window)
    limits.hit(db, "login-account", data.identifier, limit=50, per=window)
    limits.hit(db, "login", data.identifier, ip, limit=5, per=window)

    user = db.scalar(
        select(User).where(or_(User.email == data.identifier, User.username == data.identifier))
    )
    correct = verify_password(data.password, user.password_hash if user else None)
    if not user or not correct or not user.is_active:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Wrong username, email or password.")

    limits.clear(db, "login", data.identifier, ip)
    return start_session(db, user)


def revoke_family(db: Session, family_id: uuid.UUID) -> None:
    db.execute(
        update(RefreshToken)
        .where(RefreshToken.family_id == family_id, RefreshToken.revoked_at.is_(None))
        .values(revoked_at=now())
    )


@router.post("/refresh")
def refresh(data: RefreshIn, db: Db) -> TokensOut:
    expired = HTTPException(status.HTTP_401_UNAUTHORIZED, "Please log in again.")
    token = db.scalar(
        select(RefreshToken)
        .where(RefreshToken.token_hash == hash_token(data.refresh_token))
        .with_for_update()
    )
    if not token or token.revoked_at or token.expires_at <= now():
        raise expired
    if token.rotated_at and token.rotated_at < now() - REFRESH_RETRY_WINDOW:
        # An old token came back, so someone may have copied it. End this login everywhere.
        revoke_family(db, token.family_id)
        db.commit()
        raise expired
    user = db.get(User, token.user_id)
    if not user or not user.is_active:
        raise expired

    token.rotated_at = token.rotated_at or now()
    tokens = issue_tokens(db, user, token.family_id)
    db.commit()
    return tokens


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(data: RefreshIn, db: Db) -> None:
    token = db.scalar(
        select(RefreshToken).where(RefreshToken.token_hash == hash_token(data.refresh_token))
    )
    if token:
        revoke_family(db, token.family_id)
        db.commit()


@router.post("/forgot-password", status_code=status.HTTP_202_ACCEPTED)
def forgot_password(
    data: ForgotPasswordIn, db: Db, ip: ClientIp, background: BackgroundTasks
) -> Message:
    limits.hit(db, "forgot-ip", ip, limit=50, per=timedelta(hours=1))
    limits.hit(db, "forgot", data.email, limit=3, per=timedelta(hours=1))

    user = db.scalar(select(User).where(User.email == data.email, User.is_active))
    if user:
        code = f"{secrets.randbelow(1_000_000):06}"
        db.merge(
            PasswordReset(
                user_id=user.id,
                code_hash=hash_reset_code(user.id, code),
                expires_at=now() + RESET_CODE_LIFETIME,
                attempts=0,
            )
        )
        db.commit()
        background.add_task(send_reset_code, user.email, user.first_name, code)
    # Same answer either way, so nobody can use this to find out who has an account.
    return Message(message="If that email has an account, we sent it a reset code.")


@router.post("/reset-password")
def reset_password(data: ResetPasswordIn, db: Db, ip: ClientIp) -> Message:
    limits.hit(db, "reset-ip", ip, limit=50, per=timedelta(hours=1))
    invalid = HTTPException(status.HTTP_400_BAD_REQUEST, "That code is wrong or has expired.")

    user = db.scalar(select(User).where(User.email == data.email, User.is_active))
    reset = db.get(PasswordReset, user.id, with_for_update=True) if user else None
    if not user or not reset or reset.expires_at <= now():
        raise invalid
    if reset.attempts >= RESET_CODE_ATTEMPTS:
        raise invalid
    if not hmac.compare_digest(reset.code_hash, hash_reset_code(user.id, data.code)):
        reset.attempts += 1
        db.commit()
        raise invalid

    user.password_hash = hash_password(data.new_password)
    db.delete(reset)
    db.execute(
        update(RefreshToken)
        .where(RefreshToken.user_id == user.id, RefreshToken.revoked_at.is_(None))
        .values(revoked_at=now())
    )
    db.commit()
    return Message(message="Password changed. Please log in.")
