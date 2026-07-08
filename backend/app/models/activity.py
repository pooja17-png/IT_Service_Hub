"""
User activity model — the per-user engagement timeline.

Tracks the concrete, user-facing actions the task enumerates — logins, article
views, video views, bookmarks, searches, newsletter reads, alert views, and
(future) AI requests. This powers the dashboard "Recent activity" timeline
(Blueprint §13.2) and per-user engagement views.

It is distinct from :class:`app.models.audit_log.AuditLog` (security/governance,
append-only, admin-facing) and from :class:`AnalyticsEvent` (raw aggregate
telemetry): activity is the *user's own* readable history of what they did.
"""

from __future__ import annotations

import enum
import uuid

from sqlalchemy import Enum, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base_class import (
    Base,
    JSONColumn,
    TimestampMixin,
    UUIDPrimaryKeyMixin,
)


class ActivityType(str, enum.Enum):
    """The tracked user actions (extensible; AI is reserved for a later sprint)."""

    LOGIN = "login"
    ARTICLE_VIEW = "article_view"
    VIDEO_VIEW = "video_view"
    BOOKMARK = "bookmark"
    SEARCH = "search"
    NEWSLETTER_READ = "newsletter_read"
    ALERT_VIEW = "alert_view"
    FEEDBACK = "feedback"
    AI_REQUEST = "ai_request"  # reserved for the AI sprint (no implementation yet)


class UserActivity(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """One entry in a user's engagement timeline."""

    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("user.id", ondelete="CASCADE"), index=True, nullable=False
    )
    activity_type: Mapped[ActivityType] = mapped_column(
        Enum(ActivityType, native_enum=False, length=30), index=True, nullable=False
    )

    # Optional target the activity was about (generic, any content type).
    target_type: Mapped[str | None] = mapped_column(String(30), nullable=True)
    target_id: Mapped[uuid.UUID | None] = mapped_column(nullable=True)
    # Human-readable label for direct timeline rendering (e.g. article title).
    label: Mapped[str | None] = mapped_column(String(300), nullable=True)

    # Extra structured context (search query, video position, …).
    context: Mapped[dict | None] = mapped_column(JSONColumn, nullable=True)

    def __repr__(self) -> str:  # pragma: no cover - debug helper
        return f"<UserActivity user={self.user_id} {self.activity_type.value}>"
