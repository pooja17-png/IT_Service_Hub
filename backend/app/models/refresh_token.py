"""
Refresh token model — server-side record backing the refresh-token flow.

Security design (why it's shaped this way):

* **Only a hash is stored.** The raw refresh token is returned to the client
  once and never persisted; the database keeps a SHA-256 ``token_hash``. A
  database leak therefore cannot yield usable tokens.
* **Rotation-ready.** Each refresh issues a new token and revokes the old one.
  ``replaced_by_id`` links a rotated token to its successor so a whole lineage
  can be traced and, on reuse of an already-rotated token, revoked (theft
  detection). This is enforced by the auth service in future use.
* **Explicit lifecycle.** ``expires_at`` and ``revoked_at`` make validity a
  simple, auditable predicate rather than implicit.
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


class RefreshToken(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """A single issued refresh token (stored as a hash)."""

    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("user.id", ondelete="CASCADE"), index=True, nullable=False
    )

    # SHA-256 hex digest of the raw token. Indexed for O(1) lookup on refresh.
    token_hash: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)

    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    # Successor token after rotation (enables reuse detection).
    replaced_by_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("refresh_token.id", ondelete="SET NULL"), nullable=True
    )

    # Lightweight client context, useful for session listings and forensics.
    user_agent: Mapped[str | None] = mapped_column(String(255), nullable=True)
    ip_address: Mapped[str | None] = mapped_column(String(45), nullable=True)  # IPv6-safe

    user: Mapped[User] = relationship(lazy="selectin")

    def is_valid(self, *, now: datetime) -> bool:
        """A token is usable only if not revoked and not expired."""
        from app.utils.datetime import ensure_aware

        return self.revoked_at is None and ensure_aware(self.expires_at) > now

    def __repr__(self) -> str:  # pragma: no cover - debug helper
        return f"<RefreshToken user={self.user_id} revoked={self.revoked_at is not None}>"
