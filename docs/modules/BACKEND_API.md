# Backend Module: API layer (`app/api/`)

The HTTP boundary. This layer does three things and nothing more: **wire dependencies**
(dependency injection), **enforce authentication/authorization** (guards), and **route**
requests to services. Endpoints are thin adapters — they translate schemas and delegate;
they contain no business logic and never touch the ORM.

**Directory**

```
app/api/
├── deps.py              # dependency injection: session, services, current user, RBAC guards
└── v1/
    ├── router.py        # aggregates every endpoint router under /api/v1
    └── endpoints/       # one module per feature: auth, users, knowledge, videos, …
```

---

## 1. Dependency injection (`deps.py`)

FastAPI's `Depends` is used as a composition root. Endpoints declare the *type* they need;
`deps.py` knows how to build it.

- **`SessionDep`** — a request-scoped `AsyncSession` (`Depends(get_session)`). The session
  commits on success and rolls back on exception; the request is the unit of work.
- **Per-service providers** — each service has an `Annotated` alias that wraps
  `SessionDep`, so an endpoint just writes `svc: KnowledgeServiceDep` and receives a
  fully constructed service. Endpoints **never** instantiate a repository.

  Available: `AuthServiceDep`, `AuditServiceDep`, `UserServiceDep`, `TaxonomyServiceDep`,
  `KnowledgeServiceDep`, `VideoServiceDep`, `NewsletterServiceDep`, `AlertServiceDep`,
  `BookmarkServiceDep`, `FeedbackServiceDep`, `TrackingServiceDep`, `SearchServiceDep`,
  `AIServiceDep`, `IngestionServiceDep`, `AIAnalyticsServiceDep`.

### Authentication

- **`CurrentUserDep`** (`get_current_user`) — decodes and validates the **access** JWT,
  parses `sub` as a UUID, loads the user, and requires `user.is_active`. Any failure
  raises `TokenInvalidError` (uniform 401 envelope). Uses `HTTPBearer(auto_error=False)`
  so a missing header produces the app's own error, not FastAPI's default.
- **`CurrentUserOptionalDep`** (`get_current_user_optional`) — same, but returns `None`
  on a missing/invalid token instead of raising. Used by endpoints that serve both signed-in
  and anonymous callers (`/search`, `/ai/ask`).

### Authorization guards (RBAC)

Dependency factories that enforce access:

- **`require_permission(code)`** — raises `PermissionDeniedError` unless the user holds the
  permission. Attach as `dependencies=[Depends(require_permission("content:manage"))]`.
- **`require_role(code)`** — same for a role.
- **`require_superuser`** — requires `user.is_superuser`.

---

## 2. How RBAC decides

The decision point is `AuthorizationService`
(see [BACKEND_SERVICES.md](../modules/BACKEND_SERVICES.md)); it operates in-memory on the
eager-loaded `User`:

- A user's **permissions** are the union of the permissions of all its **roles**
  (permissions are attached to roles, roles to users).
- `has_permission(code)` / `has_role(code)` — a **superuser implicitly passes every
  check**.

Because the access token embeds the role and permission codes, most checks never hit the
database. The permission codes used across the API:

| Permission | Grants |
|---|---|
| `user:read` / `user:create` / `user:update` / `user:delete` | User administration |
| `content:manage` | Create/edit/publish/archive/delete all content types + uploads |
| `analytics:read` | Read analytics + AI analytics |
| `feedback:moderate` | Triage and resolve feedback |
| `audit:read` | Read the audit trail |

The baseline `admin` role holds all of these; the `user` role holds none (see the RBAC
seed in [DATABASE_AND_MIGRATIONS.md](../modules/DATABASE_AND_MIGRATIONS.md)).

---

## 3. Authentication flow: JWT + refresh rotation

The auth endpoints delegate to `AuthService`. The security model:

- **Login** → returns an **access token** (short-lived JWT, default 30 min, with roles +
  permissions embedded) and a **refresh token** (opaque, default 7 days, only its SHA-256
  hash stored).
- **Refresh** → the client presents the raw refresh token; the server looks it up by hash,
  **rotates** it (issues a fresh pair, revokes the old one, linking `replaced_by_id`), and
  returns the new pair.
