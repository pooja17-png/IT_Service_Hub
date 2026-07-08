"""IT Alert endpoints — full content lifecycle with severity/kind filters."""

from __future__ import annotations

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Query, status

from app.api.deps import AlertServiceDep, CurrentUserDep, require_permission
from app.db.base_class import ContentStatus
from app.models.alert import AlertKind, AlertSeverity
from app.schemas.alert import AlertCreate, AlertRead, AlertSummary, AlertUpdate
from app.schemas.common import Envelope, ListParams, MessageResponse, Page
from app.schemas.content import ChangeNote, ContentVersionRead

router = APIRouter()

ListParamsDep = Annotated[ListParams, Depends()]
_MANAGE = Depends(require_permission("content:manage"))


@router.get("", response_model=Envelope[Page[AlertSummary]])
async def list_alerts(
    _user: CurrentUserDep,
    service: AlertServiceDep,
    params: ListParamsDep,
    severity: AlertSeverity | None = Query(default=None),
    kind: AlertKind | None = Query(default=None),
    category_id: uuid.UUID | None = Query(default=None),
) -> Envelope[Page[AlertSummary]]:
    """Published alerts feed, filterable by severity/kind (severity-ranked)."""
    query = params.to_query(severity=severity, kind=kind, category_id=category_id)
    items, total = await service.list(query, published_only=True)
    page = Page.build([AlertSummary.model_validate(a) for a in items], total, params)
    return Envelope(data=page)


@router.get("/{alert_id}", response_model=Envelope[AlertRead])
async def get_alert(
    alert_id: uuid.UUID, _user: CurrentUserDep, service: AlertServiceDep
) -> Envelope[AlertRead]:
    alert = await service.get(alert_id)
    return Envelope(data=AlertRead.model_validate(alert))


@router.get("/manage/all", response_model=Envelope[Page[AlertSummary]], dependencies=[_MANAGE])
async def list_all_alerts(
    _user: CurrentUserDep,
    service: AlertServiceDep,
    params: ListParamsDep,
    status_filter: ContentStatus | None = Query(default=None, alias="status"),
    severity: AlertSeverity | None = Query(default=None),
) -> Envelope[Page[AlertSummary]]:
    query = params.to_query(status=status_filter, severity=severity)
    items, total = await service.list(query)
    page = Page.build([AlertSummary.model_validate(a) for a in items], total, params)
    return Envelope(data=page)


@router.post(
    "",
    response_model=Envelope[AlertRead],
    status_code=status.HTTP_201_CREATED,
    dependencies=[_MANAGE],
)
async def create_alert(
    payload: AlertCreate, user: CurrentUserDep, service: AlertServiceDep
) -> Envelope[AlertRead]:
    alert = await service.create(payload, user)
    return Envelope(data=AlertRead.model_validate(alert))


@router.patch("/{alert_id}", response_model=Envelope[AlertRead], dependencies=[_MANAGE])
async def update_alert(
    alert_id: uuid.UUID,
    payload: AlertUpdate,
    user: CurrentUserDep,
    service: AlertServiceDep,
) -> Envelope[AlertRead]:
    alert = await service.update(alert_id, payload, user)
    return Envelope(data=AlertRead.model_validate(alert))


@router.delete("/{alert_id}", response_model=Envelope[MessageResponse], dependencies=[_MANAGE])
async def delete_alert(
    alert_id: uuid.UUID, user: CurrentUserDep, service: AlertServiceDep
) -> Envelope[MessageResponse]:
    await service.delete(alert_id, user)
    return Envelope(data=MessageResponse(message="Alert deleted."))


@router.post("/{alert_id}/publish", response_model=Envelope[AlertRead], dependencies=[_MANAGE])
async def publish_alert(
    alert_id: uuid.UUID, note: ChangeNote, user: CurrentUserDep, service: AlertServiceDep
) -> Envelope[AlertRead]:
    alert = await service.publish(alert_id, user, note.change_summary)
    return Envelope(data=AlertRead.model_validate(alert))


@router.post("/{alert_id}/archive", response_model=Envelope[AlertRead], dependencies=[_MANAGE])
async def archive_alert(
    alert_id: uuid.UUID, note: ChangeNote, user: CurrentUserDep, service: AlertServiceDep
) -> Envelope[AlertRead]:
    alert = await service.archive(alert_id, user, note.change_summary)
    return Envelope(data=AlertRead.model_validate(alert))


@router.post("/{alert_id}/draft", response_model=Envelope[AlertRead], dependencies=[_MANAGE])
async def revert_alert_to_draft(
    alert_id: uuid.UUID, user: CurrentUserDep, service: AlertServiceDep
) -> Envelope[AlertRead]:
    alert = await service.to_draft(alert_id, user)
    return Envelope(data=AlertRead.model_validate(alert))


@router.get(
    "/{alert_id}/versions",
    response_model=Envelope[list[ContentVersionRead]],
    dependencies=[_MANAGE],
)
async def alert_versions(
    alert_id: uuid.UUID, _user: CurrentUserDep, service: AlertServiceDep
) -> Envelope[list[ContentVersionRead]]:
    versions = await service.version_history(alert_id)
    return Envelope(data=[ContentVersionRead.model_validate(v) for v in versions])
