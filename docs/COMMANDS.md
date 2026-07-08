# Commands Cheat-Sheet

Every runnable command in the project, in one place. Copy-paste ready.

- Backend commands assume you are in `backend/` with the virtualenv **activated**
  (`.venv\Scripts\activate` on Windows, `source .venv/bin/activate` on Unix), unless the
  command shows an explicit `python` path.
- Frontend commands assume you are in `frontend/`.
- Orchestration and Docker commands are run from the **repo root**.

---

## 1. First-time setup

### Backend

```bash
cd backend
python -m venv .venv
# Windows:  .venv\Scripts\activate     |    Unix: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env          # Windows: copy .env.example .env
```

### Frontend

```bash
cd frontend
npm install                   # or:  npm ci   (clean, lockfile-exact install)
```

---

## 2. Backend — database & seeding

Run from `backend/` with the venv active. Alembic reads the DSN from `settings.database.url`
(driven by your `.env` / `APP_ENVIRONMENT`), so no URL is passed on the command line.

| Command | What it does |
|---|---|
| `alembic upgrade head` | Apply all migrations (create/upgrade the schema) |
| `alembic downgrade -1` | Roll back one migration |
| `alembic current` | Show the current revision |
| `alembic history` | Show the full migration chain |
| `alembic revision --autogenerate -m "add X"` | Generate a new migration from model changes |
| `python -m app.db.seed` | Seed baseline RBAC (permissions + `user`/`admin` roles). Also creates a bootstrap admin **only** if `SEED_ADMIN_EMAIL` + `SEED_ADMIN_PASSWORD` are set |

Seed the RBAC baseline **and** a bootstrap admin in one go:

```bash
# Unix
SEED_ADMIN_EMAIL=admin@example.com SEED_ADMIN_PASSWORD='Ch@ngeMe123!' python -m app.db.seed
```
```powershell
# Windows PowerShell
$env:SEED_ADMIN_EMAIL="admin@example.com"; $env:SEED_ADMIN_PASSWORD="Ch@ngeMe123!"; python -m app.db.seed
```

Optional: `SEED_ADMIN_NAME="IT Administrator"`.

### Content / user / analytics seeders (run against a LIVE server)

These call the REST API, so the server must already be running and the admin seeded.

| Command (from `backend/`) | What it does |
|---|---|
| `python scripts/seed_all.py` | One-shot: content + user roster + analytics events + AI reindex |
| `python scripts/seed_demo.py` | Taxonomy, articles, videos, newsletters, alerts; publishes each; AI reindex |
| `python scripts/seed_demo.py --dedupe` | Same, removing duplicate content first |
| `python scripts/seed_users.py` | Seed the ~22-person demo user roster (idempotent) |

Seeder environment overrides (all optional): `SEED_BASE_URL` (default
`http://127.0.0.1:8000/api/v1`), `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`,
`SEED_USER_PASSWORD`, `SEED_TIMEOUT`, `SEED_REQUEST_DELAY`, `SEED_MAX_RETRIES`.

---

## 3. Backend — run the server

```bash
# Development (auto-reload)
uvicorn app.main:app --reload --port 8000

# Production-style (bind all interfaces)
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Key URLs once running:

| URL | Purpose |
|---|---|
| `http://localhost:8000/health` | Liveness probe |
| `http://localhost:8000/api/v1/docs` | Swagger UI |
| `http://localhost:8000/api/v1/redoc` | ReDoc |
| `http://localhost:8000/api/v1/openapi.json` | OpenAPI schema |
| `http://localhost:8000/api/v1/version` | Service version + environment |

---

## 4. Backend — tests & quality

```bash
pytest                        # full suite (async, in-memory SQLite — no live Postgres needed)
pytest tests/test_ai_engine.py   # a single file
pytest -k auth                # tests matching a keyword
pytest -q                     # quiet output
```

Config verification (validates settings for a target environment without serving):

```bash
# Unix
APP_ENVIRONMENT=production python -c "from app.core.config import settings; print('config OK:', settings.environment.value)"
```
```powershell
# Windows PowerShell
$env:APP_ENVIRONMENT="production"; python -c "from app.core.config import settings; print('config OK:', settings.environment.value)"
```

