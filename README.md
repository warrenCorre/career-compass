# CareerCompass

A mobile app that helps students in the Philippines find a college course that fits them.

Version 2 is being built on the `rebuild-v2` branch. See [the plan](docs/PLAN.md).

## Set up the backend (Windows)

You need [Python 3.14](https://www.python.org/downloads/) and [PostgreSQL](https://www.postgresql.org/download/windows/). Run these in PowerShell from the project folder:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\setup.ps1
```

```powershell
powershell -ExecutionPolicy Bypass -File scripts\dev.ps1
```

The API runs at http://localhost:8000 and its docs are at http://localhost:8000/docs.

Setup makes a separate Postgres in `.local/`, on port 5433, and private settings in `backend/.env.local`. Neither goes to GitHub. To stop the database, run `scripts\db.ps1 stop`.

Run the rest from `backend/`:

| Task | Command |
|---|---|
| Run the tests | `.venv\Scripts\python -m pytest -q` |
| Check the code style | `.venv\Scripts\python -m ruff check .` |
| Create an admin | `.venv\Scripts\python -m app.cli create-admin you@example.com` |
| Make a migration | `.venv\Scripts\python -m alembic revision --autogenerate -m "what changed"` |
