"""
AI-engine repositories — vector store, conversation memory, and query-log
analytics.

These follow the project's repository contract (the only layer that touches the
ORM/session; no commits) and add the AI-specific queries the services need:

* :class:`AIDocumentChunkRepository` — bulk replace of a source's chunks on
  re-ingest, and the **portable nearest-neighbour search** that powers semantic
  retrieval. On Postgres the search is delegated to pgvector's indexed cosine
  operator; on other backends (SQLite tests) it loads candidate rows and scores
  them with numpy so behaviour is identical without the extension.

* :class:`AIConversationRepository` — load a conversation with its ordered turns.

* :class:`AIQueryLogRepository` — the aggregation queries behind the admin
  AI-analytics portal (popular / failed / low-confidence questions, knowledge
  gaps, average response time).
"""

from __future__ import annotations

import uuid
from collections.abc import Sequence

import numpy as np
from sqlalchemy import Float, Integer, and_, delete, func, select, type_coerce

from app.core.config import settings
from app.models.ai import (
    AIConversation,
    AIDocumentChunk,
    AIMessage,
    AIQueryLog,
)
from app.repositories.base import BaseRepository


def _cosine(query: Sequence[float], matrix: np.ndarray) -> np.ndarray:
    """Cosine similarity of ``query`` against each row of ``matrix`` → [-1, 1]."""
    q = np.asarray(query, dtype=np.float32)
    q_norm = np.linalg.norm(q)
    if q_norm == 0:
        return np.zeros(matrix.shape[0], dtype=np.float32)
    m_norm = np.linalg.norm(matrix, axis=1)
    # Guard against zero-vectors (unembedded rows) to avoid divide-by-zero.
    safe = np.where(m_norm == 0, 1.0, m_norm)
    sims = (matrix @ q) / (safe * q_norm)
    return np.where(m_norm == 0, -1.0, sims)


class AIDocumentChunkRepository(BaseRepository[AIDocumentChunk]):
    model = AIDocumentChunk

    sortable_fields = ("created_at", "chunk_index")
    filterable_fields = ("source_type", "source_id")

    def _is_postgres(self) -> bool:
        return self.session.bind is not None and self.session.bind.dialect.name == "postgresql"

    async def replace_source(
        self, source_type: str, source_id: uuid.UUID, chunks: Sequence[AIDocumentChunk]
    ) -> int:
        """Atomically replace all chunks for one source (idempotent re-ingest).

        Deleting-then-inserting keeps the vector store consistent with the
        current published content: edits, shrinks, and un-publishes never leave
        stale chunks the retriever could cite.
        """
        await self.session.execute(
            delete(AIDocumentChunk).where(
                and_(
                    AIDocumentChunk.source_type == source_type,
                    AIDocumentChunk.source_id == source_id,
                )
            )
        )
        for chunk in chunks:
            self.session.add(chunk)
        await self.session.flush()
        return len(chunks)

    async def delete_source(self, source_type: str, source_id: uuid.UUID) -> int:
        """Remove all chunks for a source (e.g. when it is archived/deleted)."""
        result = await self.session.execute(
            delete(AIDocumentChunk).where(
                and_(
                    AIDocumentChunk.source_type == source_type,
                    AIDocumentChunk.source_id == source_id,
                )
            )
        )
        return int(result.rowcount or 0)

    async def total_chunks(self) -> int:
        return await self.count()

    async def search(
        self,
        embedding: Sequence[float],
        *,
        top_k: int,
        source_types: Sequence[str] | None = None,
    ) -> list[tuple[AIDocumentChunk, float]]:
        """Return the ``top_k`` most similar chunks as ``(chunk, score)`` pairs.

        ``score`` is cosine similarity in [0, 1] (negatives clamped to 0) so it is
        directly comparable regardless of backend. On Postgres this uses
        pgvector's ``<=>`` cosine-distance operator (``similarity = 1 - distance``)
        so the KNN can ride an index; elsewhere it scans candidates in numpy.
        """
        if self._is_postgres():
            return await self._search_pgvector(embedding, top_k, source_types)
        return await self._search_numpy(embedding, top_k, source_types)

    async def _search_pgvector(
        self,
        embedding: Sequence[float],
        top_k: int,
        source_types: Sequence[str] | None,
    ) -> list[tuple[AIDocumentChunk, float]]:
        # The ORM column type is JSON-with-a-Postgres-Vector-variant, so its
        # default comparator has no pgvector operators. Coerce the column to the
        # native pgvector ``Vector`` type for THIS expression so ``cosine_distance``
        # (the ``<=>`` operator) is available and the KNN can ride the ivfflat
        # index. Import is local to keep the pgvector dependency off the SQLite path.
        from pgvector.sqlalchemy import Vector

        vector_col = type_coerce(
            AIDocumentChunk.embedding, Vector(settings.ai.embedding_dimension)
        )
        distance = vector_col.cosine_distance(list(embedding))
        similarity = (1.0 - distance).cast(Float).label("similarity")
        stmt = select(AIDocumentChunk, similarity).where(
            AIDocumentChunk.embedding.isnot(None)
        )
        if source_types:
            stmt = stmt.where(AIDocumentChunk.source_type.in_(list(source_types)))
        stmt = stmt.order_by(distance.asc()).limit(top_k)
        rows = (await self.session.execute(stmt)).all()
        return [(row[0], max(0.0, float(row[1]))) for row in rows]

    async def _search_numpy(
        self,
        embedding: Sequence[float],
        top_k: int,
        source_types: Sequence[str] | None,
    ) -> list[tuple[AIDocumentChunk, float]]:
        stmt = select(AIDocumentChunk).where(AIDocumentChunk.embedding.isnot(None))
        if source_types:
            stmt = stmt.where(AIDocumentChunk.source_type.in_(list(source_types)))
        candidates = list((await self.session.execute(stmt)).scalars().all())
        if not candidates:
            return []
        matrix = np.asarray([c.embedding for c in candidates], dtype=np.float32)
        sims = _cosine(embedding, matrix)
        order = np.argsort(-sims)[:top_k]
        return [(candidates[i], max(0.0, float(sims[i]))) for i in order]


