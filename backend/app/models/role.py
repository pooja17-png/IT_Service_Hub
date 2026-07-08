"""
Role model — a named bundle of permissions assigned to users.

The blueprint mandates RBAC with ``User`` and ``Admin`` roles, explicitly
"extensible" (FR-A3). Roles are therefore data, not code: new roles are seeded
or created without touching the authorization logic.

``is_system`` marks built-in roles (User, Admin) that the application relies on
and that must not be deleted through admin CRUD in future sprints.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import Boolean, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base_class import Base, TimestampMixin, UUIDPrimaryKeyMixin
from app.models.associations import role_permissions, user_roles

if TYPE_CHECKING:
    from app.models.permission import Permission
    from app.models.user import User


class Role(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """A named collection of permissions."""

    # Canonical machine name, e.g. "admin". Unique and stable.
    code: Mapped[str] = mapped_column(String(50), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)

    # Built-in roles the platform depends on; protected from deletion.
    is_system: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    permissions: Mapped[list[Permission]] = relationship(
        secondary=role_permissions,
        back_populates="roles",
        lazy="selectin",
    )
    users: Mapped[list[User]] = relationship(
        secondary=user_roles,
        back_populates="roles",
        lazy="selectin",
    )

    @property
    def permission_codes(self) -> set[str]:
        """The set of permission codes this role grants."""
        return {p.code for p in self.permissions}

    def __repr__(self) -> str:  # pragma: no cover - debug helper
        return f"<Role {self.code}>"
