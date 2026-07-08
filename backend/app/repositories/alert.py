"""IT-alert repository."""

from __future__ import annotations

from app.models.alert import ITAlert
from app.repositories.base import BaseRepository


class ITAlertRepository(BaseRepository[ITAlert]):
    model = ITAlert

    searchable_fields = ("title", "summary", "body", "audience")
    sortable_fields = (
        "title",
        "created_at",
        "updated_at",
        "published_at",
        "active_from",
        "active_until",
        "severity",
    )
    filterable_fields = (
        "status",
        "category_id",
        "owner_id",
        "severity",
        "kind",
        "op_status",
    )
    default_sort_field = "created_at"
