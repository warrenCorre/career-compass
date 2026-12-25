import json
from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from itertools import pairwise

import pytest
from sqlalchemy import update

from app import assessment
from app.cli import COURSES_FILE
from app.models import Assessment, now
from tests.conftest import STUDENT, bearer

COURSES = [(key, code) for key, field in assessment.FIELDS.items() for code in field["courses"]]


def answer(fields, liked=(), default=3):
    """Answers from someone drawn to `fields`, who enjoys and is good at the `liked` skills."""
    answers = {q.id: 5 if q.id.split(".")[0] in fields else 1 for q in assessment.first_questions()}
    for question in assessment.skill_questions(fields):
        answers[question.id] = 5 if question.id.split(".")[1] in liked else default
    return answers


def first_part(answers):
    ids = {q.id for q in assessment.first_questions()}
    return {id: value for id, value in answers.items() if id in ids}


def test_every_seeded_course_is_in_the_assessment_under_its_own_field():
    seeded = {
        category["name"]: {course["code"] for course in category["courses"]}
        for category in json.loads(COURSES_FILE.read_text("utf-8"))
    }
    mapped = {field["category"]: set(field["courses"]) for field in assessment.FIELDS.values()}
    assert mapped == seeded


@pytest.mark.parametrize(("field", "code"), COURSES)
def test_every_course_can_come_first(field, code):
    main, second, third = assessment.FIELDS[field]["courses"][code]
    other = "tech" if field != "tech" else "arts"
    answers = answer([field, other], default=1)
    for skill, value in ((main, 5), (second, 4), (third, 3)):
        answers[f"{field}.{skill}.like"] = answers[f"{field}.{skill}.can"] = value
    first, runner_up, *_ = assessment.rank(answers, [field, other])
    assert first.course_code == code
    assert first.score > runner_up.score


def test_liking_a_course_skill_more_never_lowers_that_course():
    fields = ["health", "business"]
    for skill in assessment.FIELDS["health"]["courses"]["BSN"]:
        scores = []
        for value in range(1, 6):
            answers = answer(fields) | {f"health.{skill}.like": value}
            ranking = assessment.rank(answers, fields)
            scores.append(next(m.score for m in ranking if m.course_code == "BSN"))
        assert all(low < high for low, high in pairwise(scores))


def test_reasons_match_what_the_student_said():
    answers = answer(["tech", "arts"], default=3)
    answers |= {"tech.coding.like": 5, "tech.coding.can": 2}
    answers |= {"tech.logic.like": 2, "tech.logic.can": 5}
    answers |= {"tech.systems.like": 1, "tech.systems.can": 1}
    match = next(m for m in assessment.rank(answers, ["tech", "arts"]) if m.course_code == "BSCS")
    assert [r.kind for r in match.reasons] == ["enjoy", "able", "watch"]


def test_skills_are_the_ones_the_student_said_yes_to():
    answers = answer(["tech", "arts"], default=3)
    answers |= {"tech.support.like": 2, "tech.support.can": 4}
    answers |= {"tech.coding.like": 5, "tech.coding.can": 5}
    answers |= {"tech.data.like": 5, "tech.data.can": 2}
    answers |= {"tech.logic.like": 1, "tech.logic.can": 1}
    answers |= {"tech.removed.like": 5, "tech.removed.can": 5}  # from an older set of questions
    assert [(s.kind, s.label) for s in assessment.skills(answers)] == [
        ("strength", "writing code"),
        ("enjoy", "working with data"),
        ("able", "fixing computers and networks"),
    ]


def test_student_takes_the_assessment_and_sees_the_same_result_later(client, student, db):
    me = bearer(student)
    assert client.get("/api/assessment", headers=me).json() == []

    answers = answer(["engineering", "tech"], liked=["structures", "environment", "process"])
    questions = client.get("/api/assessment/questions", headers=me).json()["questions"]
    first = {q["id"]: answers[q["id"]] for q in questions}
    second = client.post("/api/assessment/questions", headers=me, json={"answers": first}).json()
    assert {f["name"] for f in second["fields"]} == {"Engineering", "Technology"}
    assert second["choices"] == []
    everything = first | {q["id"]: answers[q["id"]] for q in second["questions"]}

    result = client.post("/api/assessment", headers=me, json={"answers": everything})
    assert result.status_code == 201, result.text
    matches = result.json()["matches"]
    assert len(matches) == 5
    assert matches[0]["name"] == "Bachelor of Science in Civil Engineering"
    assert matches[0]["level"] == "strong"
    assert matches[0]["reasons"][0]["kind"] == "strength"
    assert result.json()["close_call"] is False
    assert {s["kind"] for s in result.json()["skills"]} == {"strength"}
    assert client.get("/api/assessment", headers=me).json() == [result.json()]

    # The same answers on another day, in another order, give the same matches.
    db.execute(update(Assessment).values(created_at=now() - timedelta(days=1)))
    db.commit()
    backwards = dict(reversed(everything.items()))
    again = client.post("/api/assessment", headers=me, json={"answers": backwards}).json()
    assert again["matches"] == matches
    # The first result is kept, under the new one.
    history = client.get("/api/assessment", headers=me).json()
    assert [r["id"] for r in history] == [again["id"], result.json()["id"]]


