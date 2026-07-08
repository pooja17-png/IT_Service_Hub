"""Knowledge-article repository."""

from __future__ import annotations

from app.models.knowledge import KnowledgeArticle
from app.repositories.base import BaseRepository


class KnowledgeArticleRepository(BaseRepository[KnowledgeArticle]):
    model = KnowledgeArticle

    searchable_fields = ("title", "summary", "body")
    sortable_fields = (
        "title",
        "created_at",
        "updated_at",
        "published_at",
        "view_count",
        "helpful_count",
    )
    filterable_fields = ("status", "category_id", "owner_id")
    default_sort_field = "created_at"
