"""
Analytics event model — the raw telemetry stream.

A high-volume, append-only event log that powers the analytics portal (Blueprint
§17, "analytics is a first-class portal"). Where :class:`UserActivity` is the
user's own readable timeline, ``AnalyticsEvent`` is the low-level, generic event
record aggregated into dashboards and demand signals (top searches, unanswered
queries, content engagement, self-service resolution rate).

Deliberately schema-light: an event ``name`` (namespaced, e.g. ``search.run``,
``article.view``), an optional actor, and a JSON ``properties`` bag — so new
event types are emitted without a migration.
"""

from __future__ import annotations

import uuid

from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base_class import (
    Base,
    JSONColumn,
    TimestampMixin,
    UUIDPrimaryKeyMixin,
)


class AnalyticsEvent(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """One raw analytics event."""

    # Namespaced event name, e.g. "search.run", "article.view", "feedback.submit".
    name: Mapped[str] = mapped_column(String(80), index=True, nullable=False)

    # Actor (nullable for anonymous/system events).
    actor_id: Mapped[uuid.UUID | None] = mapped_column(index=True, nullable=True)

    # Optional target the event concerns.
    target_type: Mapped[str | None] = mapped_column(String(30), index=True, nullable=True)
    target_id: Mapped[uuid.UUID | None] = mapped_column(nullable=True)

    # Session correlation for funnels (matches the request/session id when known).
    session_id: Mapped[str | None] = mapped_column(String(64), index=True, nullable=True)

    # Arbitrary event-specific properties (no schema change for new fields).
    properties: Mapped[dict | None] = mapped_column(JSONColumn, nullable=True)

    def __repr__(self) -> str:  # pragma: no cover - debug helper
        return f"<AnalyticsEvent {self.name}>"
