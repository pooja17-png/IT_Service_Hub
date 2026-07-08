# Backend Module: Data layer (`app/models/`, `app/repositories/`, `app/schemas/`, `app/db/`)

Everything about persisting and shaping data: the ORM models (the schema), the
repositories (the only code that touches the ORM), the Pydantic schemas (the wire
contract), and the database plumbing (engine, session, mixins).

**Layering reminder:** only repositories touch the ORM/session; repositories never
`commit()` — the request-scoped session owns the transaction.

---

## 1. Database plumbing (`app/db/`)

### `base_class.py` — the declarative base and mixins

- **`Base(DeclarativeBase)`** — carries a shared `MetaData` with a deterministic
  **naming convention** (so Alembic generates stable constraint names) and an automatic
  `__tablename__` derived from `CamelCase` → `snake_case`.
- **`JSONColumn`** = `JSON().with_variant(JSONB(), "postgresql")` — JSONB on Postgres,
  generic JSON on SQLite. This portability trick lets the identical code run on Postgres
  (prod) and SQLite (tests/demo).
- **Composable mixins** (opt-in per model):

  | Mixin | Adds |
  |---|---|
  | `UUIDPrimaryKeyMixin` | `id: uuid.UUID` PK (`default=uuid.uuid4`) |
  | `TimestampMixin` | `created_at`, `updated_at` (server-defaulted; `updated_at` auto-updates) |
  | `SoftDeleteMixin` | nullable `deleted_at` + `is_deleted` property |
  | `ContentLifecycleMixin` | `status: ContentStatus`, `published_at`, `reviewed_at`, `version` + `is_published` |

- **`ContentStatus`** — the shared governance lifecycle: `DRAFT`, `PUBLISHED`,
  `ARCHIVED`. Only `PUBLISHED` content is surfaced to search and the AI.

### `session.py` — async engine + session

- `get_engine()` / `get_sessionmaker()` — lazy, `@lru_cache`d. SQLite gets a `StaticPool`
  (for in-memory tests); Postgres gets `pool_size`/`max_overflow`/`pool_pre_ping`.
- **`get_session()`** — the FastAPI dependency: yields a request-scoped `AsyncSession`,
  **commits on success, rolls back on exception, always closes**. This is the unit of
  work — the whole reason repositories don't commit.
- `dispose_engine()` — called on shutdown; disposes the pool.

### `seed.py` — idempotent RBAC bootstrap

Run with `python -m app.db.seed`. Creates:

- **Foundation permissions:** `user:read/create/update/delete`, `role:read`, `role:assign`,
  `audit:read`, `content:manage`, `feedback:moderate`, `analytics:read`.
- **Built-in roles:** `user` (no permissions) and `admin` (all foundation permissions),
  both `is_system=True`.
- **Bootstrap admin** — only when `SEED_ADMIN_EMAIL` + `SEED_ADMIN_PASSWORD` are set;
  a superuser with the `admin` role.

Re-running is always safe (existence-checked). Details in
[DATABASE_AND_MIGRATIONS.md](../modules/DATABASE_AND_MIGRATIONS.md).

---

## 2. Models (`app/models/`) — the schema

All models are registered in `models/__init__.py` so Alembic and `create_all` see the full
schema. A recurring design choice: **generic association by `(content_type, content_id)`**
(no per-type foreign key) is reused by `ContentVersion`, `Bookmark`, `Feedback`, audit
targets, and AI chunk provenance — so a new content type needs no new join tables.

### Identity & RBAC

| Model (table) | Key fields | Relationships |
|---|---|---|
| `User` (`user`) | `email` (unique), `full_name`, `hashed_password` (nullable for SSO), `status: UserStatus` (`ACTIVE/INACTIVE/SUSPENDED`), `external_id`, `is_superuser` | M2M `roles`. Props: `is_active`, `role_codes`, `permission_codes` (transitive), `has_role/has_permission` (superuser passes all) |
| `Role` (`role`) | `code` (unique), `name`, `description`, `is_system` | M2M `permissions`, M2M `users`. Prop `permission_codes` |
| `Permission` (`permission`) | `code` (unique, `resource:action`), `name`, `resource` | M2M `roles` |
| `associations.py` | `user_roles` (user_id, role_id) · `role_permissions` (role_id, permission_id) | Composite-PK join tables, `ondelete=CASCADE` |

### Auth session state

| Model (table) | Key fields | Notes |
|---|---|---|
| `RefreshToken` (`refresh_token`) | `user_id`, `token_hash` (SHA-256, unique — raw never stored), `expires_at`, `revoked_at?`, `replaced_by_id` (self-FK, rotation lineage), `user_agent?`, `ip_address?` | `is_valid(now)` = not revoked & not expired |
| `UserSession` (`user_session`) | `user_id`, `last_seen_at`, `expires_at`, `ended_at?`, `user_agent?`, `ip_address?` | Idle-timeout tracking |
| `AuditLog` (`audit_log`) | `action: AuditAction`, `outcome: AuditOutcome`, `actor_id?`, `actor_label?`, `target_type?`, `target_id?`, `ip_address?`, `user_agent?`, `request_id?`, `metadata_` (JSON) | **Append-only** by policy. `AuditAction` covers auth, user/role, content, taxonomy, feedback, and `ai.request` events |

