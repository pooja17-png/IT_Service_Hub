"""Feedback repository."""

from __future__ import annotations

from app.models.feedback import Feedback
from app.repositories.base import BaseRepository


class FeedbackRepository(BaseRepository[Feedback]):
    model = Feedback

    searchable_fields = ("comment",)
    sortable_fields = ("created_at",)
    filterable_fields = ("user_id", "content_type", "rating", "resolved")
    default_sort_field = "created_at"
