# Project Progress

Progress log for **IT Service Hub** — the enterprise AI-powered IT self-service
platform.

---

## Current status

| Area | Status |
|---|---|
| Frontend (React + TypeScript + Vite) | ✅ Implemented — renders against mock data (`frontend/src/mocks/`). |
| Repository structure | ✅ Restructured into an enterprise monorepo. |
| Configuration & environment management | ✅ Centralized, env-driven config on both sides (frontend + backend), with startup validation. |
| Backend (FastAPI) | ✅ **Core Business APIs implemented** — knowledge, videos, newsletters, alerts, content management, search, engagement & analytics, admin user CRUD (on top of the Sprint 9 foundation). |
| Shared contracts, Docker, scripts | 🟡 Scaffolded (placeholders). |

---

## Milestone — Core Business APIs

**Date:** 2026-07-02

Implemented all core business modules on top of the approved Sprint 9 foundation,
**without changing the foundation's architecture** — features were added as new
models/repositories/services/routers exactly as the layered design intended
(`api → services → repositories → models`, async-first, DI throughout, security
by default). No AI logic was implemented; the seams for it are prepared.

### Modules delivered

- **Content types** — Knowledge Base articles, Training Videos (with time-coded,
  searchable transcripts), Newsletters, and IT Alerts. All four share one
  `ContentLifecycleMixin` and a generic `ContentService`, so their governance
  behaves identically.
- **Content management** — Draft → Publish → Archive lifecycle, immutable
  **version history** (generic `ContentVersion` snapshots), freshness stamping,
  shared **Categories** and **Tags** taxonomy, and **soft delete** — all audited.
- **Unified search** — one endpoint across the *published* corpus (articles,
  videos + transcripts, newsletters, alerts) returning a homogeneous, ranked
  result shape. Retrieval is factored into candidate-retrieval + a single
  ranking function so a **future AI semantic ranker drops in without a contract
  change** (`mode` on the response reports the retrieval path). Drafts never leak.
- **Engagement** — Bookmarks, Feedback (helpful/not-helpful + comments, admin
  triage), and Search History.
- **User activity & analytics** — a `TrackingService` records the user's
  readable timeline (`UserActivity`) and a raw telemetry stream
  (`AnalyticsEvent`): logins, article/video views, bookmarks, searches,
  newsletter reads, alert views, feedback (AI requests reserved).
- **User management** — admin CRUD (list/read/create/update/soft-delete) with
  role assignment.
- **File upload** — a pluggable, config-driven `StorageService` (local backend
  implemented; S3/Azure/GCS declared as extension points) enforcing size limits,
  content-type allow-listing, and safe key generation. Wired to article
  attachments, video sources, and newsletter covers.

### Cross-cutting (applied uniformly to every module)

Complete CRUD · pagination · filtering · sorting · free-text search · validation
· soft delete · audit logging · role-based authorization (`content:manage`,
`feedback:moderate`, `analytics:read`, `user:*`). Listing is standardized through
one `ListParams` → `ListQuery` → `BaseRepository.paginate` path, with each
repository whitelisting its own searchable/sortable/filterable columns
(injection-safe).

### API surface

58 endpoints under `/api/v1` across `knowledge`, `videos`, `newsletters`,
`alerts`, `taxonomy`, `search`, `bookmarks`, `feedback`, `activity`/`analytics`,
and `users` (plus the existing auth/health).

### Verification

- **Tests:** ✅ `pytest` — 45 passed (25 foundation + 20 new: content lifecycle,
  publish-visibility, version history, pagination/search/filter, transcript
  search, unified-search draft-exclusion, bookmarks/feedback/activity,
  authorization, storage-policy, admin user CRUD).
- **Migrations:** ✅ new `0002_core_business_modules` migration
  `upgrade head`/`downgrade base` round-trips cleanly (chained to the foundation
  revision; portable JSON/JSONB + non-native enums).
- **End-to-end (migrated DB):** ✅ migrate → seed → login → `/users/me` →
  create/publish article → unified search finds it → taxonomy CRUD.
- **Lint:** ✅ `ruff` clean across all new backend code and tests.

### Outcome

The platform now exposes production-ready REST APIs for its entire content and
engagement surface, ready for the frontend to consume and for the AI sprint to
build on (grounded assistant + semantic search) without refactoring.

---

## Milestone — Sprint 9: Backend Foundation

**Date:** 2026-07-02

Implemented the production-ready, enterprise backend foundation on top of the
Sprint 8 configuration/scaffold. Clean, layered architecture with strict
dependency direction (`api → services → repositories → models`), async-first,
dependency injection throughout, and security by default. **No business modules
were implemented** — the foundation is designed so future sprints add features
by dropping in new routers/services/repositories without refactoring it.