### Taxonomy & versioning

| Model (table) | Key fields | Notes |
|---|---|---|
| `Category` (`category`) | `slug` (unique), `name`, `description?` | Single-select bucket per content item |
| `Tag` (`tag`) | `slug` (unique), `name` | Free-form M2M vocabulary |
| `ContentVersion` (`content_version`) | `content_type`, `content_id`, `version`, `status`, `author_id?`, `author_label?`, `change_summary?`, `snapshot` (JSON) | Append-only generic snapshot store — the version history for every content type |

### Governed content types

All four use `UUIDPrimaryKeyMixin + TimestampMixin + SoftDeleteMixin + ContentLifecycleMixin`,
plus `owner_id` and `category_id` (both FK `SET NULL`), a `category` relationship, and a
tags M2M.

| Model (table) | Distinct fields |
|---|---|
| `KnowledgeArticle` (`knowledge_article`) | `title`, `summary`, `body`, `reading_time_minutes`, `view_count`, `helpful_count` |
| `TrainingVideo` (`training_video`) | `title`, `summary`, `source_key?`/`source_url?`, `thumbnail_url?`, `duration_seconds`, `difficulty: VideoDifficulty` (`BEGINNER/INTERMEDIATE/ADVANCED`), `instructor?`, `view_count`, plus a `transcript` of `TranscriptSegment` children (each `start_seconds` + `text`, individually searchable) |
| `Newsletter` (`newsletter`) | `title`, `summary`, `body`, `issue_number?`, `topics` (JSON list), `read_time_minutes`, `cover_url?`, `publish_date?` (can be scheduled/future) |
| `ITAlert` (`it_alert`) | `title`, `summary`, `body`, `severity: AlertSeverity` (`INFO/WARNING/CRITICAL`), `kind: AlertKind` (`INCIDENT/MAINTENANCE/CHANGE/ANNOUNCEMENT`), `op_status: AlertOpStatus`, `audience?`, `affected_systems` (JSON), `maintenance_window?`, `active_from?`/`active_until?` |

### Engagement & telemetry

| Model (table) | Key fields | Notes |
|---|---|---|
| `Bookmark` (`bookmark`) | `user_id`, `content_type`, `content_id`, `title?` | Unique `(user_id, content_type, content_id)`; soft-delete tombstone revived on re-bookmark |
| `SearchHistory` (`search_history`) | `user_id`, `query`, `scope?`, `result_count`, `had_results` | `had_results=false` is a knowledge-gap signal |
| `Feedback` (`feedback`) | `user_id?`, `content_type`, `content_id`, `rating: FeedbackRating` (`HELPFUL/NOT_HELPFUL`), `comment?`, `resolved` | Triage queue for moderators |
| `UserActivity` (`user_activity`) | `user_id`, `activity_type: ActivityType`, `target_type?`, `target_id?`, `label?`, `context?` (JSON) | Per-user timeline |
| `AnalyticsEvent` (`analytics_event`) | `name`, `actor_id?`, `target_type?`, `target_id?`, `session_id?`, `properties?` (JSON) | Schema-light raw telemetry |

### AI engine tables

Covered in depth in [AI_ENGINE.md](../modules/AI_ENGINE.md): `AIDocumentChunk` (the vector
store — `embedding` is a pgvector `vector(384)` on Postgres, JSON array elsewhere),
`AIConversation`, `AIMessage`, `AIQueryLog`.

---

## 3. Repositories (`app/repositories/`) — the data-access layer

### The base pattern (`base.py`)

`BaseRepository[ModelT]` gives every model generic CRUD plus a **whitelist-driven list
contract**. Each concrete repository overrides class attributes to declare what's allowed:

```python
class KnowledgeArticleRepository(BaseRepository[KnowledgeArticle]):
    searchable_fields = ("title", "summary", "body")
    filterable_fields = ("status", "category_id", "owner_id")
    sortable_fields = ("created_at", "view_count", "helpful_count", "published_at")
```

- **Reads:** `get`, `get_by(**filters)`, `list`, `count`.
- **`paginate(query, *, extra_filters, include_deleted) -> (items, total)`** — the single
  list primitive. `extra_filters` injects domain conditions (e.g. `status == PUBLISHED`);
  search is OR-ed `ILIKE` over `searchable_fields`; filters and sorts are **whitelist-only**
  — an unknown key is ignored rather than executed. This is a deliberate injection-safety
  and stability guarantee.
- **Writes:** `add`, `update`, `delete` (soft-delete if the model supports it, else hard),
  `restore`. **No commits.**
- `_base_select` auto-filters `deleted_at IS NULL` for soft-deletable models.