def test_sending_the_answers_again_after_a_lost_reply_saves_one_result(client, student):
    me = bearer(student)
    answers = answer(["tech", "health"], liked=["coding"])

    def submit(answers):
        return client.post("/api/assessment", headers=me, json={"answers": answers}).json()["id"]

    with ThreadPoolExecutor(4) as pool:
        assert len(set(pool.map(submit, [answers] * 4))) == 1
    # Changing one answer is a new result, and so is going back to the first answers.
    changed = submit(answers | {"tech.coding.like": 1})
    submit(answers)
    history = [result["id"] for result in client.get("/api/assessment", headers=me).json()]
    assert len(history) == 3
    assert history[1] == changed


def test_how_one_course_fits(client, student, monkeypatch):
    me = bearer(student)

    def fit(code):
        response = client.get(f"/api/assessment/fit/{code}", headers=me)
        assert response.status_code == 200, response.text
        return response.json()

    assert fit("BSCS") is None
    answers = answer(["tech", "health"], liked=["coding", "logic", "care"])
    result = client.post("/api/assessment", headers=me, json={"answers": answers}).json()
    assert [fit(match["code"]) for match in result["matches"]] == result["matches"]

    # A course below the top five is scored too.
    lower = assessment.rank(answers, ["tech", "health"])[-1]
    assert (fit(lower.course_code)["score"], fit(lower.course_code)["level"]) == (
        lower.score,
        lower.level,
    )
    assert fit("BSCE") is None  # engineering wasn't one of their fields

    # A newer result about other fields doesn't take this one away.
    answers = answer(["engineering", "arts"], liked=[])
    client.post("/api/assessment", headers=me, json={"answers": answers})
    assert fit("BSCE")
    assert fit(result["matches"][0]["code"]) == result["matches"][0]
    assert client.get("/api/assessment/fit/NOPE", headers=me).status_code == 404
    assert client.get("/api/assessment/fit/BSCS").status_code == 401

    monkeypatch.setattr(assessment, "VERSION", assessment.VERSION + 1)
    assert fit(result["matches"][0]["code"]) is None


def test_student_chooses_between_fields_that_tie(client, student):
    me = bearer(student)
    answers = answer(["health", "arts", "business"])
    first = first_part(answers)

    def second_part(picks):
        body = {"answers": first, "picks": picks}
        return client.post("/api/assessment/questions", headers=me, json=body).json()

    asked = second_part([])
    assert [f["key"] for f in asked["choices"]] == ["health", "arts", "business"]
    assert (asked["pick"], asked["fields"], asked["questions"]) == (2, [], [])
    # A field that didn't tie can't be picked.
    assert second_part(["arts", "tech"])["questions"] == []

    picks = ["arts", "business"]
    chosen = second_part(picks)
    assert [f["key"] for f in chosen["fields"]] == picks
    everything = first | {q["id"]: answers[q["id"]] for q in chosen["questions"]}

    unpicked = client.post("/api/assessment", headers=me, json={"answers": everything})
    assert unpicked.status_code == 400
    result = client.post(
        "/api/assessment", headers=me, json={"answers": everything, "picks": picks}
    )
    assert result.json()["fields"] == ["Arts, Media, & Communication", "Business & Management"]


def test_says_so_when_the_answers_are_all_alike(client, student):
    body = {"answers": answer(["tech", "health"], default=4)}
    result = client.post("/api/assessment", headers=bearer(student), json=body)
    assert result.json()["close_call"] is True


@pytest.mark.parametrize(
    ("change", "status"),
    [
        ({"tech.coding.like": None}, 400),
        ({"tech.1": None}, 400),
        ({"tech.hacking.like": 5}, 400),
        ({"tech.1": 6}, 422),
        ({"tech.1": 0}, 422),
        ({"tech.1": "5"}, 422),
    ],
)
def test_bad_answers_are_refused(client, student, change, status):
    answers = answer(["tech", "health"]) | change
    answers = {id: value for id, value in answers.items() if value is not None}
    me = bearer(student)
    response = client.post("/api/assessment", headers=me, json={"answers": answers})
    assert response.status_code == status
    assert client.get("/api/assessment", headers=me).json() == []


def test_results_are_private_and_go_away_with_the_account(client, student):
    assert client.get("/api/assessment").status_code == 401
    body = {"answers": answer(["tech", "health"])}
    assert client.post("/api/assessment", json=body).status_code == 401
    client.post("/api/assessment", headers=bearer(student), json=body)

    other = {**STUDENT, "username": "ben.reyes", "email": "ben@example.com"}
    ben = client.post("/api/auth/signup", json=other).json()
    assert client.get("/api/assessment", headers=bearer(ben)).json() == []

    gone = client.post(
        "/api/me/delete", headers=bearer(student), json={"password": STUDENT["password"]}
    )
    assert gone.status_code == 204