Ruff (configured in `pyproject.toml`, if installed):

```bash
ruff check .                  # lint
ruff check . --fix            # autofix
```

---

## 5. Frontend — npm scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the Vite dev server + HMR at http://localhost:5173 |
| `npm run build` | Type-check (`tsc -b`) then bundle to `dist/` |
| `npm run preview` | Serve the built `dist/` locally |
| `npm run typecheck` | Type-check only (`tsc -b --noEmit`) |
| `npm run lint` | ESLint over the project |
| `npm run lint:fix` | ESLint with autofix |
| `npm run format` | Prettier write |
| `npm run format:check` | Prettier check (CI-friendly) |

---

## 6. Orchestration scripts (repo root)

| Command | Platform | What it does |
|---|---|---|
| `./scripts/demo.ps1` | Windows | One-command demo: SQLite + offline AI, migrate → seed RBAC → start API → seed content/users/events → start frontend |
| `./scripts/demo.ps1 -Fresh` | Windows | Same, but delete and rebuild the demo DB first |
| `./scripts/demo.ps1 -SeedOnly` | Windows | Provision + seed, then exit (don't start servers) |
| `./scripts/dev.ps1` | Windows | Start the frontend dev server (backend runs in a second terminal) |
| `./scripts/dev.sh` | Unix | Same as above for bash |

The `demo.ps1` demo logins:

| Role | Email | Password |
|---|---|---|
| Admin | `admin@itservicehub.dev` | `Admin!2345Demo` |
| Employee | `priya.sharma@itservicehub.dev` | `User!2345Demo` |
| Other employees | e.g. `<name>@itservicehub.dev` | `Employee!2345` |

---

## 7. Docker (repo root)

```bash
# Full stack: Postgres(pgvector) → backend (auto-migrates + seeds RBAC) → frontend → nginx
docker compose -f docker/docker-compose.yml up --build

# Seed demo content once the stack is healthy
docker compose -f docker/docker-compose.yml exec backend python scripts/seed_demo.py

# Tear down (keep data)
docker compose -f docker/docker-compose.yml down

# Tear down AND delete the database volume
docker compose -f docker/docker-compose.yml down -v
```

Ports exposed by the stack:

| Service | Host port | Notes |
|---|---|---|
| nginx (single public origin) | `8080` | Fronts frontend + `/api` |
| backend | `8000` | Direct access |
| frontend | `5173` | Direct access (nginx-served static build) |
| Postgres | `5433` → 5432 | 5433 avoids clashing with a local Postgres on 5432 |

Build individual images (context is the repo root):

```bash
docker build -f docker/Dockerfile.backend  -t ish-backend  .
docker build -f docker/Dockerfile.frontend -t ish-frontend .
```

Run a standalone Postgres (for Path B local dev against Postgres instead of SQLite):

```bash
docker run -d --name ish-postgres \
  -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=it_service_hub \
  -p 5433:5432 pgvector/pgvector:pg16
```

---

## 8. Common end-to-end recipes

**Spin up a fresh local dev backend on SQLite (no Postgres):**

```bash
cd backend && source .venv/bin/activate       # Windows: .venv\Scripts\activate
# In .env:  DATABASE__URL="sqlite+aiosqlite:///./var/dev.db"
alembic upgrade head
SEED_ADMIN_EMAIL=admin@example.com SEED_ADMIN_PASSWORD='Ch@ngeMe123!' python -m app.db.seed
uvicorn app.main:app --reload --port 8000
```

**Reset the demo database and re-seed from scratch (Windows):**

```powershell
./scripts/demo.ps1 -Fresh
```

**Populate a running server with full demo data:**

```bash
cd backend && python scripts/seed_all.py       # server must be up + admin seeded
```

**Rebuild the AI vector index after content changes** (via API, requires `content:manage`):

```bash
curl -X POST http://localhost:8000/api/v1/ai/reindex -H "Authorization: Bearer <ADMIN_ACCESS_TOKEN>"
```
