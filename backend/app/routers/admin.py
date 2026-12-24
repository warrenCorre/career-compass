from datetime import timedelta
from typing import Annotated

from fastapi import APIRouter, Cookie, Depends, HTTPException, Query, Response, status
from sqlalchemy import delete, func, or_, select

from app import limits
from app.db import Db
from app.deps import ADMIN_COOKIE, ClientIp, CurrentAdmin, check_origin, current_admin
from app.models import Admin, AdminSession, User, now
from app.schemas import AdminLoginIn, AdminOut, AdminUserOut, AdminUsersOut
from app.security import hash_token, match_totp, new_token, verify_password

SESSION_LIFETIME = timedelta(hours=8)

# Login and logout. Everything else goes on `router`, which always needs an admin.
public_router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(check_origin)])
router = APIRouter(
    prefix="/admin",
    tags=["admin"],
    dependencies=[Depends(check_origin), Depends(current_admin)],
)


@public_router.post("/login")
def login(data: AdminLoginIn, response: Response, db: Db, ip: ClientIp) -> AdminOut:
    window = timedelta(minutes=15)
    limits.hit(db, "admin-login-ip", ip, limit=20, per=window)
    limits.hit(db, "admin-login", data.email, limit=5, per=window)

    # Locked, so the same 2FA code can't be used by two requests at once.
    admin = db.scalar(select(Admin).where(Admin.email == data.email).with_for_update())
    correct = verify_password(data.password, admin.password_hash if admin else None)
    step = (
        match_totp(admin.totp_secret, data.code, admin.totp_last_step)
        if admin and correct
        else None
    )
    if not admin or step is None:
        # One message for every case, so it never confirms a correct password.
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Wrong email, password or code.")

    admin.totp_last_step = step
    limits.clear(db, "admin-login", data.email)
    db.execute(delete(AdminSession).where(AdminSession.expires_at <= now()))
    token = new_token()
    db.add(
        AdminSession(
            token_hash=hash_token(token), admin_id=admin.id, expires_at=now() + SESSION_LIFETIME
        )
    )
    db.commit()
    response.set_cookie(
        ADMIN_COOKIE,
        token,
        max_age=int(SESSION_LIFETIME.total_seconds()),
        secure=True,
        httponly=True,
        samesite="strict",
    )
    return AdminOut.model_validate(admin)


@public_router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(
    response: Response,
    db: Db,
    session_token: Annotated[str | None, Cookie(alias=ADMIN_COOKIE)] = None,
) -> None:
    if session_token:
        db.execute(delete(AdminSession).where(AdminSession.token_hash == hash_token(session_token)))
        db.commit()
    response.delete_cookie(ADMIN_COOKIE, secure=True, httponly=True, samesite="strict")


@router.get("/me")
def get_admin(admin: CurrentAdmin) -> AdminOut:
    return AdminOut.model_validate(admin)


@router.get("/users")
def list_users(
    db: Db,
    search: Annotated[str, Query(max_length=100)] = "",
    limit: Annotated[int, Query(ge=1, le=100)] = 25,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> AdminUsersOut:
    query = select(User)
    if search:
        query = query.where(
            or_(
                *(
                    column.icontains(search, autoescape=True)
                    for column in (User.first_name, User.last_name, User.username, User.email)
                )
            )
        )
    total = db.scalar(select(func.count()).select_from(query.subquery())) or 0
    users = db.scalars(query.order_by(User.created_at.desc(), User.id).limit(limit).offset(offset))
    return AdminUsersOut(total=total, users=[AdminUserOut.model_validate(u) for u in users])
