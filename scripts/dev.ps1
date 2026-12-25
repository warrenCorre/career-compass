# Runs the API at http://localhost:8000, with docs at /docs.
# The app writes its own request log, because uvicorn's has what students search for in it.
# It also listens on this PC's Wi-Fi address, so a phone can reach it. The database does not.
$ErrorActionPreference = "Stop"
& "$PSScriptRoot\db.ps1" start
Push-Location (Join-Path (Split-Path $PSScriptRoot) "backend")
try { & ".venv\Scripts\python.exe" -m uvicorn app.main:app --host 0.0.0.0 --no-access-log --reload --reload-dir app } finally { Pop-Location }