- **Reuse detection** → if a refresh token that was *already revoked* is presented again,
  every one of that user's refresh tokens is revoked, a `token.reuse_detected` audit event
  is written (and committed so it survives the request rollback), and the request is
  rejected. This defeats stolen-token replay.
- **Logout** → revokes the presented refresh token (or all of them) and ends sessions.

Detailed method-level behavior is in
[BACKEND_SERVICES.md](../modules/BACKEND_SERVICES.md) §AuthService.

---

## 4. Router aggregation (`v1/router.py`)

`api_router` mounts every feature router; the whole thing is included under
`settings.api.v1_prefix` (`/api/v1`) in `main.py`.

| Router | Prefix | Tag |
|---|---|---|
| health | `/health` | health |
| auth | `/auth` | auth |
| users | `/users` | users |
| categories | `/taxonomy` | taxonomy |
| knowledge | `/knowledge` | knowledge |
| videos | `/videos` | videos |
| newsletters | `/newsletters` | newsletters |
| alerts | `/alerts` | alerts |
| ai | `/ai` | ai |
| search | `/search` | search |
| bookmarks | `/bookmarks` | bookmarks |
| feedback | `/feedback` | feedback |
| activity | (carries `/activity/*` and `/analytics/*`) | analytics |
| metrics | `/metrics` | observability |
| audit | `/audit` | audit |

Outside the v1 router (in `main.py`): top-level `GET /health`, `GET /api/v1/version`,
OpenAPI at `/api/v1/openapi.json`, Swagger `/api/v1/docs`, ReDoc `/api/v1/redoc`, and the
`/files` static mount for local storage.

---

## 5. Full route inventory

All paths are prefixed with `/api/v1`. **Auth legend:** `Anon` = no auth · `Auth` = valid
access token · `Auth?` = optional (works signed-in or anonymous) · `Perm:x` = requires
permission `x`.

### Health (`/health`)

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/health/live` | Anon | Liveness |
| GET | `/health/ready` | Anon | Readiness (runs `SELECT 1`; reports `degraded` if the DB is down, never errors) |

### Auth (`/auth`)

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/auth/login` | Anon | `LoginRequest` → access + refresh token pair |
| POST | `/auth/refresh` | Anon | Rotate a refresh token → fresh pair |
| POST | `/auth/logout` | Auth | Revoke refresh token(s) + end sessions |

### Users (`/users`)

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/users/me` | Auth | Current user's profile, roles, permissions |
| GET | `/users` | Perm:`user:read` | Paginated list; `?status=` filter |
| GET | `/users/{user_id}` | Perm:`user:read` | One user |
| POST | `/users` | Perm:`user:create` | Create (201) |
| PATCH | `/users/{user_id}` | Perm:`user:update` | Update profile/status/roles |
| DELETE | `/users/{user_id}` | Perm:`user:delete` | Soft-delete (deactivate) |

### Taxonomy (`/taxonomy`)

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/taxonomy/categories` | Auth | List categories |
| POST | `/taxonomy/categories` | Perm:`content:manage` | Create (201) |
| PATCH | `/taxonomy/categories/{id}` | Perm:`content:manage` | Update |
| DELETE | `/taxonomy/categories/{id}` | Perm:`content:manage` | Delete |
| GET | `/taxonomy/tags` | Auth | List tags |
| POST | `/taxonomy/tags` | Perm:`content:manage` | Create (201) |
| DELETE | `/taxonomy/tags/{id}` | Perm:`content:manage` | Delete |

### Content modules — Knowledge / Videos / Newsletters / Alerts

The four content types share an **identical lifecycle surface**. Substitute the base
path (`/knowledge`, `/videos`, `/newsletters`, `/alerts`) and the id name:

| Method | Path pattern | Auth | Description |
|---|---|---|---|
| GET | `/{base}` | Auth | Browse **published** only (paginated, searchable, filterable) |
| GET | `/{base}/{id}` | Auth | One published item |
| GET | `/{base}/manage/all` | Perm:`content:manage` | List **all** lifecycle states |
| POST | `/{base}` | Perm:`content:manage` | Create draft (201) |
| PATCH | `/{base}/{id}` | Perm:`content:manage` | Update (bumps version) |
| DELETE | `/{base}/{id}` | Perm:`content:manage` | Soft-delete |
| POST | `/{base}/{id}/publish` | Perm:`content:manage` | Publish (body `ChangeNote`) |
| POST | `/{base}/{id}/archive` | Perm:`content:manage` | Archive (body `ChangeNote`) |
| POST | `/{base}/{id}/draft` | Perm:`content:manage` | Return to draft |
| GET | `/{base}/{id}/versions` | Perm:`content:manage` | Version history |