class AIConversationRepository(BaseRepository[AIConversation]):
    model = AIConversation

    sortable_fields = ("created_at", "updated_at")
    filterable_fields = ("user_id",)
    default_sort_field = "updated_at"

    async def with_messages(self, conversation_id: uuid.UUID) -> AIConversation | None:
        """Load a conversation with its ordered turns (messages selectin-loaded)."""
        return await self.get(conversation_id)

    async def add_message(self, message: AIMessage) -> AIMessage:
        self.session.add(message)
        await self.session.flush()
        await self.session.refresh(message)
        return message

    async def recent_messages(
        self, conversation_id: uuid.UUID, limit: int
    ) -> list[AIMessage]:
        """The most recent ``limit`` turns, in chronological order (for memory)."""
        stmt = (
            select(AIMessage)
            .where(AIMessage.conversation_id == conversation_id)
            .order_by(AIMessage.created_at.desc())
            .limit(limit)
        )
        rows = list((await self.session.execute(stmt)).scalars().all())
        return list(reversed(rows))


class AIQueryLogRepository(BaseRepository[AIQueryLog]):
    model = AIQueryLog

    sortable_fields = ("created_at", "confidence", "response_ms")
    filterable_fields = ("answered", "low_confidence", "user_id")
    default_sort_field = "created_at"

    async def popular_questions(self, limit: int = 10) -> list[tuple[str, int]]:
        """Most-asked questions (grouped case-insensitively) — demand signal."""
        stmt = (
            select(AIQueryLog.question_norm, func.count())
            .group_by(AIQueryLog.question_norm)
            .order_by(func.count().desc())
            .limit(limit)
        )
        return [(r[0], int(r[1])) for r in (await self.session.execute(stmt)).all()]

    async def failed_questions(self, limit: int = 10) -> list[tuple[str, int]]:
        """Questions the engine refused (no reliable answer) — top knowledge gaps."""
        stmt = (
            select(AIQueryLog.question_norm, func.count())
            .where(AIQueryLog.answered.is_(False))
            .group_by(AIQueryLog.question_norm)
            .order_by(func.count().desc())
            .limit(limit)
        )
        return [(r[0], int(r[1])) for r in (await self.session.execute(stmt)).all()]

    async def low_confidence_questions(self, limit: int = 10) -> list[tuple[str, int]]:
        """Answered-but-shaky questions — content that exists yet reads poorly."""
        stmt = (
            select(AIQueryLog.question_norm, func.count())
            .where(AIQueryLog.low_confidence.is_(True))
            .group_by(AIQueryLog.question_norm)
            .order_by(func.count().desc())
            .limit(limit)
        )
        return [(r[0], int(r[1])) for r in (await self.session.execute(stmt)).all()]

    async def knowledge_gaps(self, limit: int = 10) -> list[tuple[str, float, int]]:
        """Questions whose best retrieval score was weak — the corpus is missing
        content on the topic. Returns ``(question, avg_top_score, times_asked)``
        ordered by how often a weak-retrieval question recurs."""
        stmt = (
            select(
                AIQueryLog.question_norm,
                func.avg(AIQueryLog.top_score),
                func.count(),
            )
            .where(AIQueryLog.answered.is_(False))
            .group_by(AIQueryLog.question_norm)
            .order_by(func.count().desc())
            .limit(limit)
        )
        return [
            (r[0], float(r[1] or 0.0), int(r[2]))
            for r in (await self.session.execute(stmt)).all()
        ]

    async def summary_stats(self) -> dict[str, float]:
        """Aggregate KPIs for the analytics header: totals, answer/refusal rates,
        and average response time."""
        # Cast boolean → Integer before summing: Postgres refuses a direct
        # boolean→float cast (``cannot cast type boolean to double precision``),
        # while integer works on both Postgres and the SQLite test backend.
        stmt = select(
            func.count(),
            func.sum(func.cast(AIQueryLog.answered, Integer)),
            func.sum(func.cast(AIQueryLog.low_confidence, Integer)),
            func.avg(AIQueryLog.response_ms),
            func.avg(AIQueryLog.confidence),
        )
        total, answered, low_conf, avg_ms, avg_conf = (
            await self.session.execute(stmt)
        ).one()
        total = int(total or 0)
        return {
            "total_questions": float(total),
            "answered": float(answered or 0),
            "refused": float(total - int(answered or 0)),
            "low_confidence": float(low_conf or 0),
            "avg_response_ms": float(avg_ms or 0.0),
            "avg_confidence": float(avg_conf or 0.0),
        }
