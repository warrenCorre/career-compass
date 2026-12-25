from datetime import timedelta

import pyotp
import pytest
from sqlalchemy import update

from app.main import app
from app.models import Admin, now
from tests.test_admin import EMAIL, ORIGIN, PASSWORD, login, totp  # noqa: F401

STAFF, STAFF_PASSWORD = "staff@example.com", "a-long-staff-password"


@pytest.fixture
def admin(client, totp):  # noqa: F811
    assert login(client, totp.now()).status_code == 200


def add(client, email=STAFF):
    return client.post("/api/admin/staff", json={"email": email}, headers=ORIGIN)


def accept(client, token, password=STAFF_PASSWORD, code=None):
    """Set up a login from an invite link. Returns the response and the 2FA key."""
    details = client.post("/api/admin/invite", json={"token": token}, headers=ORIGIN).json()
    key = pyotp.TOTP(details["totp_key"])
    body = {"token": token, "password": password, "code": code or key.now()}
    return client.put("/api/admin/invite", json=body, headers=ORIGIN), key


def log_in_staff(client, key):
    # The code used to accept the invite can't be used again.
    code = key.at(now() + timedelta(seconds=30))
    return login(client, code, password=STAFF_PASSWORD, email=STAFF)


def test_staff_can_work_on_guides_and_nothing_else(client, admin, student):
    accepted, key = accept(client, add(client).json()["token"])
    assert accepted.status_code == 204
    client.cookies.clear()
    assert log_in_staff(client, key).json()["role"] == "staff"

    assert client.get("/api/admin/guides").status_code == 200
    assert client.get("/api/admin/overview").status_code == 200
    refused = 0
    for path, methods in app.openapi()["paths"].items():
        if path.startswith(("/api/admin/users", "/api/admin/staff")):
            for method in methods:
                assert client.request(method, path, headers=ORIGIN).status_code == 403, path
                refused += 1
    assert refused == 6


def test_invite_link_works_once(client, admin):
    token = add(client).json()["token"]
    assert accept(client, token, password="short")[0].status_code == 422
    assert accept(client, token, code="000000")[0].status_code == 400
    assert accept(client, token)[0].status_code == 204
    again = client.post("/api/admin/invite", json={"token": token}, headers=ORIGIN)
    assert again.status_code == 400


def test_invite_link_expires(client, admin, db):
    token = add(client).json()["token"]
    db.execute(update(Admin).where(Admin.email == STAFF).values(invite_expires_at=now()))
    db.commit()
    response = client.post("/api/admin/invite", json={"token": token}, headers=ORIGIN)
    assert response.status_code == 400


def test_new_link_or_removal_ends_the_old_login(client, admin):
    _, key = accept(client, add(client).json()["token"])
    [staff] = client.get("/api/admin/staff").json()
    assert staff["ready"] is True
    admin_cookie = dict(client.cookies)

    client.cookies.clear()
    log_in_staff(client, key)
    staff_cookie = dict(client.cookies)

    def as_(cookie):
        client.cookies.clear()
        client.cookies.update(cookie)

    as_(admin_cookie)
    url = f"/api/admin/staff/{staff['id']}"
    token = client.post(f"{url}/invite", headers=ORIGIN).json()["token"]
    as_(staff_cookie)
    assert client.get("/api/admin/me").status_code == 401

    as_(admin_cookie)
    assert client.get("/api/admin/staff").json()[0]["ready"] is False
    assert client.delete(url, headers=ORIGIN).status_code == 204
    gone = client.post("/api/admin/invite", json={"token": token}, headers=ORIGIN)
    assert gone.status_code == 400


def test_admins_cannot_be_changed_from_the_web(client, admin):
    assert add(client, EMAIL).status_code == 409
    me = client.get("/api/admin/me").json()["id"]
    assert client.get("/api/admin/staff").json() == []
    assert client.delete(f"/api/admin/staff/{me}", headers=ORIGIN).status_code == 404
    assert client.post(f"/api/admin/staff/{me}/invite", headers=ORIGIN).status_code == 404
