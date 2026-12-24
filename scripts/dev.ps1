# Runs the API at http://localhost:8000, with docs at /docs.
$ErrorActionPreference = "Stop"
& "$PSScriptRoot\db.ps1" start
Push-Location (Join-Path (Split-Path $PSScriptRoot) "backend")
try { & ".venv\Scripts\python.exe" -m uvicorn app.main:app --reload --reload-dir app } finally { Pop-Location }