Module-specific extras:

- **Knowledge:** `POST /knowledge/{id}/view` (Auth, view counter),
  `POST /knowledge/{id}/helpful` (Auth, helpful counter),
  `POST /knowledge/{id}/attachments` (Perm:`content:manage`, multipart upload).
  Browse supports `?search=&sort=&order=&category_id=`.
- **Videos:** `POST /videos/{id}/view` (Auth),
  `POST /videos/{id}/source` (Perm:`content:manage`, multipart video upload).
  Browse supports `?category_id=&difficulty=`.
- **Newsletters:** `POST /newsletters/{id}/cover` (Perm:`content:manage`, cover image).
  Browse supports `?category_id=`.
- **Alerts:** severity-ranked browse with `?severity=&kind=&category_id=`; manage list adds
  `?status=&severity=`.

### AI (`/ai`)

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/ai/ask` | Auth? | Ask a grounded question → `AIAnswer` |
| GET | `/ai/conversations/{id}` | Auth? | Replay a conversation (404 if missing) |
| POST | `/ai/reindex` | Perm:`content:manage` | Rebuild the vector store |
| GET | `/ai/analytics` | Perm:`analytics:read` | AI usage dashboard |

See [AI_ENGINE.md](../modules/AI_ENGINE.md) for request/response shapes.

### Search (`/search`)

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/search` | Auth? | `?q=` (1–200), `?scope=article\|video\|newsletter\|alert` → results (records history if signed in) |
| GET | `/search/history` | Auth | The caller's own search history |

### Bookmarks (`/bookmarks`) — all self-scoped

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/bookmarks` | Auth | The caller's bookmarks |
| POST | `/bookmarks` | Auth | Add a bookmark (201) |
| DELETE | `/bookmarks/{id}` | Auth | Remove a bookmark |

### Feedback (`/feedback`)

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/feedback` | Auth | Submit feedback (201) |
| GET | `/feedback` | Perm:`feedback:moderate` | Triage list; `?content_type=&rating=&resolved=` |
| POST | `/feedback/{id}/resolve` | Perm:`feedback:moderate` | Mark resolved |

### Activity & Analytics (no extra prefix)

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/activity/me` | Auth | The caller's activity timeline; `?activity_type=` |
| POST | `/activity` | Auth | Record a client activity (201) |
| POST | `/analytics/events` | Auth | Ingest a raw analytics event (201) |
| GET | `/analytics/events` | Perm:`analytics:read` | List events; `?name=` |
| GET | `/analytics/summary` | Perm:`analytics:read` | Rollup counts by event name |

### Metrics (`/metrics`) & Audit (`/audit`)

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/metrics` | Anon | Prometheus text, or JSON with `?format=json` / `Accept: application/json`. 404 if metrics disabled. No PII |
| GET | `/audit` | Perm:`audit:read` | Read-only audit trail; `?action=&outcome=&actor_id=&target_type=` |

---

## 6. Shared endpoint conventions

- **Pagination/filtering:** list endpoints inject `ListParamsDep` (`page`, `page_size` ≤100,
  `search`, `sort`, `order` ∈ {asc,desc}) and call `params.to_query(**exact_filters)` to
  build a repository `ListQuery`. Responses are wrapped by `Page.build(...)`.
- **Errors bubble:** endpoints don't try/except — typed `AppError`s raised by services
  reach the global handlers and become the standard envelope. (The only exceptions are the
  auth-refresh missing-token guard and the AI conversation 404 mapping.)
- **Uniform content surface:** the knowledge/videos/newsletters/alerts endpoints are
  near-identical because they delegate to services subclassed from a single generic
  `ContentService` (see [BACKEND_SERVICES.md](../modules/BACKEND_SERVICES.md)).

---

## Related

- [BACKEND_CORE.md](../modules/BACKEND_CORE.md) — the DI'd session, guards' error types, token decoding
- [BACKEND_SERVICES.md](../modules/BACKEND_SERVICES.md) — what each injected service does
- [BACKEND_DATA.md](../modules/BACKEND_DATA.md) — the schemas these endpoints accept/return
