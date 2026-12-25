from datetime import timedelta

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select

from app import assessment, limits
from app.db import Db
from app.deps import CurrentUser
from app.models import Assessment, Course
from app.schemas import (
    AnswersIn,
    AssessmentOut,
    CourseMatchOut,
    FieldOut,
    FirstPartOut,
    QuestionOut,
    SecondPartOut,
    SkillOut,
)

router = APIRouter(prefix="/assessment", tags=["assessment"])


def check_answers(answers: dict[str, int], expected: list[assessment.Question]) -> None:
    if answers.keys() != {question.id for question in expected}:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST, "Some answers are missing. Please start again."
        )


def field_out(key: str) -> FieldOut:
    return FieldOut(key=key, name=assessment.FIELDS[key]["category"])


def result_out(result: Assessment) -> AssessmentOut:
    return AssessmentOut(
        id=result.id,
        created_at=result.created_at,
        fields=result.fields,
        close_call=result.close_call,
        matches=result.matches,
        skills=[SkillOut.model_validate(skill) for skill in assessment.skills(result.answers)],
    )


def first_part_only(answers: dict[str, int]) -> dict[str, int]:
    ids = {question.id for question in assessment.first_questions()}
    return {id: value for id, value in answers.items() if id in ids}


@router.get("/questions")
def get_first_part(user: CurrentUser) -> FirstPartOut:
    return FirstPartOut(
        version=assessment.VERSION,
        questions=[QuestionOut.model_validate(q) for q in assessment.first_questions()],
    )


@router.post("/questions")
def get_second_part(data: AnswersIn, user: CurrentUser) -> SecondPartOut:
    """Send the first part's answers to get the student's top fields and questions on them."""
    check_answers(data.answers, assessment.first_questions())
    sure, tied = assessment.leading_fields(data.answers)
    fields = assessment.chosen_fields(data.answers, data.picks)
    questions = assessment.skill_questions(fields) if fields else []
    return SecondPartOut(
        fields=[field_out(key) for key in fields or sure],
        choices=[field_out(key) for key in tied],
        pick=assessment.TOP_FIELDS - len(sure) if tied else 0,
        questions=[QuestionOut.model_validate(q) for q in questions],
    )


@router.post("", status_code=status.HTTP_201_CREATED)
def submit(data: AnswersIn, user: CurrentUser, db: Db) -> AssessmentOut:
    first = first_part_only(data.answers)
    check_answers(first, assessment.first_questions())
    fields = assessment.chosen_fields(first, data.picks)
    if not fields:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Choose your fields first.")
    check_answers(data.answers, assessment.first_questions() + assessment.skill_questions(fields))
    limits.hit(db, "assessment", str(user.id), limit=20, per=timedelta(hours=1))

    ranking = assessment.rank(data.answers, fields)
    codes = [match.course_code for match in ranking]
    courses = {c.code: c for c in db.scalars(select(Course).where(Course.code.in_(codes)))}
    matches = [
        CourseMatchOut(
            code=match.course_code,
            name=courses[match.course_code].name,
            field=match.field,
            score=match.score,
            level=match.level,
            reasons=[{"kind": r.kind, "text": r.text} for r in match.reasons],
        )
        for match in ranking
        if match.course_code in courses
    ]
    # The result is kept as shown, so it doesn't change when the questions do.
    saved = Assessment(
        user_id=user.id,
        version=assessment.VERSION,
        answers=data.answers,
        fields=[assessment.FIELDS[key]["category"] for key in fields],
        close_call=assessment.is_close_call(ranking),
        matches=[m.model_dump() for m in matches[: assessment.TOP_COURSES]],
    )
    db.add(saved)
    db.commit()
    db.refresh(saved)
    return result_out(saved)


@router.get("")
def get_results(user: CurrentUser, db: Db) -> list[AssessmentOut]:
    """The student's newest results, latest first."""
    results = db.scalars(
        select(Assessment)
        .where(Assessment.user_id == user.id)
        .order_by(Assessment.created_at.desc())
        .limit(20)
    )
    return [result_out(result) for result in results]
