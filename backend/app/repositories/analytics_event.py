"""Analytics-event repository (append-only telemetry)."""

from __future__ import annotations

from sqlalchemy import func, select

from app.models.analytics_event import AnalyticsEvent
from app.repositories.base import BaseRepository


class AnalyticsEventRepository(BaseRepository[AnalyticsEvent]):
    model = AnalyticsEvent

    sortable_fields = ("created_at", "name")
    filterable_fields = ("name", "actor_id", "target_type")
    default_sort_field = "created_at"

    async def count_by_name(self) -> list[tuple[str, int]]:
        """Aggregate event counts grouped by name — the basic analytics rollup."""
        stmt = (
            select(AnalyticsEvent.name, func.count())
            .group_by(AnalyticsEvent.name)
            .order_by(func.count().desc())
        )
        result = await self.session.execute(stmt)
        return [(r[0], int(r[1])) for r in result.all()]
