# IT Service Hub — Developer Guide

> **Read this first.** It is the single entry point for a developer joining the
> project. It explains what the product is, how the code is laid out, how to run
> everything, and where the detailed per-module guides live.

**IT Service Hub** is an enterprise, AI-powered IT **self-service portal**. Employees
search a curated knowledge base, watch training videos, read newsletters, see live
IT alerts, and ask an **AI assistant** that answers *only* from the company's own
content (retrieval-augmented, no hallucination). Administrators manage content through
a full governance lifecycle (draft → publish → archive with version history), manage
users and roles, and read analytics.

It is a **monorepo**: a React SPA frontend, a FastAPI backend, shared contracts, Docker
orchestration, and automation scripts.

---

## 1. The 5-minute mental model

```
┌─────────────────────────────────────────────────────────────────────────┐
│  Browser (React SPA)                                                      │
│  /            public landing + login                                      │
│  /app/*       user portal   (any signed-in user)                          │
│  /admin/*     admin portal  (role: admin)                                 │
└───────────────┬─────────────────────────────────────────────────────────┘
                │  HTTPS · JWT Bearer · JSON envelope
                ▼
┌─────────────────────────────────────────────────────────────────────────┐
│  FastAPI backend  (/api/v1)                                               │
│                                                                           │
│   API layer  ──►  Services  ──►  Repositories  ──►  Models (ORM)          │
│   (routing,       (business      (the ONLY         (SQLAlchemy 2.0)       │
│    DI, authz)      logic)         ORM boundary)                           │
│                                                                           │
│   AI engine (in-process RAG): ingest → embed → retrieve → grade →         │
│                               generate → cite → refuse-if-weak            │
└───────────────┬───────────────────────────────────┬─────────────────────┘
                │                                     │
                ▼                                     ▼
        PostgreSQL 16 + pgvector              File storage (local disk,
        (or SQLite for tests/demo)            or S3/Azure/GCS by config)
```

**Golden architectural rules** (enforced by convention and reviewed for):

1. **Strict layering** — `api → services → repositories → models`. Nothing below the
   API imports FastAPI; nothing above the repository layer touches the ORM.
2. **Config, not code** — every environment difference is a setting/env-var. The same
   image runs anywhere; you change configuration, never source. Backend reads config
   only through `app.core.config.settings`; frontend only through `@/config`.
3. **One response envelope** — every API response is
   `{"success": true, "data": …, "meta": {…}}` or
   `{"success": false, "error": {code, message, details}, "meta": {…}}`.
4. **Providers are swappable** — AI provider, file storage, and email backend are each
   selected by a single setting; adding a new one means adding a class, not editing
   call sites.
5. **Fail-soft AI** — with no API key and no Postgres, the AI still works offline
   (extractive answers + hashing embeddings + numpy vector search). This is also how
   the test suite and the laptop demo run.

---

## 2. Repository layout

```
IT_Service_Hub/
├── frontend/      React 19 + TypeScript + Vite SPA          → docs/modules/FRONTEND.md
├── backend/       FastAPI application                        → docs/modules/BACKEND_*.md
│   ├── app/
│   │   ├── core/          config, security, middleware, observability
│   │   ├── api/           routing + dependency injection
│   │   ├── models/        SQLAlchemy ORM models (the schema)
│   │   ├── repositories/  data-access layer (only place that touches the ORM)
│   │   ├── services/      business logic (incl. services/ai/ = the RAG engine)
│   │   ├── schemas/       Pydantic request/response models + response envelope
│   │   ├── db/            engine, session, declarative base, mixins, RBAC seed
│   │   └── utils/         shared helpers
│   ├── alembic/           database migrations (async env + 3 versions)
│   ├── scripts/           demo/content/user seeders (run against a live server)
│   └── tests/             pytest suite (async, in-memory SQLite)
├── shared/        placeholder for cross-cutting API contracts (Sprint 9+)
├── docker/        Dockerfiles, docker-compose, nginx configs
├── scripts/       repo-root automation (demo.ps1, dev.ps1/.sh)
└── docs/          ← you are here
```

---

## 3. Module documentation map

Each of the guides below is a standalone, deep-dive reference for one module. Start
with the one that owns the code you're about to touch.

