"""
Bookmark model — a user's saved pointer into the corpus.

A bookmark links a user to any knowledge unit by (content_type, content_id).
Kept generic (no per-type FK) so one table serves articles, videos, newsletters,
and alerts uniformly — consistent with the "one corpus, many types" principle.
A user can bookmark a given unit at most once (unique constraint).
"""

from __future__ import annotations

import uuid

from sqlalchemy import ForeignKey, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base_class import (
    Base,
    SoftDeleteMixin,
    TimestampMixin,
    UUIDPrimaryKeyMixin,
)


class Bookmark(UUIDPrimaryKeyMixin, TimestampMixin, SoftDeleteMixin, Base):
    """A user's saved reference to one knowledge unit."""

    __table_args__ = (
        UniqueConstraint(
            "user_id", "content_type", "content_id", name="uq_bookmark_user_content"
        ),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("user.id", ondelete="CASCADE"), index=True, nullable=False
    )
    content_type: Mapped[str] = mapped_column(String(30), index=True, nullable=False)
    content_id: Mapped[uuid.UUID] = mapped_column(index=True, nullable=False)

    # Denormalized title so the bookmarks list renders without cross-type joins.
    title: Mapped[str | None] = mapped_column(String(300), nullable=True)

    def __repr__(self) -> str:  # pragma: no cover - debug helper
        return f"<Bookmark user={self.user_id} {self.content_type}:{self.content_id}>"
