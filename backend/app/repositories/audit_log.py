"""Audit-log repository — append-only writes, paginated reads.

Deliberately exposes no update/delete: the audit trail is immutable by policy.
Reads go through the generic, injection-safe ``paginate`` contract so the audit
review API gets filtering/sorting/pagination for free, restricted to a
whitelist of columns.
"""

from __future__ import annotations

from app.models.audit_log import AuditLog
from app.repositories.base import BaseRepository
from app.repositories.query import SortDirection


class AuditLogRepository(BaseRepository[AuditLog]):
    model = AuditLog

    # Read contract for the admin audit-review endpoint. Only these columns are
    # filterable/sortable, so a caller can never target an arbitrary column.
    searchable_fields = ("actor_label", "target_id")
    filterable_fields = ("action", "outcome", "actor_id", "target_type", "target_id")
    sortable_fields = ("created_at", "action", "outcome")
    default_sort_field = "created_at"
    default_sort_direction = SortDirection.DESC

    async def record(self, entry: AuditLog) -> AuditLog:
        """Insert a new audit entry (append-only)."""
        return await self.add(entry)
