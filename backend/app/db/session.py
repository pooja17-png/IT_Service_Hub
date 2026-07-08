"""
Async database engine and session management.

Exposes a lazily-constructed async engine and a ``sessionmaker`` bound to it,
plus :func:`get_session`, the FastAPI dependency that yields a request-scoped
``AsyncSession`` and guarantees commit/rollback/close semantics.

Design notes
------------
* **Async-first.** Everything uses SQLAlchemy's async engine so request
  handlers never block the event loop on I/O.
* **Config-driven.** DSN, pool sizing, and SQL echo all come from
  ``settings.database`` — never hardcoded, never read from ``os.environ`` here.
* **Backend-agnostic pooling.** Postgres (asyncpg) uses a real connection pool;
  SQLite (used by the test suite via ``aiosqlite``) does not accept pool
  arguments, so we detect it and configure accordingly. This lets the exact
  same code run against a live Postgres in every deployed environment and an
  in-memory SQLite in CI without branching in application logic.
"""

from __future__ import annotations

from collections.abc import AsyncIterator
from functools import lru_cache

from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)

from app.core.config import settings


def _is_sqlite(url: str) -> bool:
    return url.startswith("sqlite")


def _build_engine(url: str) -> AsyncEngine:
    """Create an async engine tuned for the target backend."""
    if _is_sqlite(url):
        # SQLite (test/dev): no server-side pool; a static pool + shared
        # connection keeps an in-memory database alive across sessions.
        from sqlalchemy.pool import StaticPool

        connect_args = {"check_same_thread": False}
        kwargs: dict = {"echo": settings.database.echo}
        if ":memory:" in url or "mode=memory" in url:
            kwargs["poolclass"] = StaticPool
            kwargs["connect_args"] = connect_args
        else:
            kwargs["connect_args"] = connect_args
        return create_async_engine(url, **kwargs)

    # Postgres and other server databases: real connection pool with
    # pre-ping so stale connections are recycled transparently.
    return create_async_engine(
        url,
        echo=settings.database.echo,
        pool_size=settings.database.pool_size,
        max_overflow=settings.database.max_overflow,
        pool_pre_ping=True,
    )


@lru_cache(maxsize=1)
def get_engine() -> AsyncEngine:
    """Return the process-wide async engine (constructed once, cached)."""
    return _build_engine(settings.database.url)


@lru_cache(maxsize=1)
def get_sessionmaker() -> async_sessionmaker[AsyncSession]:
    """Return the process-wide async session factory."""
    return async_sessionmaker(
        bind=get_engine(),
        class_=AsyncSession,
        expire_on_commit=False,
        autoflush=False,
    )


async def get_session() -> AsyncIterator[AsyncSession]:
    """
    FastAPI dependency: yield a request-scoped ``AsyncSession``.

    The session is committed if the request handler returns normally and rolled
    back on any exception, then always closed. Handlers and services therefore
    never manage transactions manually for the common path — the unit of work
    is the request.
    """
    session_factory = get_sessionmaker()
    async with session_factory() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise


async def dispose_engine() -> None:
    """Dispose the engine's connection pool (called on application shutdown)."""
    engine = get_engine()
    await engine.dispose()
    # Clear caches so a subsequent startup (e.g. in tests) rebuilds cleanly.
    get_engine.cache_clear()
    get_sessionmaker.cache_clear()
