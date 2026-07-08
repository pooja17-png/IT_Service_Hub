"""
Shared pytest fixtures.

The suite runs against an in-memory SQLite database (via ``aiosqlite``) so it is
fast, hermetic, and requires no live Postgres. We create the schema directly
from ``Base.metadata`` (migrations are validated separately), override the app's
``get_session`` dependency to use the test session, and expose an async HTTP
client bound to the app via ``httpx.ASGITransport``.

Rate limiting is disabled for the client fixture so functional tests aren't
throttled; a dedicated test exercises the limiter directly.
"""

from __future__ import annotations

import os

# Force a hermetic, in-memory database and known settings BEFORE app imports —
# get_settings() is cached at import time.
os.environ.setdefault("APP_ENVIRONMENT", "local")
os.environ["DATABASE__URL"] = "sqlite+aiosqlite:///:memory:"
os.environ["SECURITY__RATE_LIMIT_ENABLED"] = "false"
os.environ["SECURITY__JWT_SECRET_KEY"] = "test-secret-key-not-for-production"
os.environ["SECURITY__BCRYPT_ROUNDS"] = "4"  # fast hashing in tests
os.environ["LOGGING__LEVEL"] = "WARNING"  # quiet aiosqlite/SQL debug noise
os.environ["DATABASE__ECHO"] = "false"

import logging  # noqa: E402

# Third-party DEBUG loggers are extremely chatty; pin them to WARNING.
for _noisy in ("aiosqlite", "asyncio", "sqlalchemy.engine"):
    logging.getLogger(_noisy).setLevel(logging.WARNING)

import pytest_asyncio  # noqa: E402
from httpx import ASGITransport, AsyncClient  # noqa: E402
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine  # noqa: E402
from sqlalchemy.pool import StaticPool  # noqa: E402

from app.core.security.password import hash_password  # noqa: E402
from app.db import get_session  # noqa: E402
from app.db.base_class import Base  # noqa: E402
from app.main import app  # noqa: E402
from app.models import Permission, Role, User, UserStatus  # noqa: E402


@pytest_asyncio.fixture
async def engine():
    """A fresh in-memory database per test (StaticPool keeps it alive)."""
    eng = create_async_engine(
        "sqlite+aiosqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    async with eng.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield eng
    await eng.dispose()


@pytest_asyncio.fixture
async def session_factory(engine):
    return async_sessionmaker(bind=engine, expire_on_commit=False, autoflush=False)


@pytest_asyncio.fixture
async def db_session(session_factory):
    async with session_factory() as session:
        yield session


@pytest_asyncio.fixture
async def client(session_factory):
    """Async HTTP client with ``get_session`` overridden to the test database."""

    async def _override_get_session():
        async with session_factory() as session:
            try:
                yield session
                await session.commit()
            except Exception:
                await session.rollback()
                raise

    app.dependency_overrides[get_session] = _override_get_session
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac
    app.dependency_overrides.clear()


@pytest_asyncio.fixture
async def seeded_user(session_factory):
    """Create an active user with the 'user' role and a known password."""
    async with session_factory() as session:
        async with session.begin():
            role = Role(code="user", name="User", is_system=True)
            session.add(role)
            user = User(
                email="priya@example.com",
                full_name="Priya Example",
                hashed_password=hash_password("Str0ng!Passw0rd"),
                status=UserStatus.ACTIVE,
                roles=[role],
            )
            session.add(user)
    return {"email": "priya@example.com", "password": "Str0ng!Passw0rd"}


@pytest_asyncio.fixture
async def admin_user(session_factory):
    """Create an admin user holding the 'user:read' permission."""
    async with session_factory() as session:
        async with session.begin():
            perm = Permission(code="user:read", name="Read users", resource="user")
            role = Role(code="admin", name="Administrator", is_system=True, permissions=[perm])
            session.add(role)
            user = User(
                email="maria@example.com",
                full_name="Maria Admin",
                hashed_password=hash_password("Adm1n!Passw0rd"),
                status=UserStatus.ACTIVE,
                roles=[role],
            )
            session.add(user)
    return {"email": "maria@example.com", "password": "Adm1n!Passw0rd"}


# --- Business-module fixtures ------------------------------------------------

# The permission set the content/feedback/analytics/user admin needs. Kept in one
# place so the admin fixture mirrors what the seed grants the built-in admin role.
_ADMIN_PERMISSIONS = [
    ("content:manage", "content"),
    ("feedback:moderate", "feedback"),
    ("analytics:read", "analytics"),
    ("user:read", "user"),
    ("user:create", "user"),
    ("user:update", "user"),
    ("user:delete", "user"),
]


@pytest_asyncio.fixture
async def content_admin(session_factory):
    """An admin holding every business-module permission (superuser=False so the
    tests exercise the permission checks, not the superuser bypass)."""
    async with session_factory() as session:
        async with session.begin():
            perms = [
                Permission(code=c, name=c, resource=r) for c, r in _ADMIN_PERMISSIONS
            ]
            role = Role(
                code="admin", name="Administrator", is_system=True, permissions=perms
            )
            session.add(role)
            user = User(
                email="admin@example.com",
                full_name="Content Admin",
                hashed_password=hash_password("Adm1n!Passw0rd"),
                status=UserStatus.ACTIVE,
                roles=[role],
            )
            session.add(user)
    return {"email": "admin@example.com", "password": "Adm1n!Passw0rd"}


@pytest_asyncio.fixture
async def audit_admin(session_factory):
    """An admin holding the ``audit:read`` permission (for the audit-review API)."""
    async with session_factory() as session:
        async with session.begin():
            perm = Permission(code="audit:read", name="Read audit log", resource="audit")
            role = Role(
                code="admin", name="Administrator", is_system=True, permissions=[perm]
            )
            session.add(role)
            user = User(
                email="auditor@example.com",
                full_name="Audit Admin",
                hashed_password=hash_password("Adm1n!Passw0rd"),
                status=UserStatus.ACTIVE,
                roles=[role],
            )
            session.add(user)
    return {"email": "auditor@example.com", "password": "Adm1n!Passw0rd"}


async def auth_headers(client, creds) -> dict[str, str]:
    """Log in and return an Authorization header for the given credentials."""
    resp = await client.post("/api/v1/auth/login", json=creds)
    assert resp.status_code == 200, resp.text
    token = resp.json()["data"]["access_token"]
    return {"Authorization": f"Bearer {token}"}
