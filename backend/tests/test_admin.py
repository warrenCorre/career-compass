from datetime import timedelta

import pyotp
import pytest
from sqlalchemy import update

from app.cli import save_admin
from app.main import app
from app.models import AdminSession, Assessment, now
from tests.conftest import bearer

EMAIL, PASSWORD = "admin@example.com", "a-long-admin-password"
ORIGIN = {"Origin": "https://web.test"}


@pytest.fixture
def totp(db):
    return pyotp.TOTP(save_admin(db, EMAIL, PASSWORD))


def login(client, code, password=PASSWORD, email=EMAIL, headers=ORIGIN):
    data = {"email": email, "password": password, "code": code}
    return client.post("/api/admin/login", json=data, headers=headers)


def test_admin_login(client, totp, student):
    response = login(client, totp.now())
    assert response.status_code == 200
    cookie = response.headers["set-cookie"].lower()
    assert all(flag in cookie for flag in ("httponly", "secure", "samesite=strict"))

    users = client.get("/api/admin/users", params={"search": "ANA"}).json()
    assert users["total"] == 1
    assert "password_hash" not in users["users"][0]
    assert client.get("/api/admin/users", params={"search": "%"}).json()["total"] == 0


def test_every_failed_login_looks_the_same(client, totp):
    code = totp.now()
    wrong_code = f"{(int(code) + 1) % 1_000_000:06}"
    failures = [
        login(client, code, password="wrong"),
        login(client, wrong_code),
        login(client, code, email="nobody@example.com"),
    ]
    assert {f.status_code for f in failures} == {401}
    assert len({f.text for f in failures}) == 1


def test_code_works_only_once(client, totp):
    code = totp.now()
    assert login(client, code).status_code == 200
    assert login(client, code).status_code == 401


def test_admin_login_is_limited(client, totp):
    statuses = [login(client, "000000", password="wrong").status_code for _ in range(5)]
    assert statuses == [401] * 5
    assert login(client, totp.now()).status_code == 429


@pytest.mark.parametrize("headers", [{}, {"Origin": "https://evil.test"}])
def test_other_websites_are_blocked(client, totp, headers):
    assert login(client, totp.now(), headers=headers).status_code == 403


def test_logout_and_expiry(client, totp, db):
    login(client, totp.now())
    token = dict(client.cookies)
    client.post("/api/admin/logout", headers=ORIGIN)
    client.cookies.update(token)
    assert client.get("/api/admin/me").status_code == 401

    client.cookies.clear()
    login(client, totp.at(now() + timedelta(seconds=30)))
    assert client.get("/api/admin/me").status_code == 200
    db.execute(update(AdminSession).values(expires_at=now()))
    db.commit()
    assert client.get("/api/admin/me").status_code == 401


def test_every_admin_route_needs_an_admin(client, student):
    paths = app.openapi()["paths"]
    checked = 0
    for path, methods in paths.items():
        if not path.startswith("/api/admin/") or path.endswith(("/login", "/logout", "/invite")):
            continue
        for method in methods:
            headers = bearer(student) | ORIGIN
            assert client.request(method, path, headers=headers).status_code == 401, path
            checked += 1
    assert checked >= 2


def test_resetting_an_admin_ends_their_sessions(client, totp, db):
    login(client, totp.now())
    save_admin(db, EMAIL, "another-long-password", reset=True)
    assert client.get("/api/admin/me").status_code == 401


def test_admin_password_must_be_long(db):
    with pytest.raises(ValueError):
        save_admin(db, EMAIL, "short")


def test_locking_a_student_logs_them_out(client, totp, student):
    login(client, totp.now())
    url = f"/api/admin/users/{student['user']['id']}"
    assert client.patch(url, json={"is_active": False}, headers=ORIGIN).json()["is_active"] is False
    assert client.get("/api/me", headers=bearer(student)).status_code == 401

    client.patch(url, json={"is_active": True}, headers=ORIGIN)
    assert client.get("/api/me", headers=bearer(student)).status_code == 200
    # Only the lock can be changed here, never a student's details.
    client.patch(url, json={"is_active": True, "email": "x@example.com"}, headers=ORIGIN)
    assert client.get("/api/me", headers=bearer(student)).json()["email"] == "ana@example.com"


def test_overview_counts_each_student_once(client, totp, student, db):
    for code in ("BSIT", "BSN"):  # taken twice, so only the latest counts
        db.add(
            Assessment(
                user_id=student["user"]["id"],
                version=1,
                answers={},
                fields=[],
                close_call=False,
                matches=[{"code": code}],
            )
        )
        db.commit()
    login(client, totp.now())
    overview = client.get("/api/admin/overview").json()
    assert overview["students"] == overview["new_students"] == 1
    assert overview["students_with_results"] == 1
    assert [(c["code"], c["students"]) for c in overview["top_courses"]] == [("BSN", 1)]
    assert overview["courses"] == 73
