# Database & Migrations

How the schema is defined, how it becomes a live database, and every command for managing
it. This complements [BACKEND_DATA.md](../modules/BACKEND_DATA.md) (which documents the
models themselves).

---

## 1. Databases in play

The same code runs on two backends thanks to portability shims in the models:

| Backend | Used for | How it's selected |
|---|---|---|
| **PostgreSQL 16 + pgvector** | Production, Docker stack | `DATABASE__URL=postgresql+asyncpg://…` |
| **SQLite** (`aiosqlite`) | Tests, laptop demo, quick local dev | `DATABASE__URL=sqlite+aiosqlite:///./var/dev.db` |

The portability comes from two column variants (see [BACKEND_DATA.md](../modules/BACKEND_DATA.md)):
`JSONColumn` (JSONB on Postgres, JSON elsewhere) and `EmbeddingColumn` (pgvector
`vector(384)` on Postgres, JSON float array elsewhere).

> Migrations create the pgvector extension **only on Postgres**, so the identical migration
> chain also runs on SQLite.

---

## 2. Schema conventions

- **Declarative base** — `app/db/base_class.py` defines `Base` with a shared `MetaData` that
  carries a deterministic **naming convention**, so Alembic autogenerates stable constraint
  names (`ix_…`, `uq_…`, `fk_…`, `pk_…`, `ck_…`) and diffs stay clean.
- **Table names** — auto-derived from `CamelCase` class → `snake_case` table (with a couple
  of explicit overrides, e.g. `ITAlert` → `it_alert`).
- **Mixins** compose per model: `UUIDPrimaryKeyMixin`, `TimestampMixin`, `SoftDeleteMixin`,
  `ContentLifecycleMixin`.
- **Model registration** — every model is imported in `app/models/__init__.py`, so Alembic's
  autogenerate and `Base.metadata` see the full schema.

---

## 3. Alembic setup

```
backend/
├── alembic.ini          # config; NO DB URL here (read from settings at runtime), UTC, timestamped filenames
└── alembic/
    ├── env.py           # async migration environment
    ├── script.py.mako   # migration template
    └── versions/        # the migration chain
```

- **`alembic.ini`** — sets `script_location`, UTC timezone, and a timestamped
  `file_template`. It intentionally contains **no database URL** — secrets never live in the
  file.
- **`alembic/env.py`** — imports `settings` and `Base`, injects
  `settings.database.url` as the DSN at runtime, sets `target_metadata = Base.metadata`, and
  uses an async engine (`compare_type=True`, `render_as_batch=True` so ALTERs are safe on
  SQLite).

Because the DSN comes from `settings`, **which database Alembic touches is controlled by your
`.env` / `APP_ENVIRONMENT`**, exactly like the app.

---

## 4. The migration chain

Three linear migrations build the whole schema:

| Revision file | Creates |
|---|---|
| `0001_initial_foundation.py` | Identity & RBAC & auth: `user`, `role`, `permission`, `user_roles`, `role_permissions`, `refresh_token`, `user_session`, `audit_log` |
| `0002_core_business_modules.py` | Content types (`knowledge_article`, `training_video` + `transcript_segment`, `newsletter`, `it_alert`), taxonomy (`category`, `tag` + join tables), versioning (`content_version`), engagement (`bookmark`, `search_history`, `feedback`), telemetry (`user_activity`, `analytics_event`) |
| `0003_enterprise_ai_engine.py` | AI: `ai_document_chunk` (vector store), `ai_conversation`, `ai_message`, `ai_query_log`. Creates the pgvector extension on Postgres |

---

## 5. Commands

Run from `backend/` with the virtualenv active. (The full cheat-sheet is in
[COMMANDS.md](../COMMANDS.md).)

| Command | What it does |
|---|---|
| `alembic upgrade head` | Apply all migrations — create/upgrade the schema |
| `alembic downgrade -1` | Roll back one migration |
| `alembic current` | Show the current revision |
| `alembic history` | Show the full chain |
| `alembic revision --autogenerate -m "describe change"` | Generate a migration from model changes |

**Workflow for a schema change:**

1. Edit or add a model in `app/models/` (and import it in `models/__init__.py` if new).
2. `alembic revision --autogenerate -m "add X"` — review the generated file; autogenerate is
   a starting point, not gospel (check enums, server defaults, data migrations).
3. `alembic upgrade head` to apply locally.
4. Commit the migration file alongside the model change.

---

## 6. Seeding the database

Seeding is separate from schema creation. There are two tiers.

### Tier 1 — RBAC baseline + bootstrap admin (`python -m app.db.seed`)

`app/db/seed.py` is **idempotent** and safe to re-run. It creates:

- **Foundation permissions:** `user:read/create/update/delete`, `role:read`, `role:assign`,
  `audit:read`, `content:manage`, `feedback:moderate`, `analytics:read`.
- **Built-in roles:** `user` (no permissions) and `admin` (all foundation permissions), both
  `is_system=True`.
- **Bootstrap admin** — a superuser with the `admin` role, created **only** when both
  `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` are set (optionally `SEED_ADMIN_NAME`).

```bash
alembic upgrade head
SEED_ADMIN_EMAIL=admin@example.com SEED_ADMIN_PASSWORD='Ch@ngeMe123!' python -m app.db.seed
```

### Tier 2 — demo content, users, analytics (against a LIVE server)

These call the REST API, so the server must be running and the admin seeded first. They are
idempotent (see [INFRA_AND_OPS.md](../modules/INFRA_AND_OPS.md) §Seeders and
[COMMANDS.md](../COMMANDS.md)):

| Script | Populates |
|---|---|
| `python scripts/seed_demo.py` | Taxonomy, articles, videos, newsletters, alerts; publishes each; triggers AI reindex |
| `python scripts/seed_users.py` | ~22-person demo user roster |
| `python scripts/seed_all.py` | All of the above + analytics events, in one shot |

---

## 7. Notes & gotchas

- **Migrations own the schema, not the app** — startup does not create tables. Always run
  `alembic upgrade head` before serving (the Docker backend and `demo.ps1` do this for you).
- **Tests bypass migrations** — the pytest suite builds the schema directly from
  `Base.metadata.create_all` on in-memory SQLite for speed; migrations are validated
  separately. So a model change that isn't captured in a migration can pass tests but fail a
  real deploy — always generate the migration.
- **Changing the embedding model requires a migration** — `AI__EMBEDDING_DIMENSION` sizes the
  pgvector column, so altering it is a schema change (then reindex). See
  [AI_ENGINE.md](../modules/AI_ENGINE.md).
- **pgvector image** — the Docker stack uses `pgvector/pgvector:pg16`; a plain `postgres`
  image will fail the AI migration on Postgres because the `vector` extension is missing.

---

## Related

- [BACKEND_DATA.md](../modules/BACKEND_DATA.md) — every table and its fields
- [COMMANDS.md](../COMMANDS.md) — all migration & seed commands
- [INFRA_AND_OPS.md](../modules/INFRA_AND_OPS.md) — the seeders and Docker DB
