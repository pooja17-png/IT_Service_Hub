"""Search-history repository."""

from __future__ import annotations

from app.models.search_history import SearchHistory
from app.repositories.base import BaseRepository


class SearchHistoryRepository(BaseRepository[SearchHistory]):
    model = SearchHistory

    searchable_fields = ("query",)
    sortable_fields = ("created_at", "result_count")
    filterable_fields = ("user_id", "had_results", "scope")
    default_sort_field = "created_at"
