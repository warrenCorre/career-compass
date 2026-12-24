# Updates the API types of the mobile app and the web admin after the API changes.
$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot
$schema = "$root\.local\openapi.json"

Push-Location "$root\backend"
try {
    & ".venv\Scripts\python.exe" -c "import json, sys; from app.main import app; json.dump(app.openapi(), open(sys.argv[1], 'w'))" $schema
    if ($LASTEXITCODE -ne 0) { throw "Could not read the API." }
} finally { Pop-Location }

# Run on its own, because it needs TypeScript 5 and the app uses 6.
foreach ($file in "mobile\src\lib\api-types.ts", "web\src\api-types.ts") {
    npx.cmd --yes -p openapi-typescript@7.13.0 -p typescript@5 openapi-typescript $schema -o "$root\$file"
    if ($LASTEXITCODE -ne 0) { throw "Could not write $file." }
}
