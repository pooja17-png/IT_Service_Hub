"""
Audit service — the one entry point for writing the audit trail.

Every module that needs to record a security- or governance-relevant event calls
:meth:`AuditService.log`. It pulls request context (id / IP / user agent)
automatically from the ContextVar store, so callers pass only what's specific to
the event. This satisfies the blueprint's audit requirements (FR-X2, Section 24)
and prepares the logging for the events the task enumerates — login, logout, user
creation, role changes, content updates, and future AI requests — through one
consistent, append-only mechanism.
"""

from __future__ import annotations

import uuid
from typing import Any

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.request_context import get_client_ip, get_request_id, get_user_agent
from app.models.audit_log import AuditAction, AuditLog, AuditOutcome
from app.repositories.audit_log import AuditLogRepository
from app.repositories.query import ListQuery


class AuditService:
    def __init__(self, session: AsyncSession) -> None:
        self._repo = AuditLogRepository(session)

    async def log(
        self,
        action: AuditAction,
        *,
        outcome: AuditOutcome = AuditOutcome.SUCCESS,
        actor_id: uuid.UUID | None = None,
        actor_label: str | None = None,
        target_type: str | None = None,
        target_id: str | None = None,
        metadata: dict[str, Any] | None = None,
    ) -> AuditLog:
        """Append one audit entry, enriched with the current request context."""
        entry = AuditLog(
            action=action,
            outcome=outcome,
            actor_id=actor_id,
            actor_label=actor_label,
            target_type=target_type,
            target_id=target_id,
            metadata_=metadata,
            request_id=get_request_id(),
            ip_address=get_client_ip(),
            user_agent=get_user_agent(),
        )
        return await self._repo.record(entry)

    async def list_entries(self, query: ListQuery) -> tuple[list[AuditLog], int]:
        """Return a filtered/sorted/paginated page of audit entries.

        Powers the admin audit-review API (activity auditing). Read-only —
        the trail itself remains append-only.
        """
        return await self._repo.paginate(query)
