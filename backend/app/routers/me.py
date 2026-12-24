from datetime import timedelta
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import delete, select
from sqlalchemy.dialects.postgresql import insert

from app import limits
from app.db import Db
from app.deps import CurrentUser, find_course
from app.models import Course, SavedCourse
from app.schemas import CourseOut, DeleteAccountIn, ProfileIn, UserOut
from app.security import verify_password

router = APIRouter(prefix="/me", tags=["me"])


@router.get("")
def get_me(user: CurrentUser) -> UserOut:
    return UserOut.model_validate(user)


@router.patch("")
def update_me(data: ProfileIn, user: CurrentUser, db: Db) -> UserOut:
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(user, field, value)
    db.commit()
    return UserOut.model_validate(user)


@router.post("/delete", status_code=status.HTTP_204_NO_CONTENT)
def delete_me(data: DeleteAccountIn, user: CurrentUser, db: Db) -> None:
    limits.hit(db, "delete-account", str(user.id), limit=5, per=timedelta(minutes=15))
    if not verify_password(data.password, user.password_hash):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Wrong password.")
    db.delete(user)
    db.commit()


@router.get("/saved")
def list_saved(user: CurrentUser, db: Db) -> list[CourseOut]:
    courses = db.scalars(
        select(Course)
        .join(SavedCourse, SavedCourse.course_id == Course.id)
        .where(SavedCourse.user_id == user.id)
        .order_by(SavedCourse.created_at.desc(), Course.id)
    )
    return [CourseOut.model_validate(course) for course in courses]


@router.put("/saved/{code}", status_code=status.HTTP_204_NO_CONTENT)
def save_course(course: Annotated[Course, Depends(find_course)], user: CurrentUser, db: Db) -> None:
    # Saving twice is fine, for example after a double tap.
    db.execute(
        insert(SavedCourse).values(user_id=user.id, course_id=course.id).on_conflict_do_nothing()
    )
    db.commit()


@router.delete("/saved/{code}", status_code=status.HTTP_204_NO_CONTENT)
def unsave_course(
    course: Annotated[Course, Depends(find_course)], user: CurrentUser, db: Db
) -> None:
    db.execute(
        delete(SavedCourse).where(
            SavedCourse.user_id == user.id, SavedCourse.course_id == course.id
        )
    )
    db.commit()
