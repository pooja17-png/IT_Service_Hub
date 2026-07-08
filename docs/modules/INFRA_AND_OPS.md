# Infrastructure & Operations (`docker/`, `scripts/`, `backend/scripts/`)

Everything about packaging, orchestrating, seeding, and deploying the stack. There is **no
Makefile / Taskfile** — automation is npm scripts, PowerShell/bash scripts, and Docker
Compose only.

---

## 1. Docker images (`docker/`)

```
docker/
├── Dockerfile.backend       # FastAPI + uvicorn (single stage)
├── Dockerfile.frontend      # build Vite SPA → serve via nginx (multi-stage)
├── docker-compose.yml       # full stack: db → backend → frontend → nginx
├── nginx/
│   ├── frontend.conf         # static SPA server (inside the frontend image)
│   └── proxy.conf            # reverse proxy fronting both on :8080
└── .dockerignore
```

> **Build context is the repo root** for both images (they copy `backend/` or `frontend/`).

### `Dockerfile.backend`

`python:3.12-slim`; installs `backend/requirements.txt`, copies `backend/`, exposes `8000`,
runs `uvicorn app.main:app --host 0.0.0.0 --port 8000`. (In compose, the command is
overridden to run migrations + seed first — see below.)

### `Dockerfile.frontend` (multi-stage)

- **Build stage** (`node:20-alpine`) — `npm ci`, then `npm run build` → `dist/`.
- **Runtime stage** (`nginx:1.27-alpine`) — copies `nginx/frontend.conf` and the built
  `dist/` into the nginx html root. Exposes `80`.

### nginx configs

- **`frontend.conf`** (inside the frontend image) — serves the static SPA with a
  history-API fallback (`try_files … /index.html`) so react-router deep links survive a hard
  refresh, and long-caches hashed `/assets/`.
- **`proxy.conf`** (the `nginx` compose service) — the single public origin:
  `/api/ → backend:8000`, `/ → frontend:80`, forwarding the usual `X-Forwarded-*` headers.

---

## 2. The full stack (`docker-compose.yml`)

```
docker compose -f docker/docker-compose.yml up --build
```

| Service | Image / build | Host port | Notes |
|---|---|---|---|
| `db` | `pgvector/pgvector:pg16` | `5433 → 5432` | Postgres **with pgvector**; `postgres/postgres/it_service_hub`; healthcheck via `pg_isready`; data in the `pgdata` volume |
| `backend` | `Dockerfile.backend` | `8000` | Reads `../backend/.env`; overrides `DATABASE__URL` to point at the `db` service and sets demo `SEED_ADMIN_*`. **Command runs `alembic upgrade head && python -m app.db.seed && uvicorn …`**, so it self-migrates and seeds RBAC on boot. Waits for `db` healthy |
| `frontend` | `Dockerfile.frontend` | `5173 → 80` | nginx-served static build |
| `nginx` | `nginx:1.27-alpine` | `8080 → 80` | Reverse proxy — the single public origin |

**After it's healthy, seed demo content once:**

```bash
docker compose -f docker/docker-compose.yml exec backend python scripts/seed_demo.py
```

Then open **http://localhost:8080**.

Tear down with `down` (keep the DB) or `down -v` (drop the `pgdata` volume too).

---

## 3. Orchestration scripts (repo root `scripts/`)

Cross-platform pairs where relevant (`.ps1` for Windows, `.sh` for bash).

### `demo.ps1` — one-command demo (Windows)

Runs the whole stack against **self-contained SQLite** (no Postgres) with the AI engine
**offline** — ideal for a laptop demo. It sets `DATABASE__URL=sqlite+aiosqlite:///./var/demo.db`
and the demo `SEED_ADMIN_*`, then:

1. verifies the backend venv exists (aborts with instructions if not);
2. `-Fresh` → delete the existing demo DB;
3. `alembic upgrade head` (migrate);
4. `python -m app.db.seed` (RBAC + admin);
5. start uvicorn (hidden) and **health-poll** `/health` until it's up;
6. `python scripts/seed_all.py` (content + users + analytics events);
7. `-SeedOnly` → stop and exit; otherwise start the frontend (`npm run dev`) and stop the
   backend on Ctrl+C.

```powershell
./scripts/demo.ps1            # provision + run both servers
./scripts/demo.ps1 -Fresh     # rebuild the demo DB first
./scripts/demo.ps1 -SeedOnly  # seed only, then exit
```