| Guide | Covers |
|---|---|
| [modules/BACKEND_CORE.md](modules/BACKEND_CORE.md) | Settings, security (JWT/refresh/passwords), middleware, error envelope, logging, observability, rate limiting |
| [modules/BACKEND_API.md](modules/BACKEND_API.md) | Dependency injection, RBAC guards, and the **full route inventory** (every endpoint, method, permission) |
| [modules/BACKEND_DATA.md](modules/BACKEND_DATA.md) | Database layer, ORM models (every table), repositories, and Pydantic schemas |
| [modules/BACKEND_SERVICES.md](modules/BACKEND_SERVICES.md) | Business-logic services (auth, users, content governance, engagement, search) and the storage abstraction |
| [modules/AI_ENGINE.md](modules/AI_ENGINE.md) | The in-process RAG engine end-to-end: ingestion, chunking, embeddings, retrieval, LangGraph pipeline, providers, memory, analytics |
| [modules/FRONTEND.md](modules/FRONTEND.md) | The React SPA: bootstrap, routing, auth, data layer, config, component library, pages, theming |
| [modules/DATABASE_AND_MIGRATIONS.md](modules/DATABASE_AND_MIGRATIONS.md) | Schema conventions, mixins, the 3 migrations, and every Alembic command |
| [modules/INFRA_AND_OPS.md](modules/INFRA_AND_OPS.md) | Docker images, docker-compose, nginx, the seed scripts, and deployment |
| [COMMANDS.md](COMMANDS.md) | **Every runnable command** in one cheat-sheet |

Pre-existing reference docs (kept and still valid):

| Guide | Covers |
|---|---|
| [PRODUCT_ARCHITECTURE_BLUEPRINT.md](PRODUCT_ARCHITECTURE_BLUEPRINT.md) | Product requirements + UX + architecture blueprint (the design authority) |
| [ENVIRONMENT_VARIABLES.md](ENVIRONMENT_VARIABLES.md) | Full env-var reference tables |
| [CONFIGURATION_GUIDE.md](CONFIGURATION_GUIDE.md) | How "config, not code" works on both sides |
| [DEPLOYMENT_CONFIGURATION.md](DEPLOYMENT_CONFIGURATION.md) | Per-environment deployment config |
| [INTEGRATION.md](INTEGRATION.md) | Full-stack integration walkthrough |
| [DEMO_RUNBOOK.md](DEMO_RUNBOOK.md) | How to run the executive demo |
| [PROJECT_PROGRESS.md](PROJECT_PROGRESS.md) | Sprint-by-sprint progress log |

---

## 4. Get it running

Pick the path that matches what you're doing.

### Path A — One-command demo (Windows, no Postgres needed)

Self-contained SQLite + offline AI. Best for a first look or a laptop demo.

```powershell
# From the repo root. Requires the backend venv to exist first (see Path B step 1).
./scripts/demo.ps1            # provision (migrate + seed) and start both servers
./scripts/demo.ps1 -Fresh     # rebuild the demo DB from scratch first
./scripts/demo.ps1 -SeedOnly  # seed only, then exit
```

Then open **http://localhost:5173** and sign in:

| Role | Email | Password |
|---|---|---|
| Admin | `admin@itservicehub.dev` | `Admin!2345Demo` |
| Employee | `priya.sharma@itservicehub.dev` | `User!2345Demo` |

### Path B — Local development (frontend + backend separately)

**1. Backend** (from `backend/`):

```bash
python -m venv .venv
# Windows:  .venv\Scripts\activate     |    Unix: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env                   # Windows: copy .env.example .env

# To run without Postgres, set in .env:
#   DATABASE__URL="sqlite+aiosqlite:///./var/dev.db"

alembic upgrade head                   # create the schema
SEED_ADMIN_EMAIL=admin@example.com SEED_ADMIN_PASSWORD='Ch@ngeMe123!' python -m app.db.seed
uvicorn app.main:app --reload --port 8000
```

- API: http://localhost:8000
- Swagger UI: http://localhost:8000/api/v1/docs
- ReDoc: http://localhost:8000/api/v1/redoc

**2. Frontend** (from `frontend/`, second terminal):

```bash
npm install
npm run dev                            # http://localhost:5173
```

The frontend talks to the backend directly at `VITE_API_BASE_URL` (default
`http://localhost:8000/api`) — CORS on the backend already allows the Vite dev origins.

### Path C — Full stack in Docker (Postgres + nginx)

