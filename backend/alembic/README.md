# Database migrations (Alembic)

Alembic manages the schema. The environment reads the database URL from the
application settings (`settings.database.url`), so migrations always target the
same, config-driven database as the app — no DSN is duplicated in `alembic.ini`.

## Common commands

Run from the `backend/` directory with the environment selected via
`APP_ENVIRONMENT` (and the relevant `.env.<environment>` present):

```bash
# Apply all migrations up to the latest.
alembic upgrade head

# Autogenerate a new migration after changing models (review the output!).
alembic revision --autogenerate -m "add something"

# Roll back one migration.
alembic downgrade -1

# Show current and available revisions.
alembic current
alembic history
```

## Seeding

After `upgrade head`, seed the baseline RBAC roles/permissions and (optionally)
a bootstrap admin:

```bash
python -m app.db.seed
```

The initial migration `..._initial_foundation` creates all Sprint 9 foundation
tables: `user`, `role`, `permission`, `user_roles`, `role_permissions`,
`refresh_token`, `user_session`, and `audit_log`.
```
