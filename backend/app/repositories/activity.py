"""User-activity repository."""

from __future__ import annotations

from app.models.activity import UserActivity
from app.repositories.base import BaseRepository


class UserActivityRepository(BaseRepository[UserActivity]):
    model = UserActivity

    searchable_fields = ("label",)
    sortable_fields = ("created_at",)
    filterable_fields = ("user_id", "activity_type", "target_type")
    default_sort_field = "created_at"
