# Runs the API at http://localhost:8000, with docs at /docs.
# It also listens on this PC's Wi-Fi address, so a phone can reach it. The database does not.
$ErrorActionPreference = "Stop"
& "$PSScriptRoot\db.ps1" start
Push-Location (Join-Path (Split-Path $PSScriptRoot) "backend")
try { & ".venv\Scripts\python.exe" -m uvicorn app.main:app --host 0.0.0.0 --reload --reload-dir app } finally { Pop-Location }
