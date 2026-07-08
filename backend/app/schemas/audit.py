"""
Audit-log read schema.

Serializes an :class:`~app.models.audit_log.AuditLog` for the admin audit-review
API. Read-only — the API exposes no create/update/delete for audit entries; the
trail is written only by :class:`~app.services.audit_service.AuditService` and is
immutable by policy.
"""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any

from pydantic import Field

from app.models.audit_log import AuditAction, AuditOutcome
from app.schemas.common import AppModel


class AuditLogRead(AppModel):
    """One audit entry as returned to administrators."""

    id: uuid.UUID
    action: AuditAction
    outcome: AuditOutcome
    actor_id: uuid.UUID | None = None
    actor_label: str | None = None
    target_type: str | None = None
    target_id: str | None = None
    ip_address: str | None = None
    user_agent: str | None = None
    request_id: str | None = None
    # Model attribute is ``metadata_``; expose it as ``metadata`` in the API.
    metadata: dict[str, Any] | None = Field(default=None, validation_alias="metadata_")
    created_at: datetime
