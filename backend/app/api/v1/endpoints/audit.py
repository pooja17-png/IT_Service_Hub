"""
Audit-log review endpoint (activity auditing).

Admin-only, read-only access to the immutable audit trail — the security- and
governance-relevant events (logins, role changes, content lifecycle, …) recorded
by :class:`~app.services.audit_service.AuditService`. Supports the same
pagination / search / sort / exact-filter contract as every other collection, so
administrators can slice the trail by action, outcome, actor, or target.

Guarded by the ``audit:read`` permission. There is intentionally no write path:
audit entries are appended only as a side effect of the actions they record.
"""

from __future__ import annotations

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.api.deps import AuditServiceDep, CurrentUserDep, require_permission
from app.models.audit_log import AuditAction, AuditOutcome
from app.schemas.audit import AuditLogRead
from app.schemas.common import Envelope, ListParams, Page

router = APIRouter()

ListParamsDep = Annotated[ListParams, Depends()]


@router.get(
    "",
    response_model=Envelope[Page[AuditLogRead]],
    summary="List audit-trail entries (admin)",
    dependencies=[Depends(require_permission("audit:read"))],
)
async def list_audit_entries(
    _user: CurrentUserDep,
    service: AuditServiceDep,
    params: ListParamsDep,
    action: AuditAction | None = Query(default=None, description="Filter by event type."),
    outcome: AuditOutcome | None = Query(default=None, description="Filter by success/failure."),
    actor_id: uuid.UUID | None = Query(default=None, description="Filter by acting user."),
    target_type: str | None = Query(default=None, description="Filter by target resource type."),
) -> Envelope[Page[AuditLogRead]]:
    query = params.to_query(
        action=action,
        outcome=outcome,
        actor_id=actor_id,
        target_type=target_type,
    )
    items, total = await service.list_entries(query)
    page = Page.build([AuditLogRead.model_validate(entry) for entry in items], total, params)
    return Envelope(data=page)
