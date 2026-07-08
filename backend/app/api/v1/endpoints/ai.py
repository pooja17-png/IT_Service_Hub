"""
Enterprise AI Engine endpoints.

User surface:

* ``POST /ai/ask`` — ask a grounded question and get the full answer envelope
  (answer, confidence, sources, related articles/videos, follow-ups; on low
  confidence, an honest explanation + the offer to raise a support ticket).
* ``GET  /ai/conversations/{id}`` — replay a conversation with its turns.

Admin surface (permission-gated):

* ``POST /ai/reindex`` — (re)build the vector store from the published corpus.
* ``GET  /ai/analytics`` — the AI-analytics dashboard (popular / failed /
  low-confidence questions, knowledge gaps, average response time, KPIs).

Asking is authenticated-optional (mirrors unified search): a signed-in user's
questions attach to their conversations and query log, anonymous callers still
get grounded answers.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends

from app.api.deps import (
    AIAnalyticsServiceDep,
    AIServiceDep,
    CurrentUserOptionalDep,
    IngestionServiceDep,
    require_permission,
)
from app.core.errors import NotFoundError
from app.schemas.ai import (
    AIAnalyticsOverview,
    AIAnswer,
    AIConversationRead,
    AskRequest,
    ReindexResult,
)
from app.schemas.common import Envelope

router = APIRouter()

_MANAGE = Depends(require_permission("content:manage"))
_ANALYTICS = Depends(require_permission("analytics:read"))


@router.post("/ask", response_model=Envelope[AIAnswer])
async def ask(
    payload: AskRequest,
    user: CurrentUserOptionalDep,
    service: AIServiceDep,
) -> Envelope[AIAnswer]:
    """Answer a question from the enterprise knowledge base only."""
    answer = await service.ask(
        payload.question,
        user=user,
        conversation_id=payload.conversation_id,
        scope=payload.scope,
    )
    return Envelope(data=answer)


@router.get(
    "/conversations/{conversation_id}",
    response_model=Envelope[AIConversationRead],
)
async def get_conversation(
    conversation_id: str,
    _user: CurrentUserOptionalDep,
    service: AIServiceDep,
) -> Envelope[AIConversationRead]:
    """Replay a conversation and its turns."""
    import uuid

    conversation = await service.get_conversation(uuid.UUID(conversation_id))
    if conversation is None:
        raise NotFoundError("Conversation not found.")
    return Envelope(data=AIConversationRead.model_validate(conversation))


@router.post(
    "/reindex", response_model=Envelope[ReindexResult], dependencies=[_MANAGE]
)
async def reindex(
    _user: CurrentUserOptionalDep,
    service: IngestionServiceDep,
) -> Envelope[ReindexResult]:
    """Rebuild the vector store from all published content (admin)."""
    result = await service.reindex_all()
    size = await service.store_size()
    return Envelope(
        data=ReindexResult(
            sources=result.sources, chunks=result.chunks, store_size=size
        )
    )


@router.get(
    "/analytics", response_model=Envelope[AIAnalyticsOverview], dependencies=[_ANALYTICS]
)
async def analytics(
    _user: CurrentUserOptionalDep,
    service: AIAnalyticsServiceDep,
) -> Envelope[AIAnalyticsOverview]:
    """The admin AI-analytics dashboard."""
    return Envelope(data=await service.overview())
