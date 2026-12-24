from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import joinedload, selectinload

from app import facts, guides
from app.db import Db
from app.models import Category, Course
from app.schemas import CategoryOut, CourseDetailOut

router = APIRouter(tags=["catalog"])


@router.get("/categories")
def list_categories(db: Db) -> list[CategoryOut]:
    categories = db.scalars(
        select(Category).options(selectinload(Category.courses)).order_by(Category.position)
    )
    return [CategoryOut.model_validate(c) for c in categories]


@router.get("/courses/{code}")
def get_course(code: str, db: Db) -> CourseDetailOut:
    course = db.scalar(
        select(Course).options(joinedload(Course.category)).where(Course.code == code)
    )
    if not course:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "We couldn't find that course.")
    return CourseDetailOut(
        code=course.code,
        name=course.name,
        field=course.category.name,
        jobs=facts.jobs_for(code),
        pay=facts.pay_for(code),
        guide=guides.published(db, course),
        sources=list(facts.SOURCES.values()),
    )