Demo logins: `admin@itservicehub.dev / Admin!2345Demo` and
`priya.sharma@itservicehub.dev / User!2345Demo` (other employees `Employee!2345`).

### `dev.ps1` / `dev.sh`

Start the frontend dev server (`npm run dev`). The backend runs in a second terminal:
`cd backend; uvicorn app.main:app --reload --port 8000`.

---

## 4. Seeders (`backend/scripts/`)

These run **against a live server over REST**, so the schema must be migrated and the admin
account seeded first. All are **idempotent** (safe to re-run; existing records are skipped or
reconciled).

| Script | Populates | Direct run (from `backend/`) |
|---|---|---|
| `seed_all.py` | Content + user roster + analytics events + AI reindex (one shot) | `python scripts/seed_all.py` |
| `seed_demo.py` | Taxonomy, articles, videos, newsletters, alerts; publishes each; AI reindex. `--dedupe` removes duplicates | `python scripts/seed_demo.py` |
| `seed_users.py` | ~22-person demo roster (create + status-reconcile) | `python scripts/seed_users.py` |

Environment overrides (all optional): `SEED_BASE_URL` (default
`http://127.0.0.1:8000/api/v1`), `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`,
`SEED_USER_PASSWORD`, `SEED_TIMEOUT`, `SEED_REQUEST_DELAY` (paces requests to avoid the rate
limiter), `SEED_MAX_RETRIES`.

> Distinguish these from `python -m app.db.seed` (Tier 1), which writes RBAC + the bootstrap
> admin **directly to the database** and must run *before* these. See
> [DATABASE_AND_MIGRATIONS.md](../modules/DATABASE_AND_MIGRATIONS.md).

---

## 5. Ports & URLs summary

| What | URL / port |
|---|---|
| Frontend (dev) | http://localhost:5173 |
| Backend API | http://localhost:8000 |
| Swagger UI | http://localhost:8000/api/v1/docs |
| ReDoc | http://localhost:8000/api/v1/redoc |
| Liveness | http://localhost:8000/health |
| Full stack behind nginx | http://localhost:8080 |
| Postgres (Docker) | localhost:5433 → 5432 |

---

## 6. Configuration for deployment

- **Backend** reads config from environment variables / an env file, resolved by
  `APP_ENVIRONMENT` (and optional `ENV_FILE`). In deployed environments the startup
  validator refuses to boot on unsafe config (placeholder JWT secret, `APP_DEBUG=true`,
  empty CORS, missing provider credentials). See
  [BACKEND_CORE.md](../modules/BACKEND_CORE.md) and
  [DEPLOYMENT_CONFIGURATION.md](../DEPLOYMENT_CONFIGURATION.md).
- **Frontend** config is baked in **at build time** — `npm run build -- --mode <env>` selects
  `.env.<env>`. Only `VITE_*` vars are shipped, and they are public. See
  [ENVIRONMENT_VARIABLES.md](../ENVIRONMENT_VARIABLES.md).
- **Secrets** live only in the backend (JWT secret, DB creds, AI/SMTP keys) and are injected
  at deploy time — never committed, never in `VITE_*`.

A typical production topology mirrors the compose stack: nginx (or a cloud LB) fronting the
static SPA and the FastAPI backend, with managed Postgres + pgvector. Full per-environment
guidance is in [DEPLOYMENT.md](../DEPLOYMENT.md) and
[DEPLOYMENT_CONFIGURATION.md](../DEPLOYMENT_CONFIGURATION.md).

---

## 7. Testing & CI-relevant commands

- Backend: `pytest` (from `backend/`) — async suite on in-memory SQLite, no external
  services. Covers auth, RBAC, rate limiting, security/password policy, content lifecycle,
  search/engagement, storage, the offline AI engine end-to-end, and observability.
- Frontend: `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run build`.
- Config gate: `APP_ENVIRONMENT=production python -c "from app.core.config import settings; print(settings.environment.value)"` validates settings without serving.

See [COMMANDS.md](../COMMANDS.md) for the complete list.

---

## Related

- [COMMANDS.md](../COMMANDS.md) — every command
- [DATABASE_AND_MIGRATIONS.md](../modules/DATABASE_AND_MIGRATIONS.md) — migrations & seeding tiers
- [DEMO_RUNBOOK.md](../DEMO_RUNBOOK.md) — the executive demo walkthrough
- [DEPLOYMENT_CONFIGURATION.md](../DEPLOYMENT_CONFIGURATION.md) — per-environment deploy config
