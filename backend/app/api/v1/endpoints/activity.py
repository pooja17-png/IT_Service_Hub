"""
User-activity & analytics endpoints.

* ``GET /activity/me`` — the caller's own engagement timeline (dashboard "recent
  activity"), and ``POST /activity`` to record a client-side event (e.g. a view).
* ``/analytics/*`` — admin-only telemetry: the raw event stream, a name rollup,
  and an event-ingest endpoint for the frontend to emit analytics events.
"""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query, status

from app.api.deps import (
    CurrentUserDep,
    TrackingServiceDep,
    require_permission,
)
from app.models.activity import ActivityType
from app.schemas.common import Envelope, ListParams, Page
from app.schemas.engagement import (
    ActivityCreate,
    ActivityRead,
    AnalyticsCount,
    AnalyticsEventCreate,
    AnalyticsEventRead,
)

router = APIRouter()

ListParamsDep = Annotated[ListParams, Depends()]
_ANALYTICS = Depends(require_permission("analytics:read"))


# --- user activity ----------------------------------------------------------
@router.get("/activity/me", response_model=Envelope[Page[ActivityRead]])
async def my_activity(
    user: CurrentUserDep,
    service: TrackingServiceDep,
    params: ListParamsDep,
    activity_type: ActivityType | None = Query(default=None),
) -> Envelope[Page[ActivityRead]]:
    query = params.to_query(activity_type=activity_type)
    items, total = await service.list_activity(user.id, query)
    page = Page.build([ActivityRead.model_validate(a) for a in items], total, params)
    return Envelope(data=page)


@router.post(
    "/activity", response_model=Envelope[ActivityRead], status_code=status.HTTP_201_CREATED
)
async def record_activity(
    payload: ActivityCreate, user: CurrentUserDep, service: TrackingServiceDep
) -> Envelope[ActivityRead]:
    """Record a client-emitted activity (article/video view, etc.)."""
    entry = await service.record_activity(
        user.id,
        payload.activity_type,
        target_type=payload.target_type,
        target_id=payload.target_id,
        label=payload.label,
        context=payload.context,
    )
    return Envelope(data=ActivityRead.model_validate(entry))


# --- analytics (admin) ------------------------------------------------------
@router.post(
    "/analytics/events",
    response_model=Envelope[AnalyticsEventRead],
    status_code=status.HTTP_201_CREATED,
)
async def ingest_event(
    payload: AnalyticsEventCreate, user: CurrentUserDep, service: TrackingServiceDep
) -> Envelope[AnalyticsEventRead]:
    """Emit a raw analytics event (any authenticated user; e.g. UI funnels)."""
    event = await service.record_event(
        name=payload.name,
        actor_id=user.id,
        target_type=payload.target_type,
        target_id=payload.target_id,
        session_id=payload.session_id,
        properties=payload.properties,
    )
    return Envelope(data=AnalyticsEventRead.model_validate(event))


@router.get(
    "/analytics/events",
    response_model=Envelope[Page[AnalyticsEventRead]],
    dependencies=[_ANALYTICS],
)
async def list_events(
    _user: CurrentUserDep,
    service: TrackingServiceDep,
    params: ListParamsDep,
    name: str | None = Query(default=None),
) -> Envelope[Page[AnalyticsEventRead]]:
    query = params.to_query(name=name)
    items, total = await service.list_events(query)
    page = Page.build([AnalyticsEventRead.model_validate(e) for e in items], total, params)
    return Envelope(data=page)


@router.get(
    "/analytics/summary", response_model=Envelope[list[AnalyticsCount]], dependencies=[_ANALYTICS]
)
async def analytics_summary(
    _user: CurrentUserDep, service: TrackingServiceDep
) -> Envelope[list[AnalyticsCount]]:
    """Event counts grouped by name — the basic analytics rollup."""
    rollup = await service.event_rollup()
    return Envelope(data=[AnalyticsCount(name=n, count=c) for n, c in rollup])
