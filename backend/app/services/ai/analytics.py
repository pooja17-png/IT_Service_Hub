"""
AI analytics service — turn the query log into admin insight.

Reads the append-only :class:`AIQueryLog` and composes the admin AI-analytics
overview: the KPI header (totals, answer rate, average response time, average
confidence) plus the four demand/quality signals the objective calls for —
popular questions, failed questions, low-confidence answers, and knowledge gaps.

It also folds in the live vector-store size so an admin can see corpus coverage
next to the questions the corpus is failing to answer. Read-only: it never writes.
"""

from __future__ import annotations

from sqlalchemy.ext.asyncio import AsyncSession

from app.repositories.ai import AIDocumentChunkRepository, AIQueryLogRepository
from app.schemas.ai import (
    AIAnalyticsOverview,
    KnowledgeGap,
    QuestionCount,
)


class AIAnalyticsService:
    def __init__(self, session: AsyncSession) -> None:
        self._logs = AIQueryLogRepository(session)
        self._chunks = AIDocumentChunkRepository(session)

    async def overview(self, *, top: int = 10) -> AIAnalyticsOverview:
        stats = await self._logs.summary_stats()
        popular = await self._logs.popular_questions(top)
        failed = await self._logs.failed_questions(top)
        low_conf = await self._logs.low_confidence_questions(top)
        gaps = await self._logs.knowledge_gaps(top)
        store_size = await self._chunks.total_chunks()

        total = int(stats["total_questions"])
        answered = int(stats["answered"])
        answer_rate = round(answered / total, 3) if total else 0.0

        return AIAnalyticsOverview(
            total_questions=total,
            answered=answered,
            refused=int(stats["refused"]),
            low_confidence=int(stats["low_confidence"]),
            answer_rate=answer_rate,
            avg_response_ms=round(stats["avg_response_ms"], 1),
            avg_confidence=round(stats["avg_confidence"], 3),
            vector_store_size=store_size,
            popular_questions=[QuestionCount(question=q, count=c) for q, c in popular],
            failed_questions=[QuestionCount(question=q, count=c) for q, c in failed],
            low_confidence_questions=[
                QuestionCount(question=q, count=c) for q, c in low_conf
            ],
            knowledge_gaps=[
                KnowledgeGap(question=q, avg_top_score=round(s, 3), times_asked=n)
                for q, s, n in gaps
            ],
        )
