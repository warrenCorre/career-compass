import os

# Set before the app is imported. These win over .env.local, so tests never touch dev data.
os.environ["ENVIRONMENT"] = "production"
os.environ["DATABASE_URL"] = os.environ.get(
    "TEST_DATABASE_URL", "postgresql://careercompass@127.0.0.1:5433/careercompass_test"
)
os.environ["SECRET_KEY"] = "test-only-secret-key-that-is-long-enough"
os.environ["WEB_ORIGINS"] = "https://web.test"
os.environ["BREVO_API_KEY"] = ""
os.environ["GEMINI_API_KEY"] = "test-key"

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import text

from app.cli import seed
from app.config import BACKEND_DIR
from app.db import SessionLocal, engine
from app.main import app
from app.models import Base
from app.routers import auth


@pytest.fixture(scope="session", autouse=True)
def database():
    assert engine.url.database.endswith("_test"), "Tests wipe the database they run on."
    with engine.begin() as connection:
        connection.execute(text("DROP SCHEMA public CASCADE"))
        connection.execute(text("CREATE SCHEMA public"))
    command.upgrade(Config(BACKEND_DIR / "alembic.ini"), "head")
    with SessionLocal() as db:
        assert seed(db) == 73


@pytest.fixture(autouse=True)
def clean_accounts(database):
    yield
    keep = {"categories", "courses"}
    names = ", ".join(t for t in Base.metadata.tables if t not in keep)
    with engine.begin() as connection:
        connection.execute(text(f"TRUNCATE {names} CASCADE"))


@pytest.fixture
def db(database):
    with SessionLocal() as session:
        yield session


@pytest.fixture
def client():
    return TestClient(app, base_url="https://api.test")


@pytest.fixture
def codes(monkeypatch):
    """Reset codes that would have been emailed."""
    sent = []
    monkeypatch.setattr(auth, "send_reset_code", lambda email, name, code: sent.append(code))
    return sent


STUDENT = {
    "first_name": "Ana",
    "last_name": "Cruz",
    "age": 17,
    "username": "Ana.Cruz",
    "email": "Ana@Example.com",
    "password": "password1",
}


@pytest.fixture
def student(client):
    response = client.post("/api/auth/signup", json=STUDENT)
    assert response.status_code == 201, response.text
    return response.json()


def bearer(session):
    return {"Authorization": f"Bearer {session['access_token']}"}
