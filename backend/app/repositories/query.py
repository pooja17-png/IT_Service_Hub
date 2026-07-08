"""
List-query primitives shared by every repository.

Filtering, searching, sorting, and pagination are the same four concerns in
every business module. Rather than re-implement them per repository (and risk
inconsistent, injection-prone query building), the API layer parses request
params into a single :class:`ListQuery`, and :meth:`BaseRepository.paginate`
consumes it. The repository stays the only place that whitelists which columns
those concerns may touch.

This module has **no** dependency on FastAPI or the ORM models — it is a plain
value object, so it can be constructed in tests and reused by the unified search.
"""

from __future__ import annotations

import enum
from dataclasses import dataclass, field
from typing import Any


class SortDirection(str, enum.Enum):
    """Sort order for a list query."""

    ASC = "asc"
    DESC = "desc"

    @classmethod
    def parse(cls, value: str | None) -> SortDirection:
        """Lenient parse: anything that isn't an explicit ``asc`` is ``desc``."""
        if value and value.lower() == cls.ASC.value:
            return cls.ASC
        return cls.DESC


@dataclass(slots=True)
class ListQuery:
    """Everything a list endpoint needs to render one page of results.

    ``filters`` are exact-match key/value pairs the repository further restricts
    to its declared ``filterable_fields`` — the API layer never gets to filter on
    an arbitrary column.
    """

    offset: int = 0
    limit: int = 20
    search: str | None = None
    sort_by: str | None = None
    sort_direction: SortDirection = SortDirection.DESC
    filters: dict[str, Any] = field(default_factory=dict)

    def with_filters(self, **extra: Any) -> ListQuery:
        """Return a copy with additional exact-match filters merged in.

        Used by services to layer scope constraints (e.g. per-user) onto the
        query the API parsed, without mutating the caller's object.
        """
        merged = {**self.filters, **{k: v for k, v in extra.items() if v is not None}}
        return ListQuery(
            offset=self.offset,
            limit=self.limit,
            search=self.search,
            sort_by=self.sort_by,
            sort_direction=self.sort_direction,
            filters=merged,
        )
