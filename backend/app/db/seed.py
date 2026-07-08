"""
Baseline data seeding — idempotent RBAC bootstrap.

Creates the foundation permissions and the two built-in roles the blueprint
mandates (``User`` and ``Admin``, extensible — FR-A3), and optionally a first
superuser so a fresh deployment is usable. Safe to run repeatedly: every step
checks for existence first, so re-running only fills gaps.

Run after migrations:

    python -m app.db.seed

The bootstrap admin is created only when ``SEED_ADMIN_EMAIL`` and
``SEED_ADMIN_PASSWORD`` are provided in the environment — never a hardcoded
credential.
"""

from __future__ import annotations

import asyncio
import logging
import os

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security.password import hash_password
from app.db.session import get_sessionmaker
from app.models.permission import Permission
from app.models.role import Role
from app.models.user import User, UserStatus

logger = logging.getLogger("app.seed")

# Foundation permissions. Future modules extend this list; the resource prefix
# groups them for admin UIs. Format: (code, name, resource, description).
FOUNDATION_PERMISSIONS: list[tuple[str, str, str, str]] = [
    ("user:read", "Read users", "user", "View user accounts."),
    ("user:create", "Create users", "user", "Provision new user accounts."),
    ("user:update", "Update users", "user", "Modify user accounts."),
    ("user:delete", "Delete users", "user", "Deactivate/remove user accounts."),
    ("role:read", "Read roles", "role", "View roles and permissions."),
    ("role:assign", "Assign roles", "role", "Grant/revoke roles on users."),
    ("audit:read", "Read audit log", "audit", "View the audit trail."),
    # --- Content management (knowledge, videos, newsletters, alerts, taxonomy) ---
    (
        "content:manage",
        "Manage content",
        "content",
        "Create, edit, publish, archive, and delete knowledge units and taxonomy.",
    ),
    # --- Engagement governance ---
    (
        "feedback:moderate",
        "Moderate feedback",
        "feedback",
        "View and resolve user feedback.",
    ),
    # --- Analytics ---
    (
        "analytics:read",
        "Read analytics",
        "analytics",
        "View the analytics event stream and rollups.",
    ),
]

# Built-in roles and the permission codes each grants.
BUILTIN_ROLES: dict[str, dict] = {
    "user": {
        "name": "User",
        "description": "Standard employee. Can use the self-service portal.",
        "permissions": [],  # end-user capabilities are added per feature sprint
    },
    "admin": {
        "name": "Administrator",
        "description": "IT administrator. Manages users, content, and governance.",
        "permissions": [p[0] for p in FOUNDATION_PERMISSIONS],
    },
}


async def _seed_permissions(session: AsyncSession) -> dict[str, Permission]:
    existing = {
        p.code: p for p in (await session.execute(select(Permission))).scalars().all()
    }
    for code, name, resource, description in FOUNDATION_PERMISSIONS:
        if code not in existing:
            perm = Permission(code=code, name=name, resource=resource, description=description)
            session.add(perm)
            existing[code] = perm
            logger.info("Seeded permission: %s", code)
    await session.flush()
    return existing


async def _seed_roles(session: AsyncSession, perms: dict[str, Permission]) -> None:
    existing = {r.code: r for r in (await session.execute(select(Role))).scalars().all()}
    for code, spec in BUILTIN_ROLES.items():
        role = existing.get(code)
        if role is None:
            role = Role(
                code=code,
                name=spec["name"],
                description=spec["description"],
                is_system=True,
            )
            session.add(role)
            logger.info("Seeded role: %s", code)
        # (Re)assign the declared permission set (idempotent).
        role.permissions = [perms[c] for c in spec["permissions"] if c in perms]
    await session.flush()


async def _seed_bootstrap_admin(session: AsyncSession) -> None:
    email = os.getenv("SEED_ADMIN_EMAIL")
    password = os.getenv("SEED_ADMIN_PASSWORD")
    if not (email and password):
        logger.info("SEED_ADMIN_EMAIL/PASSWORD not set — skipping bootstrap admin.")
        return

    email = email.lower()
    exists = (
        await session.execute(select(User).where(User.email == email))
    ).scalar_one_or_none()
    if exists is not None:
        logger.info("Bootstrap admin %s already exists — skipping.", email)
        return

    admin_role = (
        await session.execute(select(Role).where(Role.code == "admin"))
    ).scalar_one_or_none()

    user = User(
        email=email,
        full_name=os.getenv("SEED_ADMIN_NAME", "IT Administrator"),
        hashed_password=hash_password(password),
        status=UserStatus.ACTIVE,
        is_superuser=True,
        roles=[admin_role] if admin_role else [],
    )
    session.add(user)
    logger.info("Seeded bootstrap admin: %s", email)


async def seed() -> None:
    """Run the full idempotent seed within a single transaction."""
    session_factory = get_sessionmaker()
    async with session_factory() as session:
        async with session.begin():
            perms = await _seed_permissions(session)
            await _seed_roles(session, perms)
            await _seed_bootstrap_admin(session)
    logger.info("Seed complete.")


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
    asyncio.run(seed())


if __name__ == "__main__":
    main()
