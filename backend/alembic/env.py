"""
Alembic migration environment (async).

Wired to the application's single source of truth:

* The database URL comes from ``settings.database.url`` — never duplicated in
  ``alembic.ini`` and never a hardcoded secret.
* Target metadata is ``app.models.Base.metadata``. Importing ``app.models``
  registers every model, so ``--autogenerate`` sees the full schema.

Runs migrations against the async engine using ``connection.run_sync`` — the
standard pattern for driving Alembic's sync migration API from an async driver
like asyncpg.
"""

from __future__ import annotations

import asyncio
from logging.config import fileConfig

from alembic import context
from sqlalchemy.ext.asyncio import async_engine_from_config
from sqlalchemy.pool import NullPool

from app.core.config import settings

# Import models so all tables are registered on the shared metadata.
from app.models import Base  # noqa: E402

config = context.config

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# Inject the app's DSN into Alembic's config at runtime.
config.set_main_option("sqlalchemy.url", settings.database.url)

target_metadata = Base.metadata


def run_migrations_offline() -> None:
    """Emit SQL to stdout without a live DB connection ('offline' mode)."""
    context.configure(
        url=settings.database.url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        compare_type=True,
    )
    with context.begin_transaction():
        context.run_migrations()


def _do_run_migrations(connection) -> None:
    context.configure(
        connection=connection,
        target_metadata=target_metadata,
        compare_type=True,
        render_as_batch=True,  # safe ALTERs on backends that need table rebuilds
    )
    with context.begin_transaction():
        context.run_migrations()


async def run_migrations_online() -> None:
    """Create an async engine and run migrations within a connection."""
    connectable = async_engine_from_config(
        {"sqlalchemy.url": settings.database.url},
        prefix="sqlalchemy.",
        poolclass=NullPool,
    )
    async with connectable.connect() as connection:
        await connection.run_sync(_do_run_migrations)
    await connectable.dispose()


if context.is_offline_mode():
    run_migrations_offline()
else:
    asyncio.run(run_migrations_online())