### `query.py` — the query object

`ListQuery` (a dataclass: `offset`, `limit`, `search?`, `sort_by?`, `sort_direction`,
`filters`) is what the API's `ListParams.to_query()` produces and repositories consume.
`with_filters(**extra)` lets a service layer in scope (e.g. force `user_id=<caller>`).

### Specialized queries worth knowing

| Repository | Beyond CRUD |
|---|---|
| `UserRepository` | `get_by_email` (case-insensitive), `email_exists` |
| `RoleRepository` / `PermissionRepository` | `get_by_code(s)` |
| `RefreshTokenRepository` | `get_by_hash`, `revoke`, `revoke_all_for_user` |
| `UserSessionRepository` | `end_session`, `end_all_for_user` |
| `AuditLogRepository` | `record(entry)` (append-only; no update/delete) |
| `ContentVersionRepository` | `list_for(type, id)` (newest first), `get_version(...)` |
| `Category/TagRepository` | `get_by_slug(s)`, `slug_exists` |
| `TrainingVideoRepository` | **`search_transcripts(term, limit)`** — search inside published videos |
| `BookmarkRepository` | `find` (live), `find_any` (incl. tombstone, for revive) |
| `AnalyticsEventRepository` | `count_by_name()` — grouped rollup |
| `AIDocumentChunkRepository` | vector `search(...)` (pgvector or numpy), `replace_source`, `total_chunks` — see [AI_ENGINE.md](../modules/AI_ENGINE.md) |
| `AIQueryLogRepository` | analytics rollups (`popular/failed/low_confidence_questions`, `knowledge_gaps`, `summary_stats`) |

---

## 4. Schemas (`app/schemas/`) — the wire contract

Pydantic v2 models. All extend `AppModel` (`from_attributes=True`, strips whitespace), so
they can be built straight from ORM objects. Requests and responses are split
deliberately — e.g. `UserRead` **never** includes the password hash.

### `common.py` — the envelope & pagination (used everywhere)

| Schema | Purpose |
|---|---|
| `Envelope[DataT]` | `{success: true, data, meta}` — the success envelope every endpoint returns |
| `ErrorResponse` / `ErrorBody` / `ErrorDetail` | `{success: false, error: {code, message, details[]}, meta}` — emitted by the global handlers |
| `ResponseMeta` | `{request_id?, timestamp}` |
| `PageParams` | `page` (≥1), `page_size` (1–100); `offset`/`limit` |
| `ListParams` | adds `search?`, `sort?`, `order`; `to_query(**filters) -> ListQuery` |
| `Page[DataT]` | `{items, total, page, page_size}` (+ `pages`); `build(items, total, params)` |
| `MessageResponse` | `{message}` (for delete/logout responses) |

### Domain schemas (one file per area)

| File | Key models |
|---|---|
| `auth.py` | `LoginRequest`, `RefreshRequest`, `LogoutRequest`, `TokenPair` (access + refresh + `expires_in`), `TokenClaims` |
| `user.py` | `UserCreate`, `UserRead` (with `roles`), `UserUpdate`, `CurrentUser` (flattened, role/permission **code lists**) |
| `rbac.py` | `PermissionRead`, `RoleRead` |
| `audit.py` | `AuditLogRead` (read-only; `metadata` aliases the `metadata_` column) |
| `taxonomy.py` | `CategoryCreate/Update/Read` (slug pattern `^[a-z0-9-]+$`), `TagCreate/Read` |
| `content.py` | `ContentVersionRead`, `ChangeNote` (publish/edit note), `LifecycleState` — shared by all content types |
| `knowledge.py` | `ArticleCreate/Update/Read/Summary` (`Summary` omits the body for lists) |
| `video.py` | `VideoCreate/Update/Read/Summary`, `TranscriptSegmentIn/Read` |
| `newsletter.py` | `NewsletterCreate/Update/Read/Summary` |
| `alert.py` | `AlertCreate/Update/Read/Summary` |
| `engagement.py` | `BookmarkCreate/Read`, `SearchHistoryRead`, `FeedbackCreate/Read`, `ActivityCreate/Read`, `AnalyticsEventCreate/Read`, `AnalyticsCount`. Closed `CONTENT_TYPES = ("article","video","newsletter","alert")` |
| `search.py` | `SearchHit` (homogeneous cross-type projection with `score`/`highlight`), `SearchResults` |
| `ai.py` | `AskRequest`, `AIAnswer`, `AIConversationRead`, admin `ReindexResult` / `AIAnalyticsOverview` — see [AI_ENGINE.md](../modules/AI_ENGINE.md) |

---

## Related

- [BACKEND_SERVICES.md](../modules/BACKEND_SERVICES.md) — the services that orchestrate these repositories
- [BACKEND_API.md](../modules/BACKEND_API.md) — how schemas map to routes
- [DATABASE_AND_MIGRATIONS.md](../modules/DATABASE_AND_MIGRATIONS.md) — turning models into a live schema
