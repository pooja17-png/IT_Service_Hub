"""
User model — the authenticated principal.

Holds identity, the bcrypt password hash (never the plaintext), account status,
and the roles that drive authorization. Convenience methods (``role_codes``,
``permission_codes``, ``has_permission``) centralize RBAC resolution so services
and dependencies don't reimplement it.

The blueprint targets enterprise SSO (OIDC/SAML) as the eventual identity source
(FR-A2). This model stays SSO-ready: ``hashed_password`` is nullable so an
SSO-provisioned account can exist without a local password, and ``external_id``
reserves a stable link to an external IdP subject for a future integration —
neither requires a schema change to adopt later.
"""

from __future__ import annotations

import enum
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, Enum, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base_class import (
    Base,
    SoftDeleteMixin,
    TimestampMixin,
    UUIDPrimaryKeyMixin,
)
from app.models.associations import user_roles

if TYPE_CHECKING:
    from app.models.role import Role


class UserStatus(str, enum.Enum):
    """Account lifecycle states."""

    ACTIVE = "active"
    INACTIVE = "inactive"  # provisioned but not yet enabled
    SUSPENDED = "suspended"  # administratively disabled


class User(UUIDPrimaryKeyMixin, TimestampMixin, SoftDeleteMixin, Base):
    """An employee account that authenticates to the Hub."""

    email: Mapped[str] = mapped_column(String(320), unique=True, index=True, nullable=False)
    full_name: Mapped[str] = mapped_column(String(200), nullable=False)

    # Nullable to support SSO-provisioned accounts with no local password.
    hashed_password: Mapped[str | None] = mapped_column(String(255), nullable=True)

    status: Mapped[UserStatus] = mapped_column(
        Enum(UserStatus, native_enum=False, length=20),
        default=UserStatus.ACTIVE,
        nullable=False,
    )

    # Reserved link to an external IdP subject (SSO), populated in a future sprint.
    external_id: Mapped[str | None] = mapped_column(
        String(255), unique=True, index=True, nullable=True
    )

    is_superuser: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    roles: Mapped[list[Role]] = relationship(
        secondary=user_roles,
        back_populates="users",
        lazy="selectin",
    )

    # --- Convenience / RBAC resolution --------------------------------------
    @property
    def is_active(self) -> bool:
        return self.status is UserStatus.ACTIVE and not self.is_deleted

    @property
    def role_codes(self) -> set[str]:
        return {r.code for r in self.roles}

    @property
    def permission_codes(self) -> set[str]:
        """All permission codes granted transitively through the user's roles."""
        codes: set[str] = set()
        for role in self.roles:
            codes.update(role.permission_codes)
        return codes

    def has_role(self, code: str) -> bool:
        return code in self.role_codes

    def has_permission(self, code: str) -> bool:
        """A superuser implicitly holds every permission."""
        return self.is_superuser or code in self.permission_codes

    def __repr__(self) -> str:  # pragma: no cover - debug helper
        return f"<User {self.email}>"
