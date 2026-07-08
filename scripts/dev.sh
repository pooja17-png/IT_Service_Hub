#!/usr/bin/env bash
# Start the frontend (and, once implemented, the backend) dev servers.
# Usage:  ./scripts/dev.sh
# Run from the repo root.

set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

echo "Starting frontend dev server (Vite)..."
cd "$ROOT/frontend"
npm run dev

# Backend (Sprint 9+): run in a second terminal --
#   cd backend && uvicorn app.main:app --reload --port 8000
