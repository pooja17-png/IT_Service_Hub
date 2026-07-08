# Start the frontend (and, once implemented, the backend) dev servers.
# Usage:  ./scripts/dev.ps1
# Run from the repo root.

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot

Write-Host "Starting frontend dev server (Vite)..." -ForegroundColor Cyan
Push-Location (Join-Path $root "frontend")
try {
    npm run dev
} finally {
    Pop-Location
}

# Backend (Sprint 9+): run in a second terminal --
#   cd backend; uvicorn app.main:app --reload --port 8000
