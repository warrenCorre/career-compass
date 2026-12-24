# Opens the app for Expo Go. The API runs in its own window; close both windows when done.
# The phone and this PC need to be on the same Wi-Fi.
$ErrorActionPreference = "Stop"
$mobile = Join-Path (Split-Path $PSScriptRoot) "mobile"

if (-not (Get-NetTCPConnection -State Listen -LocalPort 8000 -ErrorAction SilentlyContinue)) {
    Start-Process powershell -ArgumentList "-NoExit -ExecutionPolicy Bypass -File `"$PSScriptRoot\dev.ps1`""
}
Push-Location $mobile
try {
    if (-not (Test-Path node_modules)) { npm.cmd ci }
    npx.cmd expo start --go
} finally { Pop-Location }
