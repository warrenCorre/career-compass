from collections.abc import Callable
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import select
from sqlalchemy.orm import joinedload, selectinload

from app import facts, guides, schools
from app.db import Db
from app.models import Category, Course
from app.schemas import AidOut, CategoryOut, CourseDetailOut, SchoolsOut

router = APIRouter(tags=["catalog"])


def cache_for(seconds: int) -> Callable[[Response], None]:
    """These pages are the same for everyone, so phones and servers in between may keep them."""

    def set_header(response: Response) -> None:
        response.headers["Cache-Control"] = f"public, max-age={seconds}"

    return set_header


@router.get("/categories", dependencies=[Depends(cache_for(3600))])
def list_categories(db: Db) -> list[CategoryOut]:
    categories = db.scalars(
        select(Category).options(selectinload(Category.courses)).order_by(Category.position)
    )
    return [CategoryOut.model_validate(c) for c in categories]


@router.get("/courses/{code}", dependencies=[Depends(cache_for(300))])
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


@router.get("/aid", dependencies=[Depends(cache_for(3600))])
def list_aid() -> AidOut:
    return AidOut.model_validate(facts.AID)


@router.get("/schools", dependencies=[Depends(cache_for(3600))])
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
