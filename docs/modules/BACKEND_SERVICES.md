# Backend Module: Services (`app/services/`)

The business-logic layer. Services orchestrate repositories, enforce rules, write audit
and engagement records, and raise typed errors. They are **transaction-agnostic** (they
receive an `AsyncSession` and never own commits, except deliberately for
audit/security rows) and **framework-free** (no FastAPI imports).

> The AI services (`services/ai/`) are large enough to have their own guide:
> [AI_ENGINE.md](../modules/AI_ENGINE.md). The storage abstraction (`services/storage/`)
> is documented at the end of this file.

**Directory (non-AI)**

```
app/services/
├── auth_service.py            # login/logout/refresh + rotation + reuse detection
├── authorization_service.py   # RBAC decision point (the single source of truth)
├── audit_service.py           # the only writer of the audit trail
├── user_service.py            # user administration
├── content_base.py            # ContentService[ModelT] — generic content governance engine
├── knowledge_service.py       # subclass: articles
├── video_service.py           # subclass: training videos (+ transcript, source upload)
├── newsletter_service.py      # subclass: newsletters
├── alert_service.py           # subclass: IT alerts
├── taxonomy_service.py        # categories & tags
├── bookmark_service.py        # user bookmarks
├── feedback_service.py        # feedback submit/triage/resolve
├── tracking_service.py        # user activity + analytics events
├── search_service.py          # unified cross-content search
└── storage/                   # pluggable file storage (see below)
```

---

## 1. Authentication & authorization

### `AuthService`

Owns the session lifecycle. Composes `UserRepository`, `RefreshTokenRepository`,
`UserSessionRepository`, and `AuditService`.

- **`authenticate(email, password) -> TokenPair`** — looks up by email; returns a
  **uniform** `InvalidCredentialsError` whether the user is unknown *or* the password is
  wrong (no account enumeration). Rejects inactive users. On success, issues a token pair,
  opens a session, and audits `login.succeeded`. Failure paths audit `login.failed` and
  **commit the audit row explicitly** so it survives the request rollback.
- **`refresh(raw_refresh_token) -> TokenPair`** — hashes the presented token and loads the
  row:
  - Unknown hash → `TokenInvalidError`.
  - **Already-revoked hash → reuse attack:** revoke *all* the user's refresh tokens, audit
    `token.reuse_detected`, commit, and reject.
  - Valid → **rotate**: issue a new pair, revoke the old row linking `replaced_by_id`, audit
    `token.refreshed`.
- **`logout(user, raw_refresh_token?)`** — revoke the presented token (or all of them), end
  all sessions, audit `logout`.
- Helpers: `_issue_token_pair` (mints the access JWT with **sorted role/permission codes
  embedded**, and an opaque refresh whose hash is stored with UA/IP), `_open_session`.

### `AuthorizationService`

The **single source of truth** for access decisions — static methods over an eager-loaded
`User`. `has_permission / has_any_permission / has_all_permissions / has_role` (a superuser
passes all), and `require_permission / require_role` (raise `PermissionDeniedError`). The
API's `require_permission(...)` guards delegate here (see
[BACKEND_API.md](../modules/BACKEND_API.md)).

### `AuditService`

The **only** entry point that writes the audit trail. `log(action, *, outcome, actor_id,
actor_label, target_type, target_id, metadata)` auto-enriches each entry with the request
id / IP / user-agent from the request ContextVars. `list_entries(query)` is the read side
(behind `audit:read`).

---

## 2. User administration

### `UserService`

Composes `UserRepository`, `RoleRepository`, `AuditService`.

- `get_by_id` / `get_by_id_or_none` / `get_by_email`.
- `create_user` — checks email uniqueness, runs `validate_password_policy`, hashes the
  password, resolves role codes, audits `user.created`.
- `list_users`, `update_user` (profile/status/roles; audits `role.changed` + `user.updated`),
  `delete_user` (soft-delete; audits `user.deleted`).
- `_resolve_roles` validates that every requested role code exists.

---

## 3. Content governance — the generic engine

### `ContentService[ModelT]` (`content_base.py`)

This is the heart of the content system. All four content types (articles, videos,
newsletters, alerts) subclass it, which is why their API surfaces are identical. It
composes `ContentVersionRepository`, `CategoryRepository`, `TagRepository`, `AuditService`.

- **Reads:** `get` (404 if missing), `list(query, published_only)` — injects the
  `status == PUBLISHED` filter for the public browse endpoints.
- **Taxonomy:** `_resolve_category` (validates existence), `_resolve_tags` (maps slugs to
  `Tag`s, **auto-creating unknown slugs**).
- **Versioning:** every create/update/publish/archive writes a `ContentVersion` snapshot;
  `version_history(id)` reads them back. Subclasses provide `_snapshot(entity)`.
- **Lifecycle transitions** (each writes a version + an audit event):
  - `_finalize_create` → save as DRAFT, snapshot v1, audit `content.created`.
  - `_finalize_update` → bump `version`, stamp `reviewed_at`, snapshot, audit `content.updated`.
  - `publish` → status `PUBLISHED`, stamp `published_at` on first publish, audit
    `content.published`, **sync the AI index**.
  - `archive` → audit `content.archived`, sync AI index.
  - `to_draft` → unpublish, sync AI index.
  - `delete` → soft-delete, audit `content.deleted`, sync AI index.
