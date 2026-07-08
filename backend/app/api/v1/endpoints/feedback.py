"""Feedback endpoints — submit (any user) + triage (admin)."""

from __future__ import annotations

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Query, status

from app.api.deps import CurrentUserDep, FeedbackServiceDep, require_permission
from app.models.feedback import FeedbackRating
from app.schemas.common import Envelope, ListParams, Page
from app.schemas.engagement import FeedbackCreate, FeedbackRead

router = APIRouter()

ListParamsDep = Annotated[ListParams, Depends()]
_MODERATE = Depends(require_permission("feedback:moderate"))


@router.post(
    "", response_model=Envelope[FeedbackRead], status_code=status.HTTP_201_CREATED
)
async def submit_feedback(
    payload: FeedbackCreate, user: CurrentUserDep, service: FeedbackServiceDep
) -> Envelope[FeedbackRead]:
    feedback = await service.submit(payload, user)
    return Envelope(data=FeedbackRead.model_validate(feedback))


@router.get("", response_model=Envelope[Page[FeedbackRead]], dependencies=[_MODERATE])
async def list_feedback(
    _user: CurrentUserDep,
    service: FeedbackServiceDep,
    params: ListParamsDep,
    content_type: str | None = Query(default=None),
    rating: FeedbackRating | None = Query(default=None),
    resolved: bool | None = Query(default=None),
) -> Envelope[Page[FeedbackRead]]:
    """Admin feedback triage list (filter by type/rating/resolved)."""
    query = params.to_query(content_type=content_type, rating=rating, resolved=resolved)
    items, total = await service.list(query)
    page = Page.build([FeedbackRead.model_validate(f) for f in items], total, params)
    return Envelope(data=page)


@router.post(
    "/{feedback_id}/resolve",
    response_model=Envelope[FeedbackRead],
    dependencies=[_MODERATE],
)
async def resolve_feedback(
    feedback_id: uuid.UUID, user: CurrentUserDep, service: FeedbackServiceDep
) -> Envelope[FeedbackRead]:
    feedback = await service.resolve(feedback_id, user)
    return Envelope(data=FeedbackRead.model_validate(feedback))
