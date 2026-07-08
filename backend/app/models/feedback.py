"""
Feedback model — helpful/not-helpful and free-text feedback on content.

Feedback (FR-U10) closes the loop: users mark content helpful or not and can
leave a comment. Kept generic by (content_type, content_id) so it applies to any
knowledge unit — and, later, to AI answers (``content_type="ai_answer"``) without
a schema change. Admins triage via a ``resolved`` flag.
"""

from __future__ import annotations

import enum
import uuid

from sqlalchemy import Boolean, Enum, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base_class import (
    Base,
    SoftDeleteMixin,
    TimestampMixin,
    UUIDPrimaryKeyMixin,
)


class FeedbackRating(str, enum.Enum):
    """Coarse helpfulness signal (the primary FR-U10 interaction)."""

    HELPFUL = "helpful"
    NOT_HELPFUL = "not_helpful"


class Feedback(UUIDPrimaryKeyMixin, TimestampMixin, SoftDeleteMixin, Base):
    """A single piece of user feedback on a knowledge unit."""

    user_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("user.id", ondelete="SET NULL"), index=True, nullable=True
    )
    content_type: Mapped[str] = mapped_column(String(30), index=True, nullable=False)
    content_id: Mapped[uuid.UUID] = mapped_column(index=True, nullable=False)

    rating: Mapped[FeedbackRating] = mapped_column(
        Enum(FeedbackRating, native_enum=False, length=20), nullable=False
    )
    comment: Mapped[str | None] = mapped_column(Text, nullable=True)

    # Admin triage state.
    resolved: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    def __repr__(self) -> str:  # pragma: no cover - debug helper
        return f"<Feedback {self.content_type}:{self.content_id} {self.rating.value}>"
