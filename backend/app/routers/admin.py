import hashlib
import json
import uuid
from datetime import timedelta
from typing import Annotated, Literal

from fastapi import APIRouter, Cookie, Depends, HTTPException, Query, Response, status
from sqlalchemy import delete, func, or_, select
from sqlalchemy.dialects.postgresql import distinct_on

from app import guides, limits
from app.db import Db
from app.deps import (
    ADMIN_COOKIE,
    ClientIp,
    CurrentAdmin,
    check_origin,
    current_admin,
    find_course,
    not_for_staff,
)
from app.models import Admin, AdminSession, Assessment, Course, CourseGuide, User, now
from app.schemas import (
    AdminGuideOut,
    AdminLoginIn,
    AdminOut,
    AdminUserIn,
    AdminUserOut,
    AdminUsersOut,
    CourseCountOut,
    OverviewOut,
    PublishIn,
)
from app.security import hash_token, match_totp, new_token, verify_password

SESSION_LIFETIME = timedelta(hours=8)

# Login and logout. Everything else goes on `router`, which always needs an admin or staff.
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


@router.get("/overview")
def get_overview(db: Db) -> OverviewOut:
    def count(query) -> int:
        return db.scalar(select(func.count()).select_from(query.subquery())) or 0

    # Totals only, so this page never shows one student's results.
    latest = (
        select(Assessment.matches[0]["code"].astext.label("code"))
        .ext(distinct_on(Assessment.user_id))
        .order_by(Assessment.user_id, Assessment.created_at.desc())
        .subquery()
    )
    top = db.execute(
        select(Course.code, Course.name, func.count().label("students"))
        .join(latest, latest.c.code == Course.code)
        .group_by(Course.code, Course.name)
        .order_by(func.count().desc(), Course.name)
        .limit(5)
    )
    guides_by_status = dict(
        db.execute(select(CourseGuide.status, func.count()).group_by(CourseGuide.status)).all()
    )
    return OverviewOut(
        students=count(select(User.id)),
        new_students=count(select(User.id).where(User.created_at > now() - timedelta(days=7))),
        students_with_results=count(select(Assessment.user_id).distinct()),
        top_courses=[CourseCountOut(**row._mapping) for row in top],
        drafts=guides_by_status.get("draft", 0),
        published=guides_by_status.get("published", 0),
        courses=count(select(Course.id)),
    )


@router.get("/users", dependencies=[Depends(not_for_staff)])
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


@router.patch("/users/{user_id}", dependencies=[Depends(not_for_staff)])
def update_user(user_id: uuid.UUID, data: AdminUserIn, db: Db) -> AdminUserOut:
    """Lock a student's account, or unlock it. A locked student is logged out at once."""
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "There is no student with that id.")
    user.is_active = data.is_active
    db.commit()
    return AdminUserOut.model_validate(user)


def _guide_out(course: Course, texts: dict[str, dict]) -> AdminGuideOut:
    draft, published = texts.get("draft"), texts.get("published")
    seen = json.dumps([draft, published], sort_keys=True)
    return AdminGuideOut(
        code=course.code,
        name=course.name,
        draft=draft,
        published=published,
        version=hashlib.sha256(seen.encode()).hexdigest(),
    )


def _guide_of(db: Db, course: Course) -> AdminGuideOut:
    saved = db.scalars(select(CourseGuide).where(CourseGuide.course_id == course.id))
    return _guide_out(course, {guide.status: guide.content for guide in saved})


def _lock_guide(db: Db, course: Course) -> AdminGuideOut:
    """The guide as it is now. Of two people changing it at the same moment, the second waits."""
    db.execute(select(Course.id).where(Course.id == course.id).with_for_update())
    return _guide_of(db, course)


@router.get("/guides")
def list_guides(db: Db) -> list[AdminGuideOut]:
    saved: dict[int, dict[str, dict]] = {}
    for guide in db.scalars(select(CourseGuide)):
        saved.setdefault(guide.course_id, {})[guide.status] = guide.content
    return [
        _guide_out(course, saved.get(course.id, {}))
        for course in db.scalars(select(Course).order_by(Course.category_id, Course.name))
    ]


@router.put("/guides/{code}/published")
def publish_guide(
    data: PublishIn,
    course: Annotated[Course, Depends(find_course)],
    admin: CurrentAdmin,
    db: Db,
) -> AdminGuideOut:
    """Show this text to students. The admin may have edited the draft first."""
    now_saved = _lock_guide(db, course)
    if not now_saved.draft and now_saved.published == data.content:
        return now_saved  # sent again, because the reply to the first one got lost
    if now_saved.version != data.version:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            "Someone changed this guide after you opened it, so your text was not published. "
            "Copy what you want to keep, then open the newest version.",
        )
    try:
        guides.publish(db, course, data.content, admin)
    except guides.GuideError as error:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, str(error)) from error
    return _guide_of(db, course)


@router.delete("/guides/{code}/{which}", status_code=status.HTTP_204_NO_CONTENT)
def remove_guide(
    which: Literal["draft", "published"],
    course: Annotated[Course, Depends(find_course)],
    version: Annotated[str, Query(max_length=100)],
    db: Db,
) -> None:
    now_saved = _lock_guide(db, course)
    if getattr(now_saved, which) is None:
        return
    if now_saved.version != version:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            "Someone changed this guide after you opened it, so nothing was removed. "
            "Open the newest version first.",
        )
    db.execute(
        delete(CourseGuide).where(CourseGuide.course_id == course.id, CourseGuide.status == which)
    )
    db.commit()
