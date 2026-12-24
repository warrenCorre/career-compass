# Sets up the backend on a new PC. Safe to run again.
$ErrorActionPreference = "Stop"
$backend = Join-Path (Split-Path $PSScriptRoot) "backend"
$python = "$backend\.venv\Scripts\python.exe"

function Invoke-Python {
    & $python @args
    if ($LASTEXITCODE -ne 0) { throw "Failed: python $args" }
}

if (-not (Test-Path $python)) {
    python -m venv "$backend\.venv"
    if ($LASTEXITCODE -ne 0) { throw "Python 3.14 is needed: https://www.python.org/downloads/" }
}
Invoke-Python -m pip install --quiet --disable-pip-version-check -r "$backend\requirements-dev.txt"

if (-not (Test-Path "$backend\.env.local")) {
    $secret = & $python -c "import secrets; print(secrets.token_urlsafe(48))"
    $lines = (Get-Content "$backend\.env.example") -replace "^SECRET_KEY=$", "SECRET_KEY=$secret"
    [IO.File]::WriteAllLines("$backend\.env.local", $lines)
}

& "$PSScriptRoot\db.ps1" start
Push-Location $backend
try {
    Invoke-Python -m alembic upgrade head
    Invoke-Python -m app.cli seed
} finally { Pop-Location }
Write-Host "Setup is done. Start the API with scripts\dev.ps1."