### What was built

- **Database layer** — async SQLAlchemy 2.x engine + request-scoped session
  (`get_session` DI owns the transaction boundary), declarative `Base` with an
  Alembic-stable constraint naming convention, and composable
  UUID/timestamp/soft-delete mixins. Pooling is backend-aware (Postgres pool in
  deployments; SQLite for the test suite) with no branching in app logic.
- **Core models** — `User`, `Role`, `Permission` (+ `user_roles`,
  `role_permissions` join tables), `RefreshToken`, `UserSession`, `AuditLog`.
  UUID PKs, SSO-ready `User` (nullable password + `external_id`), portable
  JSON/JSONB audit metadata.
- **Security** — bcrypt password hashing (configurable work factor) + policy
  enforcement; stateless JWT access tokens (roles/permissions embedded, iss/aud
  validated); opaque refresh tokens stored **hashed** server-side.
- **Authentication** — login, logout, current-user, and refresh-token
  **rotation with reuse/theft detection** (reusing a rotated token revokes the
  whole family). Auth events are audited; security-critical audit/revocation is
  committed even when the request is rejected.
- **Authorization (RBAC)** — permission-based, resolved through roles;
  centralized `AuthorizationService`; `require_permission(...)` /
  `require_role(...)` / `require_superuser` DI guards; implicit superuser.
- **Audit logging** — one append-only `AuditService`, enriched from per-request
  context (request-id / IP / user-agent). Event types for auth are wired now;
  user/role/content/AI events are declared for future sprints (no schema churn).
- **Cross-cutting** — versioned API (`/api/v1`), consistent success/error
  response envelope, typed exception hierarchy + global handlers (internals
  hidden unless `APP_DEBUG`), request-context/request-id middleware, structured
  access logging, security headers, CORS, a **pluggable rate-limiting
  structure** (in-memory default, Redis-ready interface), and startup/shutdown
  lifespan (clean engine disposal). Liveness + DB-checking readiness probes.
- **Migrations & seed** — Alembic async environment that reads the app's single
  config-driven DSN (no secrets in `alembic.ini`); the initial foundation
  migration (all 8 tables); an idempotent RBAC + bootstrap-admin seed
  (`python -m app.db.seed`).

### API surface

`POST /api/v1/auth/login` · `POST /api/v1/auth/refresh` ·
`POST /api/v1/auth/logout` · `GET /api/v1/users/me` ·
`GET /api/v1/health/live` · `GET /api/v1/health/ready`.

### Verification

- **Unit + integration tests:** ✅ `pytest` — 25 passed (auth flow incl.
  rotation & reuse detection, RBAC resolution/guards, security primitives, rate
  limiter, health probes). Runs against in-memory SQLite; no live Postgres
  required.
- **Migrations:** ✅ `alembic upgrade head` and `downgrade base` round-trip
  cleanly; all 8 tables created.
- **End-to-end (live server):** ✅ booted via uvicorn against a real database —
  migrate → seed → login → `/users/me` (correct roles/permissions) → refresh
  (rotates) → unauthenticated 401 → failed login 401. Audit trail confirmed
  written (`login.succeeded`, `token.refreshed`, `login.failed` with correlated
  request ids).
- **Lint:** ✅ `ruff` clean across the new backend code.

### Outcome

A production-ready backend foundation. Future sprints (knowledge base, videos,
alerts, newsletters, analytics, admin CRUD, AI) build on it by adding modules,
not by changing the architecture.

---

## Milestone — Repository restructured into an enterprise monorepo

**Date:** 2026-07-02

The repository was reorganized from a flat, frontend-only layout into a clean
monorepo to improve maintainability and scalability ahead of backend
development. This was a **structural change only** — no frontend functionality
or behavior was modified.

### New layout

```
IT_Service_Hub/
├── frontend/     # The complete React/Vite application (moved here intact)
├── backend/      # New FastAPI scaffold (no business logic yet)
├── shared/       # Future shared schemas, constants, API contracts
├── docs/         # Architecture, progress, API, and deployment documentation
├── docker/       # Dockerfiles, docker-compose, nginx config
├── scripts/      # Utility and automation scripts
├── README.md
└── .gitignore
```

### What changed

- **Frontend** — the entire application (`src/`, `public/`, `index.html`,
  `package.json`, lockfile, all `tsconfig*.json`, `vite.config.ts`,
  `eslint.config.js`, Prettier config, and env files) was moved into
  `frontend/` as-is. Because the whole app moved together, the `@/` path alias,
  relative imports, and asset references (`/src/main.tsx`, `/favicon.svg`)
  remained valid; no source or config edits were required for it to keep working.
