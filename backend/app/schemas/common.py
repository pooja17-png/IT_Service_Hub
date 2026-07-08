"""
Cross-cutting schema building blocks: the response envelope, pagination, and the
canonical error shape.

Every API response uses the same envelope so the frontend has one predictable
contract regardless of endpoint (the "Consistent Response Models" API standard).
Success:

    {"success": true, "data": <payload>, "meta": {...}}

Error (produced by the exception handlers):

    {"success": false, "error": {"code": "...", "message": "...", "details": [...]}}
"""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Generic, TypeVar

from pydantic import BaseModel, ConfigDict, Field

from app.repositories.query import ListQuery, SortDirection

DataT = TypeVar("DataT")


class AppModel(BaseModel):
    """Base for all schemas: reads from ORM attributes, trims incidental whitespace."""

    model_config = ConfigDict(from_attributes=True, str_strip_whitespace=True)


class ResponseMeta(AppModel):
    """Non-payload metadata attached to every successful response."""

    request_id: str | None = None
    timestamp: datetime = Field(default_factory=lambda: datetime.now(tz=timezone.utc))


class Envelope(AppModel, Generic[DataT]):
    """Standard success envelope wrapping a typed ``data`` payload."""

    success: bool = True
    data: DataT
    meta: ResponseMeta = Field(default_factory=ResponseMeta)


class PageParams(AppModel):
    """Standard pagination query parameters (offset/limit)."""

    page: int = Field(default=1, ge=1, description="1-based page number.")
    page_size: int = Field(default=20, ge=1, le=100, description="Items per page (max 100).")

    @property
    def offset(self) -> int:
        return (self.page - 1) * self.page_size

    @property
    def limit(self) -> int:
        return self.page_size


class ListParams(PageParams):
    """Standard list query parameters: pagination + search + sort.

    A superset of :class:`PageParams` that every collection endpoint accepts, so
    filtering/searching/sorting/pagination look identical across all modules.
    Module-specific exact-match filters (``status``, ``category``, …) are
    declared on each endpoint and merged in via :meth:`to_query`.

    Note: ``sort`` is validated against the repository's whitelist at query time,
    so an unknown column degrades to the default rather than erroring here.
    """

    search: str | None = Field(
        default=None,
        max_length=200,
        description="Free-text search across the resource's searchable fields.",
    )
    sort: str | None = Field(
        default=None,
        max_length=50,
        description="Field to sort by (whitelisted per resource).",
    )
    order: str = Field(
        default="desc",
        pattern="^(asc|desc)$",
        description="Sort direction: 'asc' or 'desc'.",
    )

    def to_query(self, **filters: object) -> ListQuery:
        """Build the repository :class:`ListQuery`, folding in exact filters."""
        clean = {k: v for k, v in filters.items() if v is not None}
        return ListQuery(
            offset=self.offset,
            limit=self.limit,
            search=self.search,
            sort_by=self.sort,
            sort_direction=SortDirection.parse(self.order),
            filters=clean,
        )


class Page(AppModel, Generic[DataT]):
    """A paginated collection of items plus the totals needed to render paging."""

    items: list[DataT]
    total: int
    page: int
    page_size: int

    @property
    def pages(self) -> int:
        if self.page_size == 0:
            return 0
        return (self.total + self.page_size - 1) // self.page_size

    @classmethod
    def build(
        cls, items: list[DataT], total: int, params: PageParams
    ) -> Page[DataT]:
        """Assemble a page from repository results and the request's paging."""
        return cls(
            items=items,
            total=total,
            page=params.page,
            page_size=params.page_size,
        )


class ErrorDetail(AppModel):
    """A single field-level or contextual error entry."""

    field: str | None = None
    message: str


class ErrorBody(AppModel):
    """The ``error`` object inside an error response."""

    code: str
    message: str
    details: list[ErrorDetail] = Field(default_factory=list)


class ErrorResponse(AppModel):
    """Canonical error envelope emitted by the global exception handlers."""

    success: bool = False
    error: ErrorBody
    meta: ResponseMeta = Field(default_factory=ResponseMeta)


class MessageResponse(AppModel):
    """Simple ``{"message": ...}`` payload for actions with no resource body."""

    message: str
