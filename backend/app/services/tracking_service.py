"""
Tracking service — the one entry point for user-activity and analytics events.

Mirrors :class:`AuditService`: a single, reusable service every module calls to
record engagement. It writes to **two** stores by design:

* :class:`UserActivity` — the user's readable timeline (dashboard "recent
  activity").
* :class:`AnalyticsEvent` — the raw aggregate telemetry that powers the
  analytics portal and demand signals.

Recording is best-effort and side-effect-only: tracking never changes the
business outcome of the request that triggered it.
"""

from __future__ import annotations

import uuid
from typing import Any

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.request_context import get_request_id
from app.models.activity import ActivityType, UserActivity
from app.models.analytics_event import AnalyticsEvent
from app.repositories.activity import UserActivityRepository
from app.repositories.analytics_event import AnalyticsEventRepository
from app.repositories.query import ListQuery


class TrackingService:
    def __init__(self, session: AsyncSession) -> None:
        self._activity = UserActivityRepository(session)
        self._analytics = AnalyticsEventRepository(session)

    # --- writes -------------------------------------------------------------
    async def record_activity(
        self,
        user_id: uuid.UUID,
        activity_type: ActivityType,
        *,
        target_type: str | None = None,
        target_id: uuid.UUID | None = None,
        label: str | None = None,
        context: dict[str, Any] | None = None,
        emit_analytics: bool = True,
    ) -> UserActivity:
        """Record a user timeline entry and (by default) a matching analytics
        event, so the two stores stay in sync without callers writing both."""
        entry = await self._activity.add(
            UserActivity(
                user_id=user_id,
                activity_type=activity_type,
                target_type=target_type,
                target_id=target_id,
                label=label,
                context=context,
            )
        )
        if emit_analytics:
            await self.record_event(
                name=f"activity.{activity_type.value}",
                actor_id=user_id,
                target_type=target_type,
                target_id=target_id,
                properties=context,
            )
        return entry

    async def record_event(
        self,
        *,
        name: str,
        actor_id: uuid.UUID | None = None,
        target_type: str | None = None,
        target_id: uuid.UUID | None = None,
        session_id: str | None = None,
        properties: dict[str, Any] | None = None,
    ) -> AnalyticsEvent:
        """Append one raw analytics event, correlated to the request id."""
        return await self._analytics.add(
            AnalyticsEvent(
                name=name,
                actor_id=actor_id,
                target_type=target_type,
                target_id=target_id,
                session_id=session_id or get_request_id(),
                properties=properties,
            )
        )

    # --- reads --------------------------------------------------------------
    async def list_activity(
        self, user_id: uuid.UUID, query: ListQuery
    ) -> tuple[list[UserActivity], int]:
        """A user's own activity timeline (scoped to them)."""
        return await self._activity.paginate(query.with_filters(user_id=user_id))

    async def list_events(
        self, query: ListQuery
    ) -> tuple[list[AnalyticsEvent], int]:
        """Admin-facing raw analytics event stream."""
        return await self._analytics.paginate(query)

    async def event_rollup(self) -> list[tuple[str, int]]:
        """Counts grouped by event name — the basic analytics summary."""
        return await self._analytics.count_by_name()
