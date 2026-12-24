from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import joinedload, selectinload

from app import facts, guides, schools
from app.db import Db
from app.models import Category, Course
from app.schemas import AidOut, CategoryOut, CourseDetailOut, SchoolsOut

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
        exam=facts.exam_for(code),
        guide=guides.published(db, course),
        sources=list(facts.SOURCES.values()),
    )


@router.get("/aid")
def list_aid() -> AidOut:
    return AidOut.model_validate(facts.AID)


@router.get("/schools")
def list_schools(
    region: Annotated[str, Query(max_length=100)] = "",
    search: Annotated[str, Query(max_length=100)] = "",
    type: Literal["state", "local", "private"] | None = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 30,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> SchoolsOut:
    found = schools.find(region, search, type)
    return SchoolsOut(
        total=len(found),
        schools=found[offset : offset + limit],
        regions=schools.REGIONS,
        retrieved=schools.RETRIEVED,
        source=schools.SOURCE,
    )
