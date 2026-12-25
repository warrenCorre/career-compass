import json

import httpx
import pytest
from sqlalchemy import select

from app import facts, guides
from app.models import Course
from app.schemas import GuideContent
from tests.test_admin import ORIGIN, login, totp  # noqa: F401

CODES = [job["code"] for job in facts.jobs_for("BSN")]


def guide(**changes):
    return {
        "summary": "Nursing leads to work where you look after people who are sick or hurt.",
        "jobs": [{"code": code, "text": "You check on patients and help them."} for code in CODES],
        "good_fit": ["You stay calm when others worry.", "You like helping people."],
        "think_about": ["The work can be tiring.", "You will see people in pain."],
        **changes,
    }


@pytest.fixture
def nursing(db):
    return db.scalar(select(Course).where(Course.code == "BSN"))


@pytest.fixture
def gemini(monkeypatch):
    """Answers Gemini would give, in order. Holds what was sent to it."""

    class Gemini:
        answers: list = []
        sent: list = []

    fake = Gemini()
    fake.answers, fake.sent = [], []

    def post(url, **request):
        fake.sent.append(request["json"])
        answer = fake.answers.pop(0)
        if isinstance(answer, int):
            return httpx.Response(answer)
        content = [{"type": "text", "text": json.dumps(answer)}]
        steps = [{"type": "thought"}, {"type": "model_output", "content": content}]
        return httpx.Response(200, json={"status": "completed", "steps": steps})

    monkeypatch.setattr(guides._gemini, "post", post)
    return fake


def nursing_guide(client):
    return next(g for g in client.get("/api/admin/guides").json() if g["code"] == "BSN")


def test_every_course_has_real_jobs_and_pay(client):
    for category in client.get("/api/categories").json():
        for course in category["courses"]:
            detail = client.get(f"/api/courses/{course['code']}").json()
            assert len(detail["jobs"]) >= 3, course["code"]
            assert all(job["tasks"] for job in detail["jobs"])
            assert 10_000 < detail["pay"]["monthly"] < 100_000
    assert client.get("/api/courses/NOPE").status_code == 404


def test_students_see_a_guide_only_after_an_admin_publishes_it(
    client,
    db,
    nursing,
    gemini,
    totp,  # noqa: F811
):
    gemini.answers = [guide()]
    guides.write_draft(db, nursing)
    assert client.get("/api/courses/BSN").json()["guide"] is None

    login(client, totp.now())
    opened = nursing_guide(client)
    assert opened["draft"] == guide()

    edited = guide(good_fit=["You like working in a team.", "You like helping people."])
    path = "/api/admin/guides/BSN/published"
    body = {"content": edited, "version": opened["version"]}
    assert client.put(path, json=body, headers=ORIGIN).status_code == 200
    assert client.get("/api/courses/BSN").json()["guide"] == edited

    # A newer draft doesn't replace what students see.
    gemini.answers = [guide()]
    guides.write_draft(db, nursing)
    assert client.get("/api/courses/BSN").json()["guide"] == edited

    version = nursing_guide(client)["version"]
    assert client.delete(f"{path}?version={version}", headers=ORIGIN).status_code == 204
    assert client.get("/api/courses/BSN").json()["guide"] is None


def test_only_admins_can_see_drafts_or_publish(client):
    assert client.get("/api/admin/guides").status_code == 401
    path = "/api/admin/guides/BSN/published"
    body = {"content": guide(), "version": ""}
    assert client.put(path, json=body, headers=ORIGIN).status_code == 401
    assert client.delete(f"{path}?version=", headers=ORIGIN).status_code == 401


def test_a_second_reviewer_cannot_overwrite_the_first(client, db, nursing, gemini, totp):  # noqa: F811
    gemini.answers = [guide()]
    guides.write_draft(db, nursing)
    login(client, totp.now())
    path = "/api/admin/guides/BSN/published"

    def publish(first_strength, version):
        text = guide(good_fit=[first_strength, "You like helping people."])
        body = {"content": text, "version": version}
        return client.put(path, json=body, headers=ORIGIN)

    both_opened = nursing_guide(client)["version"]
    saved = publish("You like working in a team.", both_opened)
    assert saved.status_code == 200
    refused = publish("You like the night shift.", both_opened)
    assert refused.status_code == 409
    assert "Someone changed this guide" in refused.json()["detail"]
    shown = client.get("/api/courses/BSN").json()["guide"]
    assert shown["good_fit"][0] == "You like working in a team."

    # The answer to a save is enough to save again. Sending it twice does no harm.
    newest = publish("You stay calm.", saved.json()["version"])
    assert newest.status_code == 200
    assert publish("You stay calm.", saved.json()["version"]).json() == newest.json()

    # An old page can't take away what someone published after it.
    assert client.delete(f"{path}?version={both_opened}", headers=ORIGIN).status_code == 409
    assert client.get("/api/courses/BSN").json()["guide"]["good_fit"][0] == "You stay calm."


@pytest.mark.parametrize(
    "change",
    [
        {"summary": "Nurses can earn a high salary in many hospitals around the country."},
        {"good_fit": ["You want a steady income.", "You like helping people."]},
        {"summary": "Nursing takes 4 years, and then you can work in any hospital."},
        {"summary": "You are guaranteed a job in a hospital after finishing this course."},
        {"think_about": ["You need to pass a board exam.", "The work can be tiring."]},
        {"jobs": [{"code": "29-1215.00", "text": "You treat patients as a family doctor."}]},
    ],
)
def test_a_draft_with_claims_of_its_own_is_refused(db, nursing, gemini, change):
    gemini.answers = [guide(**change), guide(**change)]
    with pytest.raises(guides.GuideError, match="Refused twice"):
        guides.write_draft(db, nursing)
    with pytest.raises(guides.GuideError):
        guides.publish(db, nursing, GuideContent(**guide(**change)), None)


def test_a_guide_can_talk_about_money_as_part_of_the_work():
    text = "You check income tax records and the salaries a company pays its workers."
    jobs = [{"code": job["code"], "text": text} for job in facts.jobs_for("BSA")]
    assert guides.problems("BSA", GuideContent(**guide(jobs=jobs))) == []


def test_gemini_gets_one_chance_to_fix_a_refused_draft(db, nursing, gemini):
    gemini.answers = [
        guide(summary="Nurses work 12 hours at a time to look after people."),
        guide(),
    ]
    assert guides.write_draft(db, nursing).content == guide()
    assert '"12"' not in gemini.sent[0]["input"]
    assert "a number" in gemini.sent[1]["input"]


def test_gemini_only_gets_course_and_job_data(db, nursing, gemini, student):
    gemini.answers = [guide()]
    guides.write_draft(db, nursing)
    sent = json.loads(gemini.sent[0]["input"])
    assert sent == {"course": nursing.name, "jobs": facts.jobs_for("BSN")}
    assert gemini.sent[0]["store"] is False


def test_uses_another_model_when_one_is_busy(db, nursing, gemini, monkeypatch):
    waited = []
    monkeypatch.setattr(guides.time, "sleep", waited.append)
    models = guides.settings.gemini_models
    gemini.answers = [503, 429, guide()]
    assert guides.write_draft(db, nursing).model == models[2]
    assert [sent["model"] for sent in gemini.sent] == models
    assert waited == [0]

    gemini.answers = [503] * len(models) + [guide()]
    assert guides.write_draft(db, nursing).model == models[0]
    assert waited[-1] > 0

    gemini.answers = [429] * 20
    with pytest.raises(guides.GuideError, match="free limit"):
        guides.write_draft(db, nursing)
