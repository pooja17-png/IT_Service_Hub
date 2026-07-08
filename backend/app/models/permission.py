"""
Permission model — the atomic unit of authorization.

A permission is a single, fine-grained capability expressed as
``<resource>:<action>`` (e.g. ``knowledge:publish``, ``user:read``). Roles are
bundles of permissions; authorization checks resolve a user's granted
permissions through their roles.

Why permission-based (not just role name checks): as modules are added in future
sprints (knowledge base, videos, alerts, analytics), each defines its own
permissions and assigns them to existing roles — **no schema change and no
change to the authorization core is required**. This is the extensibility the
foundation must guarantee.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base_class import Base, TimestampMixin, UUIDPrimaryKeyMixin
from app.models.associations import role_permissions

if TYPE_CHECKING:
    from app.models.role import Role


class Permission(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """A single, named capability that can be granted to roles."""

    # Canonical machine name, e.g. "user:create". Unique and immutable.
    code: Mapped[str] = mapped_column(String(100), unique=True, index=True, nullable=False)

    # Human-friendly label and description for admin UIs.
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)

    # Grouping key (the resource), e.g. "user", "knowledge" — for admin display.
    resource: Mapped[str] = mapped_column(String(50), index=True, nullable=False)

    roles: Mapped[list[Role]] = relationship(
        secondary=role_permissions,
        back_populates="permissions",
        lazy="selectin",
    )

    def __repr__(self) -> str:  # pragma: no cover - debug helper
        return f"<Permission {self.code}>"
