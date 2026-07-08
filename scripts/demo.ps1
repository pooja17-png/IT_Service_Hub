# =============================================================================
# IT Service Hub - one-command demo bring-up (Windows / PowerShell)
#
#   ./scripts/demo.ps1              Provision (if needed) and start both servers.
#   ./scripts/demo.ps1 -Fresh       Rebuild the demo database from scratch first.
#   ./scripts/demo.ps1 -SeedOnly     Provision + seed, then exit (don't start).
#
# Runs the whole stack against a self-contained SQLite database (no Postgres
# needed) with the AI engine in fully-offline mode - ideal for a laptop demo.
#
#   Backend :  http://localhost:8000        (Swagger at /api/v1/docs)
#   Frontend:  http://localhost:5173
#
# Demo logins:
#   Admin     admin@itservicehub.dev        / Admin!2345Demo
#   Employee  priya.sharma@itservicehub.dev / User!2345Demo
# =============================================================================

param(
    [switch]$Fresh,
    [switch]$SeedOnly
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$backend = Join-Path $root "backend"
$frontend = Join-Path $root "frontend"
$py = Join-Path $backend ".venv\Scripts\python.exe"
$dbFile = Join-Path $backend "var\demo.db"

# Self-contained demo configuration: SQLite DB + offline AI + seeded admin creds.
$env:DATABASE__URL = "sqlite+aiosqlite:///./var/demo.db"
$env:SEED_ADMIN_EMAIL = "admin@itservicehub.dev"
$env:SEED_ADMIN_PASSWORD = "Admin!2345Demo"

function Write-Step($msg) { Write-Host "`n==> $msg" -ForegroundColor Cyan }

if (-not (Test-Path $py)) {
    Write-Host "Backend virtualenv not found at $py" -ForegroundColor Red
    Write-Host "Create it first:  cd backend; python -m venv .venv; .venv\Scripts\pip install -r requirements.txt" -ForegroundColor Yellow
    exit 1
}

Push-Location $backend
try {
    if ($Fresh -and (Test-Path $dbFile)) {
        Write-Step "Removing existing demo database (-Fresh)"
        Remove-Item $dbFile -Force
    }

    Write-Step "Applying database migrations"
    & $py -m alembic upgrade head

    Write-Step "Seeding roles, permissions, and the admin account"
    & $py -m app.db.seed

    Write-Step "Starting the backend API (SQLite, offline AI)"
    # Bind on all interfaces so the API is reachable via both `localhost` and
    # `127.0.0.1` (the frontend is served on both). CORS already allows both.
    $server = Start-Process -FilePath $py `
        -ArgumentList "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000" `
        -PassThru -WindowStyle Hidden

    # Wait for the server to become healthy before seeding content over REST.
    Write-Host "    waiting for the API to become healthy..." -ForegroundColor DarkGray
    $healthy = $false
    for ($i = 0; $i -lt 40; $i++) {
        try {
            $r = Invoke-WebRequest -Uri "http://127.0.0.1:8000/health" -UseBasicParsing -TimeoutSec 2
            if ($r.StatusCode -eq 200) { $healthy = $true; break }
        } catch { Start-Sleep -Milliseconds 750 }
    }
    if (-not $healthy) {
        Write-Host "Backend did not become healthy in time." -ForegroundColor Red
        if ($server) { Stop-Process -Id $server.Id -Force -ErrorAction SilentlyContinue }
        exit 1
    }
    Write-Host "    API is up." -ForegroundColor Green

    Write-Step "Seeding demo content and the user roster"
    & $py "scripts\seed_all.py"

    if ($SeedOnly) {
        Write-Step "Seed complete (-SeedOnly). Stopping the temporary API."
        if ($server) { Stop-Process -Id $server.Id -Force -ErrorAction SilentlyContinue }
        Write-Host "`nDemo data is ready in $dbFile" -ForegroundColor Green
        exit 0
    }
}
finally {
    Pop-Location
}

Write-Step "Starting the frontend (Vite) - press Ctrl+C to stop"
Write-Host "    Frontend: http://localhost:5173" -ForegroundColor Green
Write-Host "    Backend : http://localhost:8000/api/v1/docs" -ForegroundColor Green
Write-Host "    Admin   : admin@itservicehub.dev / Admin!2345Demo" -ForegroundColor Green
Write-Host "    Employee: priya.sharma@itservicehub.dev / User!2345Demo" -ForegroundColor Green

Push-Location $frontend
try {
    npm run dev
}
finally {
    Pop-Location
    Write-Host "`nStopping the backend API..." -ForegroundColor Cyan
    if ($server) { Stop-Process -Id $server.Id -Force -ErrorAction SilentlyContinue }
}
