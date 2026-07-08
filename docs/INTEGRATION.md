# IT Service Hub — Full-Stack Integration Guide

This document describes how the four layers of the platform are wired into one
working application, how to run the integrated stack, and how to evolve the
demo-time choices (offline AI, SQLite-vs-Postgres) toward production.

```
  React SPA  ──HTTP(JSON)──►  FastAPI  ──async SQLAlchemy──►  PostgreSQL (+pgvector)
  (Vite)                      (uvicorn)                        │
     ▲                            │                            ▼
     └──── TanStack Query ────────┘                  Enterprise AI Engine (RAG)
                                                     retrieve → grade → generate → cite
```

---

## 1. Runtime topology

| Layer | Tech | Dev port | Notes |
|-------|------|----------|-------|
| Frontend | React 19 + Vite 6 + TanStack Query | 5173 | SPA; talks only to the API |
| Backend | FastAPI + async SQLAlchemy 2 | 8000 | versioned at `/api/v1` |
| Database | PostgreSQL 16 + **pgvector** | 5433→5432 | vector store for RAG |
| AI Engine | in-process (langgraph + sentence-transformers) | — | offline by default |

The frontend never imports mock data for core content anymore — it calls the API
through a typed data-access layer (`frontend/src/api`). A few purely-decorative
affordances (search suggestion chips, showcase analytics charts with no backend
endpoint) intentionally remain seeded; these are labelled in code.

---

## 2. Quick start (local, native — fastest for a demo)

