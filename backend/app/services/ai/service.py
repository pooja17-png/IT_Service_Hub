"""
AIService — the public entry point for the Enterprise AI Engine.

Everything below this class is a component (retriever, provider, pipeline,
memory, ingestion); this is where they compose into the single ``ask`` operation
the API calls and where the product-level guarantees are assembled:

* runs the RAG pipeline over conversation memory,
* builds the **full response envelope** — answer, confidence, sources, related
  articles/videos, follow-up questions,
* enforces the **low-confidence policy**: when the engine can't answer reliably
  it never invents; it explains that, recommends the closest related resources,
  and offers to raise a support ticket,
* persists the turn to conversation memory and appends the analytics query log,
* times the whole thing for the "average response time" metric.

The engine only ever answers from the vector store built by
:class:`IngestionService`, so the anti-hallucination boundary holds end-to-end.
"""

from __future__ import annotations

import time
import uuid

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.models.ai import AIQueryLog
from app.models.user import User
from app.repositories.ai import AIQueryLogRepository
from app.schemas.ai import (
    AIAnswer,
    RelatedResource,
    Source,
)
from app.services.ai.graph import Citation, RAGPipeline, RAGResult
from app.services.ai.memory import ConversationMemory
from app.services.ai.providers.factory import get_llm_provider
from app.services.ai.retriever import RetrievedChunk, Retriever

_LOW_CONFIDENCE_GUIDANCE = (
    "I couldn't find a reliable answer to this in the knowledge base. I've listed "
    "the closest related resources below. If they don't help, you can raise a "
    "support ticket and a member of the IT team will follow up."
)


class AIService:
    """Orchestrate a grounded, cited, memory-aware answer to a question."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session
        self._retriever = Retriever(session)
        self._provider = get_llm_provider()
        self._pipeline = RAGPipeline(self._retriever, self._provider)
        self._memory = ConversationMemory(session)
        self._logs = AIQueryLogRepository(session)

    async def ask(
        self,
        question: str,
        *,
        user: User | None,
        conversation_id: uuid.UUID | None = None,
        scope: list[str] | None = None,
    ) -> AIAnswer:
        started = time.perf_counter()
        question = question.strip()

        conversation = await self._memory.get_or_create(
            conversation_id, user.id if user else None, question
        )
        history = await self._memory.history(conversation.id)
        await self._memory.record_user(conversation.id, question)

        result = await self._pipeline.run(
            question, history=history, source_types=scope
        )

        response_ms = int((time.perf_counter() - started) * 1000)
        envelope = self._build_envelope(
            conversation.id, question, result, response_ms
        )

        # Persist the assistant turn (with full envelope) and the analytics log.
        message = await self._memory.record_assistant(
            conversation.id, envelope.answer, envelope.model_dump(mode="json")
        )
        envelope.message_id = message.id
        await self._log_query(user, conversation.id, question, result, response_ms)
        return envelope

    # --- envelope assembly --------------------------------------------------
    def _build_envelope(
        self,
        conversation_id: uuid.UUID,
        question: str,
        result: RAGResult,
        response_ms: int,
    ) -> AIAnswer:
        sources = [self._to_source(c) for c in result.citations]
        related_articles, related_videos = self._related(result.chunks, result.citations)

        # Low-confidence / refusal policy: never invent. Explain + recommend +
        # offer a ticket. This fires both on hard refusal (answered=False) and on
        # an answer that came back under the confidence bar.
        low = result.low_confidence or not result.answered
        guidance = None
        can_raise_ticket = False
        if not result.answered or result.confidence < settings.ai.min_confidence:
            guidance = _LOW_CONFIDENCE_GUIDANCE
            can_raise_ticket = True

        return AIAnswer(
            conversation_id=conversation_id,
            message_id=uuid.uuid4(),  # replaced with the persisted id by caller
            question=question,
            answer=result.answer,
            confidence=result.confidence,
            answered=result.answered,
            low_confidence=low,
            sources=sources,
            related_articles=related_articles,
            related_videos=related_videos,
            followups=result.followups,
            can_raise_ticket=can_raise_ticket,
            guidance=guidance,
            provider=result.provider,
            response_ms=response_ms,
        )

    @staticmethod
    def _to_source(citation: Citation) -> Source:
        return Source(
            ref=citation.ref,
            type=citation.source_type,
            id=uuid.UUID(citation.source_id),
            title=citation.title,
            locator=citation.locator,
            score=round(citation.score, 3),
            snippet=citation.snippet,
        )

    @staticmethod
    def _related(
        chunks: list[RetrievedChunk], citations: list[Citation]
    ) -> tuple[list[RelatedResource], list[RelatedResource]]:
        """Related articles/videos drawn from retrieved chunks.

        These double as the fallback recommendations on a low-confidence answer:
        even when we can't answer, the closest content is still surfaced. We keep
        the best-scoring unique source per id and split by type; videos and
        articles get their own lists (the response calls them out separately).
        """
        cited_keys = {(c.source_type, c.source_id) for c in citations}
        best: dict[tuple[str, str], RetrievedChunk] = {}
        for chunk in chunks:
            key = (chunk.source_type, chunk.source_id)
            if key not in best or chunk.score > best[key].score:
                best[key] = chunk

        articles: list[RelatedResource] = []
        videos: list[RelatedResource] = []
        for (stype, sid), chunk in sorted(
            best.items(), key=lambda kv: kv[1].score, reverse=True
        ):
            resource = RelatedResource(
                type=stype,
                id=uuid.UUID(sid),
                title=chunk.source_title,
                score=round(chunk.score, 3),
            )
            # A cited article is already listed under sources; still surface it as
            # related for videos (a different medium the user may prefer).
            if stype == "article" and (stype, sid) not in cited_keys:
                articles.append(resource)
            elif stype == "video":
                videos.append(resource)
        return articles[:5], videos[:5]

    async def _log_query(
        self,
        user: User | None,
        conversation_id: uuid.UUID,
        question: str,
        result: RAGResult,
        response_ms: int,
    ) -> AIQueryLog:
        return await self._logs.add(
            AIQueryLog(
                user_id=user.id if user else None,
                conversation_id=conversation_id,
                question=question,
                question_norm=question.lower().strip()[:500],
                confidence=result.confidence,
                answered=result.answered,
                low_confidence=result.low_confidence,
                sources_used=len(result.citations),
                top_score=result.top_score,
                response_ms=response_ms,
                provider=result.provider,
            )
        )

    # --- conversation reads -------------------------------------------------
    async def get_conversation(self, conversation_id: uuid.UUID):
        return await self._memory._repo.get(conversation_id)
