from datetime import date

from app import facts
from tests.conftest import STUDENT, bearer


def test_courses_name_their_board_exam_only_when_there_is_one(client):
    exam = client.get("/api/courses/BSN").json()["exam"]
    assert exam["name"] == "Nurses"
    assert client.get("/api/courses/BSIT").json()["exam"] is None


def test_every_board_exam_belongs_to_a_real_course(client):
    codes = {c["code"] for field in client.get("/api/categories").json() for c in field["courses"]}
    assert facts._exams["exams"].keys() <= codes


def test_aid_has_what_a_student_needs_to_apply(client):
    aid = client.get("/api/aid").json()
    assert date.fromisoformat(aid["checked"]) <= date.today()
    assert len(aid["programs"]) == 5
    for program in aid["programs"]:
        assert program["who"] and program["timing"]
        assert program["url"].startswith("https://")


def test_schools_can_be_narrowed_down(client):
    everything = client.get("/api/schools").json()
    assert everything["total"] > 1500
    assert len(everything["schools"]) == 30

    region = next(name for name in everything["regions"] if "Central Visayas" in name)
    query = {"region": region, "type": "state", "search": "cebu UNIVERSITY", "limit": 100}
    found = client.get("/api/schools", params=query).json()
    assert 0 < found["total"] < 100
    for school in found["schools"]:
        assert school["region"] == region
        assert school["free_tuition"]
        assert "cebu" in (school["name"] + school["address"]).lower()

    second = client.get("/api/schools", params={"offset": 30}).json()
    assert second["schools"][0] != everything["schools"][0]
    assert client.get("/api/schools", params={"type": "free"}).status_code == 422


def test_school_list_has_no_personal_contacts(client):
    school = client.get("/api/schools").json()["schools"][0]
    assert school.keys() == {"name", "type", "address", "region", "website", "free_tuition"}


def test_saved_courses_belong_to_one_student(client, student):
    me = bearer(student)
    for code in ("BSN", "BSIT", "BSN"):
        assert client.put(f"/api/me/saved/{code}", headers=me).status_code == 204
    saved = client.get("/api/me/saved", headers=me).json()
    assert [course["code"] for course in saved] == ["BSIT", "BSN"]

    other = {**STUDENT, "username": "ben", "email": "ben@example.com"}
    ben = bearer(client.post("/api/auth/signup", json=other).json())
    assert client.get("/api/me/saved", headers=ben).json() == []
    client.delete("/api/me/saved/BSN", headers=ben)
    assert len(client.get("/api/me/saved", headers=me).json()) == 2

    assert client.delete("/api/me/saved/BSIT", headers=me).status_code == 204
    assert [c["code"] for c in client.get("/api/me/saved", headers=me).json()] == ["BSN"]
    assert client.put("/api/me/saved/NOPE", headers=me).status_code == 404
    assert client.get("/api/me/saved").status_code == 401
