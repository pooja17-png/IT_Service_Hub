"""
Unified search endpoints.

``GET /search`` runs the single unified query across the published corpus (KB
articles, videos + transcripts, newsletters, alerts) and returns one homogeneous
result list — the endpoint the frontend's global search calls. It is
authenticated-optional: a signed-in user's query is recorded to search history
and their activity timeline (feeding the analytics feedback loop), while
anonymous callers still get results.

``GET /search/history`` returns the caller's own recent searches.
"""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.api.deps import (
    CurrentUserDep,
    CurrentUserOptionalDep,
    SearchServiceDep,
)
from app.schemas.common import Envelope, ListParams, Page
from app.schemas.engagement import SearchHistoryRead
from app.schemas.search import SearchResults

router = APIRouter()

ListParamsDep = Annotated[ListParams, Depends()]


@router.get("", response_model=Envelope[SearchResults])
async def unified_search(
    user: CurrentUserOptionalDep,
    service: SearchServiceDep,
    q: str = Query(min_length=1, max_length=200, description="Search query."),
    scope: str | None = Query(
        default=None,
        pattern="^(article|video|newsletter|alert)$",
        description="Restrict to one content type.",
    ),
) -> Envelope[SearchResults]:
    results = await service.search(q, scope=scope, user=user)
    return Envelope(data=results)


@router.get("/history", response_model=Envelope[Page[SearchHistoryRead]])
async def search_history(
    user: CurrentUserDep, service: SearchServiceDep, params: ListParamsDep
) -> Envelope[Page[SearchHistoryRead]]:
    items, total = await service.history_for_user(user, params.to_query())
    page = Page.build([SearchHistoryRead.model_validate(h) for h in items], total, params)
    return Envelope(data=page)