- **Backend** — created an enterprise-ready FastAPI folder structure under
  `backend/` (app factory, config, versioned API router, and placeholder
  packages for `models`, `schemas`, `services`, `db`, `utils`, plus a `tests/`
  suite). Exposes only a `/health` check — **no business logic yet**.
- **Documentation** — moved `PRODUCT_ARCHITECTURE_BLUEPRINT.md` into `docs/`
  (alongside the existing `RUNNING.md`) and added `API_DOCUMENTATION.md`,
  `DEPLOYMENT.md`, and this `PROJECT_PROGRESS.md`.
- **Docker** — added `Dockerfile.frontend`, `Dockerfile.backend`,
  `docker-compose.yml`, and `nginx/` reverse-proxy + static-host configs.
- **Scripts & shared** — scaffolded `scripts/` (cross-platform dev helpers) and
  `shared/` (placeholder for cross-cutting contracts/constants/schemas).
- **Root** — added a monorepo `README.md` and updated the root `.gitignore` to
  cover both Node (frontend) and Python (backend) artifacts.

### Verification

- `npm run build` (frontend) — ✅ passes: `tsc -b` type-check clean, Vite bundled
  2317 modules with no errors.
- `npm run lint` (frontend) — ✅ 0 errors (4 pre-existing `react-refresh`
  warnings, unrelated to the restructure).

### Outcome

The repository is now organized as an enterprise monorepo and is **ready for
Sprint 9 (Backend Foundation)**.

---

## Milestone — Enterprise configuration & environment management

**Date:** 2026-07-02

Established a centralized, environment-driven configuration architecture across
frontend and backend so the app can move between Local, QA, Staging, UAT, and
Production by changing **configuration only** — no code changes. Business logic
never depends on environment-specific values.

### Frontend

- Env files: `.env.example`, `.env.local` (git-ignored), and committed
  non-secret per-mode files `.env.development` / `.env.staging` /
  `.env.production`.
- Centralized config service in `frontend/src/config/`: `env.ts` (the only file
  that reads `import.meta.env`, validated with Zod, fail-fast), plus
  `api.config.ts` (all URLs — API/auth/upload/WebSocket/health/version/future
  services), `features.config.ts` (feature flags), `ai.config.ts` (UI-facing
  provider), and `index.ts` exposing a single `config` object. No component
  reads env vars directly. **No secrets in the frontend.**

### Backend

- Env files: `.env.example`, `.env.local` / `.env` (git-ignored), and committed
  non-secret `.env.development` / `.env.staging` / `.env.production` using
  `${VAR}` placeholders for deploy-time secret injection.
- Centralized Pydantic Settings in `backend/app/core/settings/` composed of
  nested groups (`api`, `security`, `database`, `ai`, `storage`, `email`,
  `features`, `logging`) using the `GROUP__FIELD` convention; enums remove magic
  strings. `APP_ENVIRONMENT` selects the env file; process env always wins.
- Multi-provider ready with config-only switching: AI
  (Gemini/OpenAI/Azure OpenAI/Claude/Ollama), storage
  (Local/Network/Azure Blob/AWS S3/GCS), email (SMTP/Microsoft 365/Console).
  Database config covers primary/test/read-replica/backup.
- Security config: JWT + refresh expiry, session timeout, password policy, CORS,
  rate limiting, cookie flags, and hardening headers — all configurable.
- Configurable logging (console/JSON + optional rotating file). Feature-driven
  maintenance mode and security-headers middleware.
- **Fail-fast startup validation** (`validate_runtime`) aggregates all problems
  into one clear error (e.g. missing JWT secret / debug-on / missing provider
  creds in deployed environments). No secrets in source code.

### Documentation

Added `docs/CONFIGURATION_GUIDE.md`, `docs/ENVIRONMENT_VARIABLES.md` (every var
with purpose / example / required / default), and
`docs/DEPLOYMENT_CONFIGURATION.md`.

### Verification

- Backend — settings load (local), fail-fast on misconfigured production, valid
  production loads, `compileall` clean, `pytest` green, app factory boots with
  configured logging and routes.
- Frontend — `tsc` type-check clean, ESLint 0 errors, `vite build` succeeds.
- Boundary check — no `import.meta.env` outside `config/env.ts`; no `os.getenv`
  outside settings env-file selection.

---

## Next up — Sprint 9: Backend Foundation

Implement the FastAPI backend on top of the scaffold in `backend/`:

- Application settings, database session/engine, and base models.
- Authentication and the first feature endpoints under `app/api/v1/endpoints/`.
- Shared API contracts in `shared/` consumed by both frontend and backend.
- Wire the frontend to real endpoints (replacing mock data behind
  `VITE_ENABLE_MOCK_DATA`).
