"""Real job and pay data for each course. tools/build_facts.py makes facts.json."""

import json
from pathlib import Path

_DATA = Path(__file__).parent / "data"
_facts = json.loads((_DATA / "facts.json").read_text("utf-8"))
_courses = json.loads((_DATA / "course_jobs.json").read_text("utf-8"))

_exams = json.loads((_DATA / "board_exams.json").read_text("utf-8"))

SOURCES: dict[str, dict] = _facts["sources"]
AID: dict = json.loads((_DATA / "aid.json").read_text("utf-8"))


def exam_for(course_code: str) -> dict | None:
    """The PRC board exam a course leads to, by the name PRC gives it."""
    if course_code not in _exams["exams"]:
        return None
    return {"name": _exams["exams"][course_code], "url": _exams["schedule_url"]}


def jobs_for(course_code: str) -> list[dict]:
    """The jobs a course can lead to, each with its code, title, description, tasks and skills."""
    course = _courses.get(course_code, {"jobs": []})
    return [{"code": job["code"], **_facts["jobs"][job["code"]]} for job in course["jobs"]]


def pay_for(course_code: str) -> dict | None:
    """Average pay in the course's main industry, or in all of them when it has no single one."""
    if course_code not in _courses:
        return None
    pay = _facts["pay"]
    industry = _courses[course_code]["industry"]
    return {
        "year": pay["year"],
        "industry": industry or None,
        "monthly": pay["industries"][industry] if industry else pay["all"],
        "monthly_all": pay["all"],
    }