```bash
# From the repo root. Brings up Postgres(pgvector) → backend (auto-migrates + seeds) → frontend → nginx.
docker compose -f docker/docker-compose.yml up --build

# Once healthy, seed demo content once:
docker compose -f docker/docker-compose.yml exec backend python scripts/seed_demo.py
```

Everything is served behind nginx on a single origin: **http://localhost:8080**.

> The complete command reference — including migrations, seeders, tests, linting, and
> config verification — is in [COMMANDS.md](COMMANDS.md).

---

## 5. How a request flows (worked example)

An employee opens an article. This is the path through every layer:

1. **Frontend** — `KnowledgeBaseView` calls the `useArticles()` React Query hook
   (`frontend/src/api/hooks/useKnowledge.ts`).
2. The hook calls `api.get('knowledge', …)` (`frontend/src/api/client.ts`), which attaches
   the `Bearer` access token and hits `GET /api/v1/knowledge`.
3. **Backend routing** — the request passes the middleware stack (request-id, access log,
   rate limit, sanitization, security headers), then FastAPI routes it to the
   `knowledge` endpoint. Dependency injection provides an authenticated user and a
   `KnowledgeService`.
4. **Service** — `KnowledgeService.list(query, published_only=True)` applies the
   published-only filter and delegates to the repository.
5. **Repository** — `KnowledgeArticleRepository.paginate(...)` builds the SQL (whitelisted
   filters/sorts only) and returns `(items, total)`.
6. **Response** — the endpoint wraps the page in `Page.build(...)` and the standard
   `Envelope`. The global handlers guarantee the shape even on error.
7. **Frontend** — `client.ts` unwraps `data`, an **adapter** (`api/adapters.ts`) maps the
   snake_case wire shape to a camelCase domain type, and React Query caches it under a
   key from the `qk` factory.

Understanding this one path is enough to navigate almost any feature in the codebase.

---

## 6. Where to change things (task → file)

| I want to… | Go to |
|---|---|
| Add/adjust an API endpoint | `backend/app/api/v1/endpoints/` (+ router in `v1/router.py`) |
| Change business rules | the relevant `backend/app/services/*.py` |
| Change a query/filter/sort | the relevant `backend/app/repositories/*.py` (+ its whitelist) |
| Change the database schema | a model in `backend/app/models/`, then `alembic revision --autogenerate` |
| Add a config value / secret | a group in `backend/app/core/settings/groups.py` + `.env.example` |
| Change how the AI answers | `backend/app/services/ai/` (prompts, graph, retriever, providers) |
| Add a page or route | `frontend/src/pages/…` + `frontend/src/routes/router.tsx` + `constants/routes.ts` |
| Add a data hook | `frontend/src/api/hooks/` + adapter in `api/adapters.ts` + key in `queryKeys.ts` |
| Add a UI primitive | `frontend/src/components/ui/` (cva variants) |
| Add a feature flag | backend `FeatureSettings` and/or frontend `config/features.config.ts` |

---

## 7. Conventions cheat-sheet

**Backend**
- Never read `os.environ` directly — import `settings` from `app.core.config`.
- Never raise `HTTPException` — raise a typed error from `app.core.errors`; the global
  handlers convert it to the envelope.
- Repositories never `commit()` — the request-scoped session (`get_session`) owns the
  transaction. (Services commit explicitly only to persist audit/security rows that
  must survive a later raised error.)
- List endpoints can only filter/sort on **whitelisted** fields (per repository).

**Frontend**
- Never read `import.meta.env` directly — use `@/config`.
- Never hardcode URLs or route paths — use `config.api.endpoint()` and `ROUTES`.
- snake_case ↔ camelCase translation happens **only** in `src/api/adapters.ts`.
- Cache keys come **only** from the `qk` factory (`src/api/queryKeys.ts`).
- Style primitives with `cva` variants in `components/ui`, never ad-hoc classes in
  feature code.

---

## 8. Current status

- **Frontend** — implemented (all portals and pages render against the live API).
- **Backend** — the enterprise foundation **and** the core business modules (knowledge,
  videos, newsletters, alerts, taxonomy, search, engagement, users, analytics, audit,
  file upload) **and** the AI/RAG engine are implemented.
- **shared/** — placeholder; API contracts are formalized there as they solidify.

See [PROJECT_PROGRESS.md](PROJECT_PROGRESS.md) for the sprint log.
