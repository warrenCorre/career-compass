from alembic.autogenerate import compare_metadata
from alembic.migration import MigrationContext
from sqlalchemy import delete, text

from app.cli import seed
from app.db import engine, get_db
from app.main import app
from app.models import Base, Course


def test_migrations_match_the_models():
    with engine.connect() as connection:
        assert compare_metadata(MigrationContext.configure(connection), Base.metadata) == []


def test_every_table_blocks_supabase_public_access():
    query = """
        SELECT relname FROM pg_class
        WHERE relnamespace = 'public'::regnamespace AND relkind = 'r' AND NOT relrowsecurity
    """
    with engine.connect() as connection:
        assert connection.scalars(text(query)).all() == []


def test_seeding_again_keeps_admin_edits(db):
    course = db.query(Course).filter_by(code="BSIT").one()
    original, course.name = course.name, "Edited by admin"
    db.commit()
    assert seed(db) == 0
    db.refresh(course)
    assert course.name == "Edited by admin"
    course.name = original
    db.commit()


def test_catalog_lists_every_course(client):
    categories = client.get("/api/categories").json()
    assert len(categories) == 8
    assert sum(len(c["courses"]) for c in categories) == 73


def test_health(client):
    assert client.get("/health").json() == {"status": "ok"}


def test_health_fails_without_courses(client, db):
    db.execute(delete(Course))
    app.dependency_overrides[get_db] = lambda: db
    try:
        assert client.get("/health").status_code == 503
    finally:
        app.dependency_overrides.clear()
        db.rollback()
