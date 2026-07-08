"""Newsletter repository."""

from __future__ import annotations

from app.models.newsletter import Newsletter
from app.repositories.base import BaseRepository


class NewsletterRepository(BaseRepository[Newsletter]):
    model = Newsletter

    searchable_fields = ("title", "summary", "body")
    sortable_fields = (
        "title",
        "created_at",
        "updated_at",
        "published_at",
        "publish_date",
        "issue_number",
    )
    filterable_fields = ("status", "category_id", "owner_id", "issue_number")
    default_sort_field = "publish_date"
