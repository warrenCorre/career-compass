"""Course guides: Gemini writes a draft from real data, and a person approves it.

Gemini is only used here, from the command line. The app never sends it anything a student
typed, and students only see guides that were approved. Google's terms don't allow it in apps
that people under 18 are likely to use, so keep it that way.
"""

import json
import re
import time

import httpx
from pydantic import ValidationError
from sqlalchemy import select
from sqlalchemy.orm import Session

from app import facts
from app.config import settings
from app.models import Admin, Course, CourseGuide, now
from app.schemas import GuideContent

GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/interactions"
RETRY_AFTER = (10, 30)  # Seconds. Free requests are often turned away for a moment.

# IPv4 only: where IPv6 is broken, each of Google's IPv6 addresses is waited on in turn.
_gemini = httpx.Client(transport=httpx.HTTPTransport(local_address="0.0.0.0"))

INSTRUCTIONS = """\
You write short course guides for senior high school students in the Philippines who are \
choosing a college course. Use simple, friendly English that a 16-year-old reads easily. \
Use short sentences and speak to the student as "you".

Use only the job data you are given. It describes jobs in general and comes from the United \
States, so leave out anything that is only true there. Never add facts of your own.

Do not write any numbers, not even as words. Do not mention how much people earn, licenses, exams, \
schools, subjects, how long the course takes, or how easy it is to get hired. The app shows \
those separately, from official sources.

- summary: two or three sentences on the kind of work this course leads to.
- jobs: one entry for every job given, with the same code, saying in one or two sentences \
what a person in that job does on a normal day.
- good_fit: three or four short sentences, each starting with "You", on who would enjoy it.
- think_about: two or three short, honest sentences on what is hard about this work."""

# What only official sources may say, and what is only true in the United States.
_NOT_ALLOWED = {
    "a number": r"\d|%|\b(percent|hundreds?|thousands?|millions?)\b",
    # Accounting and HR guides may talk about income tax or salaries, just not the student's own.
    "how much you'd earn": (
        r"[₱$]|\b(pesos?|(well|highly|high)[- ]pa(id|ying)|earn(s|ing)?\b(?! (trust|respect))|"
        r"(your|high|higher|good|great|big|steady|stable|average|starting|competitive)[- ]"
        r"(pay|salary|salaries|wages?|income))\b"
    ),
    "a license or exam": r"\b(licen[sc]\w*|board exams?|certifi\w+)\b",
    "a promise": r"\b(guarantee\w*|always hired|easy to get hired|in demand|in-demand)\b",
    "the United States": r"\b(U\.S\.|USA|United States|Americans?|federal)\b",
}


class GuideError(Exception):
    pass


class RefusedDraft(GuideError):
    """Gemini works, but what it wrote for this course can't be used."""


def problems(course_code: str, content: GuideContent) -> list[str]:
    """What stops this guide from being shown. An empty list doesn't mean it is true."""
    found = []
    expected = [job["code"] for job in facts.jobs_for(course_code)]
    if sorted(job.code for job in content.jobs) != sorted(expected):
        found.append("It must describe each of the course's jobs once, and no others.")
    text = "\n".join(
        [
            content.summary,
            *(job.text for job in content.jobs),
            *content.good_fit,
            *content.think_about,
        ]
    )
    for what, pattern in _NOT_ALLOWED.items():
        if match := re.search(pattern, text, re.IGNORECASE):
            found.append(f'It mentions {what}: "{match.group()}".')
    return found


def _post(prompt: str, model: str) -> httpx.Response:
    try:
        return _gemini.post(
            GEMINI_URL,
            headers={"x-goog-api-key": settings.gemini_api_key.get_secret_value()},
            json={
                "model": model,
                "system_instruction": INSTRUCTIONS,
                "input": prompt,
                "response_format": {
                    "type": "text",
                    "mime_type": "application/json",
                    "schema": GuideContent.model_json_schema(),
                },
                "store": False,
            },
            timeout=60,
        )
    except httpx.HTTPError:
        return httpx.Response(504)  # Treated as busy, like its own 503.


def _ask_gemini(prompt: str) -> tuple[str, str]:
    """Gemini's answer and the model that wrote it. A busy model is skipped for the next one."""
    for wait in (0, *RETRY_AFTER):
        time.sleep(wait)
        for model in settings.gemini_models:
            response = _post(prompt, model)
            if response.status_code < 500 and response.status_code != 429:
                return _read(response), model
    if response.status_code == 429:
        raise GuideError("Gemini's free limit is used up for now. Run this again later.")
    raise GuideError("Gemini is too busy or can't be reached. Run this again later.")


def _read(response: httpx.Response) -> str:
    if response.status_code in (401, 403):
        raise GuideError("Gemini refused the key. Check GEMINI_API_KEY in .env.")
    if not response.is_success:
        raise GuideError(f"Gemini answered with an error ({response.status_code}).")
    data = response.json()
    if data.get("status") != "completed":
        raise GuideError(f"Gemini didn't finish ({data.get('status')}).")
    return "".join(
        part.get("text", "")
        for step in data["steps"]
        if step["type"] == "model_output"
        for part in step["content"]
    )


def write_draft(db: Session, course: Course) -> CourseGuide:
    """Have Gemini write a guide, and keep it as a draft if it follows the rules."""
    jobs = facts.jobs_for(course.code)
    if not jobs:
        raise GuideError(f"{course.code} has no job data.")
    prompt = json.dumps({"course": course.name, "jobs": jobs}, ensure_ascii=False)

    found: list[str] = []
    for _ in range(2):
        fix = "\n\nYour last answer was refused. " + " ".join(found) if found else ""
        try:
            answer, model = _ask_gemini(prompt + fix)
            content = GuideContent.model_validate_json(answer)
        except ValidationError:
            found = ["It didn't have the right parts, or a part was too long or too short."]
            continue
        found = problems(course.code, content)
        if not found:
            draft = CourseGuide(
                course_id=course.id,
                status="draft",
                content=content.model_dump(),
                model=model,
                created_at=now(),
            )
            draft = db.merge(draft)
            db.commit()
            return draft
    raise RefusedDraft(f"Refused twice, so nothing was saved. {' '.join(found)}")


def publish(db: Session, course: Course, content: GuideContent, admin: Admin | None) -> None:
    """Show this guide to students. Takes the text itself, so it is always what was reviewed."""
    if found := problems(course.code, content):
        raise GuideError(" ".join(found))
    draft = db.get(CourseGuide, (course.id, "draft"))
    current = db.get(CourseGuide, (course.id, "published"))
    source = draft or current
    guide = CourseGuide(
        course_id=course.id,
        status="published",
        content=content.model_dump(),
        model=source.model if source else "",
        created_at=source.created_at if source else now(),
        reviewed_at=now(),
        reviewed_by=admin.id if admin else None,
    )
    db.merge(guide)
    if draft:
        db.delete(draft)
    db.commit()


def published(db: Session, course: Course) -> GuideContent | None:
    guide = db.scalar(
        select(CourseGuide).where(
            CourseGuide.course_id == course.id, CourseGuide.status == "published"
        )
    )
    return GuideContent.model_validate(guide.content) if guide else None
