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

## Try the app on your phone

You need [Node.js 24](https://nodejs.org/) or newer, and Expo Go from [expo.dev/go](https://expo.dev/go), because the Play Store version can be older. Set up the backend first, then put the phone and the PC on the same Wi-Fi and run:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\mobile.ps1
```

Scan the QR code with Expo Go. The app reloads when you save a file.

## Everyday commands

From the project folder, `scripts\types.ps1` updates the app's API types after the API changes.

Course guides, from `backend/` with the Python in `.venv`, after adding `GEMINI_API_KEY` to `.env.local`:

- `python -m app.cli draft-guides BSN BSIT` has Gemini write drafts.
- `python -m app.cli publish-guide BSN` shows a draft and asks before students can see it.
- `python tools/build_facts.py` updates the job and pay data.

From `mobile/`: `npm test`, `npm run lint` and `npm run typecheck`.

From `backend/`:

| Task | Command |
|---|---|
| Run the tests | `.venv\Scripts\python -m pytest -q` |
| Check the code style | `.venv\Scripts\python -m ruff check .` |
| Create an admin | `.venv\Scripts\python -m app.cli create-admin you@example.com` |
| Make a migration | `.venv\Scripts\python -m alembic revision --autogenerate -m "what changed"` |
