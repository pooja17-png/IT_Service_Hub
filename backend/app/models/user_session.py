"""
User session model — a record of an authenticated login session.

Distinct from :class:`RefreshToken`: a session is the higher-level "the user
logged in from this device/browser" concept (FR-A4 secure session management),
while a refresh token is one rotating credential within it. Keeping them
separate lets a future "active sessions" screen list logins independently of
token rotation, and supports idle-timeout enforcement via ``last_seen_at``.
"""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base_class import Base, TimestampMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:
    from app.models.user import User


class UserSession(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """One authenticated session for a user."""

    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("user.id", ondelete="CASCADE"), index=True, nullable=False
    )

    # Rolling activity marker for idle-timeout enforcement.
    last_seen_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    ended_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    user_agent: Mapped[str | None] = mapped_column(String(255), nullable=True)
    ip_address: Mapped[str | None] = mapped_column(String(45), nullable=True)

    user: Mapped[User] = relationship(lazy="selectin")

    def is_active(self, *, now: datetime) -> bool:
        from app.utils.datetime import ensure_aware

        return self.ended_at is None and ensure_aware(self.expires_at) > now

    def __repr__(self) -> str:  # pragma: no cover - debug helper
        return f"<UserSession user={self.user_id} ended={self.ended_at is not None}>"