Prerequisites: Docker (for Postgres), Python 3.12 + [uv](https://docs.astral.sh/uv/),
Node 20+.

```bash
# 1) Postgres with pgvector (host port 5433 to avoid clashing with a local 5432)
docker run -d --name ish-postgres \
  -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=it_service_hub \
  -p 5433:5432 pgvector/pgvector:pg16

# 2) Backend
cd backend
uv venv .venv --python 3.12
uv pip install --python .venv -r requirements.txt
# .env already points at localhost:5433 and selects the OFFLINE AI provider.
./.venv/Scripts/alembic.exe upgrade head                       # migrations
SEED_ADMIN_EMAIL=admin@itservicehub.dev SEED_ADMIN_PASSWORD='Admin!2345Demo' \
  SEED_ADMIN_NAME='Maria Alvarez' ./.venv/Scripts/python.exe -m app.db.seed   # RBAC + admin
APP_ENVIRONMENT=local ./.venv/Scripts/python.exe -m uvicorn app.main:app --port 8000

# 3) Seed rich demo content via the live API (once the server is up)
./.venv/Scripts/python.exe scripts/seed_demo.py

# 4) Frontend
cd ../frontend
npm install
npm run dev            # http://localhost:5173
```

(On macOS/Linux use `.venv/bin/alembic`, `.venv/bin/python` instead of the
`.venv/Scripts/*.exe` paths.)

Open http://localhost:5173 and sign in with a demo account (below).

## 3. Quick start (Docker Compose — one command)

```bash
docker compose -f docker/docker-compose.yml up --build
# Backend auto-runs migrations + RBAC seed on start.
# Once healthy, seed demo content once:
docker compose -f docker/docker-compose.yml exec backend python scripts/seed_demo.py
# App is served behind nginx at http://localhost:8080
```

---

## 4. Demo accounts

Created by the RBAC seed (admin) and `scripts/seed_demo.py` (regular user):

| Role | Email | Password |
|------|-------|----------|
| Administrator | `admin@itservicehub.dev` | `Admin!2345Demo` |
| Employee | `priya.sharma@itservicehub.dev` | `User!2345Demo` |

The login screen also has one-click "Employee"/"Administrator" buttons (non-prod
builds) that fill these credentials.

---

## 5. How the integration works

### 5.1 Authentication & session
- `POST /api/v1/auth/login` returns a JWT **access token** (30 min) + an opaque
  **refresh token** (7 days). Both are held by `frontend/src/api/tokenStore.ts`
  (localStorage + in-memory mirror; cross-tab synced).
- Every request carries `Authorization: Bearer <access>`. On a 401 the client
  (`api/client.ts`) transparently calls `POST /auth/refresh` **once** (a single
  shared in-flight refresh) and retries; if refresh fails the session is cleared
  and the router bounces to `/login`.
- `AuthProvider` (`frontend/src/auth`) bootstraps by calling `GET /users/me`,
  exposing `user`, `hasPermission(code)`, `hasRole(code)`, and `isAdmin`.

### 5.2 Protected & role-based routes
- `ProtectedRoute` gates `/app/*` (any authenticated user).
- `RoleRoute role="admin"` gates `/admin/*`. The backend independently enforces
  every admin action via permission dependencies, so the UI guard is defense-in-
  depth, not the only check.

### 5.3 Data layer (TanStack Query)
- The backend wraps every response in `{ success, data, meta }`; the client
  unwraps to `data` automatically and raises a typed `ApiError` on the error
  envelope.
- Hooks live in `frontend/src/api/hooks` (one file per domain). They fetch wire
  shapes and map them to the app's camelCase domain types via
  `frontend/src/api/adapters.ts`, so page components are unchanged from mock days.
- Query keys are centralized in `api/queryKeys.ts`; mutations invalidate the
  relevant lists so the UI stays consistent. Defaults: 1-min stale time, retry
  once, no refetch-on-focus (tuned for an internal app).

### 5.4 Feature wiring summary
| Feature | Endpoint(s) | Frontend |
|---------|-------------|----------|
| Login / session | `/auth/login,refresh,logout`, `/users/me` | `AuthProvider`, `LoginPage` |
| Knowledge base | `/knowledge*` | `useArticles`, `useArticle`, view/helpful |
| Videos | `/videos*` | `useVideos`, `useVideo`, view |
| Newsletters | `/newsletters*` | `useNewsletters`, `useNewsletter` |
| Alerts | `/alerts*` | `useAlerts`, `useAlert` |
| Unified search | `/search`, `/search/history` | `useSearch`, `useSearchHistory` |
| AI Assistant | `/ai/ask` (+ conversation memory) | `useAskAi`, `AssistantView` |
| AI analytics (admin) | `/ai/analytics`, `/ai/reindex` | `useAiAnalytics`, `useReindex` |
| Bookmarks | `/bookmarks*` | `useBookmarks` (server-backed) |
| Activity | `/activity/me`, `/activity` | `useMyActivity`, `useRecordActivity` |
| Admin users | `/users*` | `useUsers`, create/update/delete |
| Analytics | `/analytics/summary`, `/analytics/events` | `useAnalyticsSummary`, `useEmitEvent` |

---

## 6. The Enterprise AI Engine — offline today, real LLM tomorrow

**Today (demo): fully offline, keyless.** `backend/.env` selects
`AI__PROVIDER="ollama"` with only a base URL and **no credentials**. Because no
local Ollama server is running and the provider factory currently implements only
Gemini, the factory (`app/services/ai/providers/factory.py`) logs a notice and
**degrades to the `OfflineExtractiveProvider`** — it answers strictly by
restating retrieved, cited context from the seeded corpus. Retrieval uses local
`sentence-transformers` embeddings + pgvector cosine search. Result: grounded,
cited, confidence-scored answers with **zero external calls or API keys** — fully
reproducible for a demo.

### Enabling a real LLM (future)

The provider is a single configuration switch. To use a real model:

1. **Gemini (implemented):** in `backend/.env` set
   ```env
   AI__PROVIDER="gemini"
   AI__GEMINI_API_KEY="<your key>"
   AI__GEMINI_MODEL="gemini-1.5-pro"
   ```
   Restart the backend. The factory now returns `GeminiProvider`; retrieval,
   grading, citation, and confidence all stay the same — only generation changes.

2. **OpenAI / Azure OpenAI / Claude / Ollama (extension points):** these enum
   values exist and pass config validation, but their adapter is not written yet
   — selecting one currently degrades to offline with a warning. To enable one,
   add its adapter class under `backend/app/services/ai/providers/` (mirror
   `gemini.py`, implementing the `LLMProvider` interface) and add a `case` for it
   in `factory.py::_build_provider`. Then set `AI__PROVIDER` + the matching
   `AI__<PROVIDER>_API_KEY`. No other layer changes — the retrieve→generate→cite
   pipeline and the entire frontend are provider-agnostic.

The frontend surfaces whichever provider answered via `AiAnswer.provider`
(shown as `offline` today).

> Note: with `FEATURES__ENABLE_AI=true`, startup validation requires the selected
> provider to have usable credentials. `ollama` satisfies this with just a base
> URL (no key), which is why it's the keyless demo default. Selecting `gemini`
> etc. requires the corresponding key or startup fails fast.

---

## 7. Configuration surface

- **Backend** — `backend/.env` (git-ignored) overrides `.env.local`. Key values:
  `DATABASE__URL`, `AI__PROVIDER` (+ credentials), `SECURITY__CORS_ORIGINS`,
  `SECURITY__JWT_SECRET_KEY`. See `.env.example` for the full documented set.
- **Frontend** — `frontend/.env.local` / `.env.development`. `VITE_API_BASE_URL`
  (default `http://localhost:8000/api`) is the only URL the SPA needs. All URLs
  are built from `src/config` — no hardcoded hosts in components.
- **Database choice** — the backend runs on Postgres (this guide) or SQLite
  (`DATABASE__URL="sqlite+aiosqlite:///./var/dev.db"`, used by the test suite);
  the AI retriever automatically uses numpy cosine instead of pgvector on SQLite.

---

## 8. Known demo-scoping notes

- Some admin analytics **charts** are still rendered from seed data — there is no
  backend endpoint for those specific rollups. The AI-analytics KPIs, popular /
  failed / low-confidence questions, and knowledge gaps ARE live
  (`/ai/analytics`), as is the live event summary (`/analytics/summary`).
- Per-user *directory* fields (department, team, engagement score) are not stored
  by the backend; the admin user list shows real identity/role/status and
  defaults the directory metadata (an SSO/HR sync would populate it).
- Bookmarks migrated from localStorage to the `/bookmarks` API; the `useBookmarks`
  hook kept its original interface so every call site works unchanged.
