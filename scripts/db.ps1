# Starts or stops this project's own Postgres on port 5433.
# Its files are in .local/postgres. Any Postgres already on this PC is left alone.
param([ValidateSet("start", "stop", "status")][string]$Action = "start")
$ErrorActionPreference = "Stop"

$root = Split-Path $PSScriptRoot
$data = Join-Path $root ".local\postgres"
$log = Join-Path $root ".local\postgres.log"

$bin = Get-ChildItem "$env:ProgramFiles\PostgreSQL\*\bin\initdb.exe" -ErrorAction SilentlyContinue |
    Sort-Object { [int]$_.Directory.Parent.Name } | Select-Object -Last 1 -ExpandProperty DirectoryName
if (-not $bin) { throw "PostgreSQL was not found. Install it from https://www.postgresql.org/download/windows/" }

function Invoke-Pg([string]$Tool, [string[]]$Arguments) {
    & "$bin\$Tool.exe" @Arguments
    if ($LASTEXITCODE -ne 0) { throw "$Tool failed." }
}

if ($Action -eq "status") { & "$bin\pg_ctl.exe" status -D $data; exit $LASTEXITCODE }
if ($Action -eq "stop") { Invoke-Pg pg_ctl @("stop", "-D", $data, "-m", "fast"); exit }

if (-not (Test-Path "$data\PG_VERSION")) {
    New-Item -ItemType Directory -Force $data | Out-Null
    # No password: it only listens on this PC and only holds test data.
    Invoke-Pg initdb @("-D", $data, "-U", "careercompass", "-A", "trust", "-E", "UTF8", "--locale=C")
    Add-Content "$data\postgresql.conf" "port = 5433`nlisten_addresses = '127.0.0.1'" -Encoding ascii
}

& "$bin\pg_ctl.exe" status -D $data | Out-Null
if ($LASTEXITCODE -ne 0) {
    # Start-Process, so this script doesn't wait on the server it starts.
    $start = Start-Process "$bin\pg_ctl.exe" -ArgumentList "start -w -D `"$data`" -l `"$log`"" -WindowStyle Hidden -PassThru
    $null = $start.Handle
    if (-not $start.WaitForExit(60000) -or $start.ExitCode -ne 0) { throw "Postgres did not start. See $log" }
}

$connection = @("-h", "127.0.0.1", "-p", "5433", "-U", "careercompass")
foreach ($name in "careercompass", "careercompass_test") {
    $exists = & "$bin\psql.exe" @connection -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname = '$name'"
    if ($exists -ne "1") { Invoke-Pg createdb ($connection + $name) }
}
Write-Host "Postgres is ready on 127.0.0.1:5433."
