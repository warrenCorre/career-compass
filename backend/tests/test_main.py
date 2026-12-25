import logging

import pytest
from fastapi.testclient import TestClient
from pydantic import SecretStr

from app.config import settings
from app.main import app
from app.routers import auth
from tests.conftest import STUDENT, bearer


def test_production_refuses_to_start_without_its_settings(monkeypatch):
    monkeypatch.setattr(settings, "brevo_api_key", SecretStr(""))
    monkeypatch.setattr(settings, "mail_from", "")
    with pytest.raises(RuntimeError, match="BREVO_API_KEY, MAIL_FROM$"), TestClient(app):
        pass
    monkeypatch.setattr(settings, "brevo_api_key", SecretStr("key"))
    monkeypatch.setattr(settings, "mail_from", "hello@example.com")
    with TestClient(app) as client:
        assert client.get("/health").status_code == 200


@pytest.mark.parametrize(
    ("path", "seconds"),
    [("categories", 3600), ("aid", 3600), ("schools?search=cebu", 3600), ("courses/BSN", 300)],
)
def test_public_pages_are_small_and_can_be_kept(client, path, seconds):
    response = client.get(f"/api/{path}")
    assert response.headers["cache-control"] == f"public, max-age={seconds}"
    assert response.headers["content-encoding"] == "gzip"


def test_nothing_personal_or_missing_is_kept(client, student):
    me = bearer(student)
    responses = [client.get(f"/api/{path}", headers=me) for path in ("me", "assessment")]
    responses += [client.get("/api/courses/NOPE"), client.get("/api/me")]
    assert {response.headers["cache-control"] for response in responses} == {"no-store"}


def test_request_log_says_who_and_what_but_nothing_they_typed(client, student, caplog):
    caplog.set_level(logging.INFO, "uvicorn.error")
    client.get("/api/schools", params={"search": "secret search"})
    response = client.get("/api/me", headers=bearer(student))
    search, me = caplog.messages
    assert "GET /api/schools 200" in search and "secret" not in search
    assert me.startswith(f"{response.headers['x-request-id']} GET /api/me 200 ")
    assert me.endswith(f"user={student['user']['id']}")


def test_errors_are_logged_without_student_data(client, caplog, monkeypatch):
    def broken(db, user):
        raise ValueError(f"Could not save {user.email}")

    monkeypatch.setattr(auth, "start_session", broken)
    response = client.post("/api/auth/signup", json=STUDENT)
    assert response.status_code == 500
    assert response.json() == {"detail": "Something went wrong. Try again."}
    assert f"{response.headers['x-request-id']} ValueError" in caplog.text
    assert "in broken" in caplog.text
    assert "ana" not in caplog.text.lower()
