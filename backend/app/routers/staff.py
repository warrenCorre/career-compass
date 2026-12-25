"""Staff accounts. An admin makes a link, and the staff member uses it to set up their own login.

Admins are only made with the command line, so nobody can become one through the web.
"""

import uuid
from datetime import timedelta
from typing import Annotated

import pyotp
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import delete, select

from app import limits
from app.db import Db
from app.deps import ClientIp, check_origin, not_for_staff
from app.models import Admin, AdminSession, now
from app.schemas import (
    AcceptInviteIn,
    InviteDetailsOut,
    InviteOut,
    InviteTokenIn,
    StaffIn,
    StaffOut,
)
from app.security import (
    decrypt_totp_secret,
    encrypt_totp_secret,
    hash_password,
    hash_token,
    match_totp,
    new_token,
)

INVITE_LIFETIME = timedelta(hours=48)

# For someone who has an invite link but no login yet.
public_router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(check_origin)])
router = APIRouter(
    prefix="/admin/staff",
    tags=["admin"],
    dependencies=[Depends(check_origin), Depends(not_for_staff)],
)


def find_staff(staff_id: uuid.UUID, db: Db) -> Admin:
    staff = db.scalar(select(Admin).where(Admin.id == staff_id, Admin.role == "staff"))
    if not staff:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "There is no staff member with that id.")
    return staff


Staff = Annotated[Admin, Depends(find_staff)]


def invite(db: Db, staff: Admin) -> InviteOut:
    """Make a new link. Their old password, 2FA key and link stop working at once."""
    token = new_token()
    staff.password_hash = None
    staff.totp_secret = encrypt_totp_secret(pyotp.random_base32())
    staff.totp_last_step = 0
    staff.invite_hash = hash_token(token)
    staff.invite_expires_at = now() + INVITE_LIFETIME
    db.add(staff)
    db.flush()
    db.execute(delete(AdminSession).where(AdminSession.admin_id == staff.id))
    db.commit()
    return InviteOut(token=token, expires_at=staff.invite_expires_at)


@router.get("")
def list_staff(db: Db) -> list[StaffOut]:
    staff = db.scalars(select(Admin).where(Admin.role == "staff").order_by(Admin.email))
    return [StaffOut(id=s.id, email=s.email, ready=s.password_hash is not None) for s in staff]


@router.post("", status_code=status.HTTP_201_CREATED)
def add_staff(data: StaffIn, db: Db) -> InviteOut:
    if db.scalar(select(Admin.id).where(Admin.email == data.email)):
        raise HTTPException(status.HTTP_409_CONFLICT, "That email already has an account.")
    return invite(db, Admin(email=data.email, role="staff"))


@router.post("/{staff_id}/invite")
def invite_again(staff: Staff, db: Db) -> InviteOut:
    return invite(db, staff)


@router.delete("/{staff_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_staff(staff: Staff, db: Db) -> None:
    db.delete(staff)
    db.commit()


def find_invited(token: str, db: Db, ip: str) -> Admin:
    limits.hit(db, "invite", ip, limit=20, per=timedelta(minutes=15))
    # Locked, so a link can't be used by two requests at once.
    staff = db.scalar(
        select(Admin)
        .where(Admin.invite_hash == hash_token(token), Admin.invite_expires_at > now())
        .with_for_update()
    )
    if not staff:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST, "This link has expired or was used. Ask for a new one."
        )
    return staff


@public_router.post("/invite")
def open_invite(data: InviteTokenIn, db: Db, ip: ClientIp) -> InviteDetailsOut:
    staff = find_invited(data.token, db, ip)
    key = decrypt_totp_secret(staff.totp_secret)
    url = pyotp.TOTP(key).provisioning_uri(staff.email, issuer_name="CareerCompass")
    return InviteDetailsOut(email=staff.email, totp_key=key, totp_url=url)


@public_router.put("/invite", status_code=status.HTTP_204_NO_CONTENT)
def accept_invite(data: AcceptInviteIn, db: Db, ip: ClientIp) -> None:
    staff = find_invited(data.token, db, ip)
    # Asking for a code proves the authenticator app works before the link is used up.
    step = match_totp(staff.totp_secret, data.code, staff.totp_last_step)
    if step is None:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST, "That code is wrong. Try the newest one in your app."
        )
    staff.password_hash = hash_password(data.password)
    staff.totp_last_step = step
    staff.invite_hash = staff.invite_expires_at = None
    db.commit()
