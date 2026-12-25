import hmac
import secrets
import uuid
from datetime import timedelta

from fastapi import APIRouter, BackgroundTasks, HTTPException, status
from sqlalchemy import delete, or_, select, update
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
    is_outdated,
    new_token,
    verify_password,
)

router = APIRouter(prefix="/auth", tags=["auth"])

REFRESH_LIFETIME = timedelta(days=60)
# Requests this close together may cross, so they don't cancel each other's new token.
REFRESH_RETRY_WINDOW = timedelta(seconds=30)
RESET_CODE_LIFETIME = timedelta(minutes=15)
RESET_CODE_ATTEMPTS = 5
WRONG_LOGINS_PER_ADDRESS = 200  # in 15 minutes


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
    db.execute(
        delete(RefreshToken).where(
            RefreshToken.user_id == user.id, RefreshToken.expires_at <= now()
        )
    )
    tokens = issue_tokens(db, user, uuid.uuid4())
    db.commit()
    return SessionOut(user=UserOut.model_validate(user), **tokens.model_dump())


@router.post("/signup", status_code=status.HTTP_201_CREATED)
def signup(data: SignupIn, db: Db, ip: ClientIp) -> SessionOut:
    # A whole school can share one address: 1,000 students an hour, with room for second tries.
    # Guessing one student's password is stopped by the limits per account, in login().
    limits.hit(db, "signup", ip, limit=3000, per=timedelta(hours=1))
    taken = db.scalars(
        select(User).where(or_(User.email == data.email, User.username == data.username))
    ).all()
    if any(u.email == data.email for u in taken):
        raise HTTPException(status.HTTP_409_CONFLICT, "This email already has an account.")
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
    limits.hit(db, "check-username", ip, limit=10_000, per=timedelta(hours=1))
    taken = db.scalar(select(User.id).where(User.username == data.username))
    return UsernameOut(available=taken is None)


@router.post("/login")
def login(data: LoginIn, db: Db, ip: ClientIp) -> SessionOut:
    window = timedelta(minutes=15)
    # Counts wrong tries only, so a whole school on one address can log in at once.
    limits.hit(db, "login-ip", ip, limit=WRONG_LOGINS_PER_ADDRESS, per=window)
    # Before the next one, so that one address can't use up all the tries of an account.
    limits.hit(db, "login", data.identifier, ip, limit=5, per=window)
    limits.hit(db, "login-account", data.identifier, limit=50, per=window)

    # Locked, so logging in can't undo a password change that happens at the same moment.
    user = db.scalar(
        select(User)
        .where(or_(User.email == data.identifier, User.username == data.identifier))
        .with_for_update(key_share=True)
    )
    correct = verify_password(data.password, user.password_hash if user else None)
    if not user or not correct or not user.is_active:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Wrong username, email or password.")

    if is_outdated(user.password_hash):
        user.password_hash = hash_password(data.password)
    limits.clear(db, "login", data.identifier, ip)
    limits.forgive(db, "login-ip", ip)
    return start_session(db, user)


def revoke_family(db: Session, family_id: uuid.UUID) -> None:
    db.execute(
        update(RefreshToken)
        .where(RefreshToken.family_id == family_id, RefreshToken.revoked_at.is_(None))
        .values(revoked_at=now())
    )


def lock_token_owner(db: Session, token_hash: str) -> User | None:
    """Anything that changes a student's logins locks the student first, then their tokens."""
    return db.scalar(
        select(User)
        .join(RefreshToken, RefreshToken.user_id == User.id)
        .where(RefreshToken.token_hash == token_hash)
        .with_for_update(key_share=True, of=User)
    )


@router.post("/refresh")
def refresh(data: RefreshIn, db: Db) -> TokensOut:
    """Swap a refresh token for new tokens.

    The reply can get lost, so the old token keeps working until the new one has been used.
    """
    expired = HTTPException(status.HTTP_401_UNAUTHORIZED, "Please log in again.")
    token_hash = hash_token(data.refresh_token)
    user = lock_token_owner(db, token_hash)
    # Read after the lock, so it shows what an earlier request did.
    token = db.scalar(select(RefreshToken).where(RefreshToken.token_hash == token_hash))
    if not user or not user.is_active or not token or token.expires_at <= now():
        raise expired

    family = RefreshToken.family_id == token.family_id
    replaced = token.rotated_at and db.scalar(
        select(RefreshToken.id).where(family, RefreshToken.rotated_at > token.rotated_at).limit(1)
    )
    if token.revoked_at or replaced:
        # Two phones hold tokens from one login, so someone copied one. End it for both.
        revoke_family(db, token.family_id)
        db.commit()
        raise expired

    if not token.rotated_at or token.rotated_at < now() - REFRESH_RETRY_WINDOW:
        # Any other unused token was in a reply that never arrived.
        db.execute(
            update(RefreshToken)
            .where(
                family,
                RefreshToken.id != token.id,
                RefreshToken.rotated_at.is_(None),
                RefreshToken.revoked_at.is_(None),
            )
            .values(revoked_at=now())
        )
    token.rotated_at = now()
    tokens = issue_tokens(db, user, token.family_id)
    db.commit()
    return tokens


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(data: RefreshIn, db: Db) -> None:
    token_hash = hash_token(data.refresh_token)
    lock_token_owner(db, token_hash)
    token = db.scalar(select(RefreshToken).where(RefreshToken.token_hash == token_hash))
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
        background.add_task(send_reset_code, user.email, code)
    # Same answer either way, so nobody can use this to find out who has an account.
    return Message(message="If that email has an account, we sent it a reset code.")


@router.post("/reset-password")
def reset_password(data: ResetPasswordIn, db: Db, ip: ClientIp) -> Message:
    limits.hit(db, "reset-ip", ip, limit=50, per=timedelta(hours=1))
    invalid = HTTPException(status.HTTP_400_BAD_REQUEST, "That code is wrong or has expired.")

    user = db.scalar(
        select(User).where(User.email == data.email, User.is_active).with_for_update(key_share=True)
    )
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
    # The code proved who they are, so earlier wrong passwords don't keep them out.
    for identifier in (user.email, user.username):
        limits.clear(db, "login", identifier, ip)
        limits.clear(db, "login-account", identifier)
    db.commit()
    return Message(message="Password changed. Please log in.")