- **`_sync_ai_index(entity_id)`** — best-effort, gated by `settings.features.enable_ai`;
  lazily imports `IngestionService`; **never fails the content operation** if indexing
  errors. This is what keeps the vector store in step with publish/unpublish.

### The four content subclasses

| Service | `content_type` | Extras |
|---|---|---|
| `KnowledgeService` | `article` | `register_view` (view_count++), `mark_helpful` (helpful_count++) |
| `VideoService` | `video` | builds `TranscriptSegment` children; `attach_source(key, url)`; `register_view` |
| `NewsletterService` | `newsletter` | `_assert_issue_unique` (conflict on duplicate issue number); `register_read` |
| `AlertService` | `alert` | `_validate_window` (active_until ≥ active_from) |

### `TaxonomyService`

Category/Tag CRUD with audit: `list_categories`, `get_category`, `create_category` (slug
uniqueness → `category.created`), `update_category`, `delete_category`; plus `list_tags`,
`create_tag`, `delete_tag`.

---

## 4. Engagement & telemetry

### `TrackingService`

The engagement mirror of `AuditService` — but it writes to **two** stores at once:

- `record_activity(...)` — writes a `UserActivity` row *and*, by default, emits a matching
  `activity.<type>` `AnalyticsEvent`.
- `record_event(...)` — a raw analytics event (session id defaults to the request id).
- `list_activity` (user-scoped), `list_events` (admin), `event_rollup` (count-by-name for
  the analytics summary).

### `BookmarkService`

Composes `BookmarkRepository` + `TrackingService`. `list_for_user` (scoped by user id),
`create` (conflict if already bookmarked; **revives a soft-deleted tombstone** to respect
the unique constraint; records a `BOOKMARK` activity), `delete` (own-only; returns 404 for
someone else's bookmark to avoid leaking existence).

### `FeedbackService`

`submit` (records feedback + a FEEDBACK activity + a `feedback.submitted` audit), `list`
(admin triage), `resolve` (audits `feedback.resolved`).

---

## 5. Search

### `SearchService`

Unified search across the **published** corpus, built as a two-stage
candidate-retrieval → ranking pipeline that is explicitly designed to be swapped for a
semantic backend later. Composes the four content repositories, `SearchHistoryRepository`,
and `TrackingService`.

- `_candidates(query, scope)` — per-type `paginate` filtered to `PUBLISHED` (capped per
  type), **plus transcript search** across published videos (so results can point *inside*
  a video with a `[Ns] …` highlight).
- `_rank(query, title, summary)` — a transparent lexical score in `[0,1]` (exact title 1.0,
  title-contains 0.7, summary-contains 0.3, plus a token-overlap bonus).
- `search(query, scope, user)` — ranks, de-dupes by `type:id` keeping the highest score,
  records the search (history + SEARCH activity) when a user is present, and returns
  `SearchResults(mode="lexical")`.
- `history_for_user` returns the caller's search history.

---

## 6. File storage (`app/services/storage/`)

A provider pattern: app code depends only on a protocol + a policy service, never a
concrete backend. The active backend is chosen by `settings.storage.provider`.

- **`base.py`** — `StorageBackend` protocol (`put`, `get`, `delete`, `url_for`) and
  `StoredFile` (`key`, `filename`, `content_type`, `size`, `url` — returned to callers to
  persist on the owning row).
- **`local.py`** — `LocalStorageBackend` (default; dev/on-prem). Stores under a resolved
  root, **guards against path traversal**, and produces URLs like
  `{public_base_url}/files/{key}` (served by the `/files` static mount in `main.py`).
- **`service.py`** — `StorageService`, the **policy layer** over any backend. Enforces a
  50 MB size cap and a content-type allow-list (pdf, common images, text/markdown, vtt,
  mp4, webm), and generates safe keys (`{namespace}/{uuid}-{sanitized-name}`). `save(...)`
  → `StoredFile`; `load(key)`; `remove(key)`. `get_storage_service()` is a process-wide
  singleton. Cloud providers (`azure-blob`, `aws-s3`, `gcs`) are declared extension points
  that raise `NotImplementedError` at startup until implemented — failing loudly rather
  than silently.

The content endpoints (`/knowledge/{id}/attachments`, `/videos/{id}/source`,
`/newsletters/{id}/cover`) call `StorageService.save(...)` and persist the returned
`StoredFile` key/url on the content row.

---

## Cross-cutting patterns

- **Transaction ownership** — services do not commit on the happy path (the session does).
  They commit explicitly *only* when an audit/security record must survive a subsequent
  raised error (login failure, token-reuse detection).
- **Generic-by-(content_type, content_id)** — versioning, bookmarks, feedback, and audit
  targets all key off `(content_type, content_id)`, so adding a content type needs no new
  tables.
- **Best-effort side-effects** — AI indexing and analytics emission never block or fail the
  primary operation.

---

## Related

- [BACKEND_CORE.md](../modules/BACKEND_CORE.md) — the token/password/audit primitives services use
- [BACKEND_DATA.md](../modules/BACKEND_DATA.md) — the repositories and models services orchestrate
- [AI_ENGINE.md](../modules/AI_ENGINE.md) — the `services/ai/` package
