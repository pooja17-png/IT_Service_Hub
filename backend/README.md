# IT Service Hub — Backend

FastAPI application for the IT Service Hub platform.

> **Status:** Sprint 9 — **Backend Foundation** implemented. The enterprise
> architecture (clean layering, async SQLAlchemy, migrations, JWT auth + refresh
> rotation, RBAC, audit logging, middleware, global error handling) is in place.
> Business modules (knowledge base, videos, alerts, analytics, admin CRUD, AI)
> are **not** implemented yet — they are added in future sprints by dropping new
> routers/services/repositories onto this foundation without refactoring it.

## Architecture

Clean, layered architecture with strict dependency direction
(`api → services → repositories → models`) and dependency injection throughout.
Nothing below the API layer imports FastAPI; nothing above the repository layer
touches the ORM.

```
backend/
├── app/
│   ├── main.py            # App factory: lifespan, middleware, handlers, routing
│   ├── core/
│   │   ├── config.py      # Stable settings import surface
│   │   ├── settings/      # Centralized, validated settings (pydantic-settings)
│   │   ├── logging.py     # Configurable logging (console/JSON, file sink)
│   │   ├── errors.py      # Typed application exception hierarchy
│   │   ├── exception_handlers.py  # Global handlers → canonical error envelope
│   │   ├── middleware.py  # Request-id, access log, rate limit, security headers
│   │   ├── rate_limit.py  # Pluggable rate-limiter structure (in-memory default)
│   │   ├── request_context.py     # Per-request ContextVar store
│   │   └── security/      # Password hashing (bcrypt) + JWT/refresh tokens
│   ├── api/
│   │   ├── deps.py        # DI: session, services, current user, RBAC guards
│   │   └── v1/
│   │       ├── router.py           # Aggregate v1 router
│   │       └── endpoints/          # auth, users, health (feature modules added here)
│   ├── models/            # ORM models (user, role, permission, tokens, sessions, audit)
│   ├── schemas/           # Pydantic request/response models + response envelope
│   ├── repositories/      # Data-access layer (the only ORM boundary)
│   ├── services/          # Application/business logic (auth, users, RBAC, audit)
│   ├── db/                # Engine, async session, declarative base, mixins, seed
│   └── utils/             # Shared helpers
├── alembic/               # Async migration environment + versions
├── tests/                 # pytest suite (async, in-memory SQLite)
├── requirements.txt
├── pyproject.toml
├── alembic.ini
└── .env.example
```

## What's implemented (Sprint 9)

- **Database foundation** — async SQLAlchemy 2.x engine/session, declarative
  `Base` with a migration-stable naming convention, UUID/timestamp/soft-delete
  mixins, backend-agnostic pooling (Postgres in prod, SQLite in tests).
- **Core models** — `User`, `Role`, `Permission` (+ join tables), `RefreshToken`,
  `UserSession`, `AuditLog`.
- **Authentication** — login, logout, refresh-token **rotation with reuse
  detection**, current-user resolution, bcrypt hashing + configurable policy.
- **Authorization (RBAC)** — permission-based, resolved through roles;
  `require_permission(...)` / `require_role(...)` dependency guards; superuser.
- **Audit logging** — one append-only trail, request-context enriched, with
  event types declared for auth (wired now) and content/role/AI (future).
- **Cross-cutting** — versioned API (`/api/v1`), consistent success/error
  response envelope, global exception handling, request-id propagation,
  structured access logging, security headers, CORS, rate-limiting structure,
  startup/shutdown lifespan, liveness/readiness health probes.
- **Migrations & seed** — Alembic async env reading the app DSN; initial
  migration; idempotent RBAC + bootstrap-admin seed.

## Quickstart

```bash
cd backend
python -m venv .venv
# Windows:  .venv\Scripts\activate    |    Unix: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env        # Windows: copy .env.example .env

# Create the schema and seed baseline RBAC (+ optional bootstrap admin).
alembic upgrade head
SEED_ADMIN_EMAIL=admin@example.com SEED_ADMIN_PASSWORD='Ch@ngeMe123!' python -m app.db.seed

uvicorn app.main:app --reload --port 8000
```

- Liveness: http://localhost:8000/health
- Swagger UI: http://localhost:8000/api/v1/docs
- ReDoc: http://localhost:8000/api/v1/redoc

> The default dev DSN points at Postgres. To run entirely without Postgres (e.g.
> a quick local spin-up), set `DATABASE__URL="sqlite+aiosqlite:///./var/dev.db"`.

## Key API endpoints

| Method | Path | Description |
|---|---|---|
| POST | `/api/v1/auth/login` | Authenticate, receive access + refresh tokens |
| POST | `/api/v1/auth/refresh` | Rotate a refresh token for a fresh pair |
| POST | `/api/v1/auth/logout` | Revoke refresh token(s), end sessions |
| GET | `/api/v1/users/me` | Current user's profile, roles, permissions |
| GET | `/api/v1/health/live` | Liveness probe |
| GET | `/api/v1/health/ready` | Readiness probe (checks the database) |

All responses use the standard envelope:
`{"success": true, "data": ..., "meta": {...}}` on success and
`{"success": false, "error": {"code", "message", "details"}, "meta": {...}}` on error.

## Tests

```bash
pytest
```

The suite runs against an in-memory SQLite database (no live Postgres needed).
See [alembic/README.md](alembic/README.md) for migration commands.
