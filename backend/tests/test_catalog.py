from datetime import date

import pytest

from app import facts, schools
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
    assert date.fromisoformat(aid["checked"])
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


@pytest.mark.parametrize(
    ("search", "first"),
    [
        ("UP Diliman", "University of the Philippines, Diliman"),
        ("uplb", "University of the Philippines-Los Baños"),
        ("up los banos", "University of the Philippines-Los Baños"),
        ("PUP", "Polytechnic University of the Philippines"),
        ("PUP Taguig", "Polytechnic University of the Philippines, Taguig"),
        ("DLSU", "De La Salle University"),
        ("ADMU", "Ateneo de Manila University, Quezon City"),
        ("MSU-IIT", "Mindanao State University - Iligan Institute of Technology"),
        ("TIP", "Technological Institute of the Philippines"),
        ("BulSU", "Bulacan State University-Main"),
        ("far eastern univ", "Far Eastern University"),
    ],
)
def test_schools_are_found_by_the_names_students_use(client, search, first):
    found = client.get("/api/schools", params={"search": search}).json()["schools"]
    assert found[0]["name"] == first


def test_short_names_come_after_names_and_before_places():
    # Some schools write UST and FEU in their own name.
    for short, full in (
        ("UST", "University of Santo Tomas"),
        ("FEU", "Far Eastern University"),
    ):
        names = [school["name"] for school in schools.find("", short, None)]
        assert full in names
        assert all(short in name.split() for name in names[: names.index(full)])
    # "UP" is never the University of Perpetual Help, and Upi comes later.
    up = [school["name"].casefold() for school in schools.find("", "UP", None)]
    assert all(name.startswith("university of the philippines") for name in up[:10])
    assert not any("perpetual" in name for name in up)
    # PUP Access Road is an address.
    pup = schools.find("", "PUP", None)
    assert all("Polytechnic University" in school["name"] for school in pup)


def test_a_region_starts_with_its_state_schools(client):
    query = {"region": "Region VI (Western Visayas)", "limit": 100}
    first = client.get("/api/schools", params=query).json()
    rest = client.get("/api/schools", params={**query, "offset": 100}).json()
    types = [school["type"] for school in first["schools"] + rest["schools"]]
    assert len(types) == first["total"]
    assert types == sorted(types, key=["state", "local", "private", None].index)


def test_rows_that_are_no_school_are_left_out(client):
    for search in ("HEI name", "Colegio de Iligan"):
        found = client.get("/api/schools", params={"search": search}).json()["schools"]
        names = [school["name"].lower() for school in found]
        assert not any(name.startswith("hei name") or "defunct" in name for name in names)


def test_every_school_alias_leads_to_a_real_school():
    for alias, name in schools.ALIASES.items():
        found = schools.find("", alias, None)
        assert any(school["name"].casefold().startswith(name) for school in found), alias


def test_regions_are_in_their_usual_order(client):
    regions = client.get("/api/schools").json()["regions"]
    assert len(regions) == len(schools.REGION_ORDER)
    for region, start in zip(regions, schools.REGION_ORDER, strict=True):
        assert region.startswith(start)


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
