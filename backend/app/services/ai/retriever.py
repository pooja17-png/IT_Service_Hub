"""
Retriever — semantic search over the vector store, producing grounding + citations.

The retriever is the heart of the anti-hallucination design: it is the *only*
source of knowledge the generator is allowed to use. It embeds the question,
runs a nearest-neighbour search over the chunk store (pgvector on Postgres,
numpy cosine on SQLite — transparently), applies a relevance floor, and returns
:class:`RetrievedChunk` objects that carry both the text (for the prompt) and the
provenance needed to build a :class:`Citation`.

Because it deals in normalized cosine scores in [0, 1], the retriever also
computes the retrieval-quality signals the pipeline turns into a confidence
score and the analytics layer turns into knowledge-gap detection.
"""

from __future__ import annotations

from dataclasses import dataclass

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.models.ai import AIDocumentChunk
from app.repositories.ai import AIDocumentChunkRepository
from app.services.ai.embeddings import EmbeddingModel, get_embedder


@dataclass(slots=True)
class RetrievedChunk:
    """A chunk returned by retrieval, with its similarity score and provenance."""

    chunk_id: str
    source_type: str
    source_id: str
    source_title: str
    content: str
    locator: str | None
    score: float

    @classmethod
    def from_row(cls, chunk: AIDocumentChunk, score: float) -> RetrievedChunk:
        return cls(
            chunk_id=str(chunk.id),
            source_type=chunk.source_type,
            source_id=str(chunk.source_id),
            source_title=chunk.source_title,
            content=chunk.content,
            locator=chunk.locator,
            score=score,
        )


class Retriever:
    """Embed a query and fetch the most relevant grounding chunks."""

    def __init__(
        self, session: AsyncSession, *, embedder: EmbeddingModel | None = None
    ) -> None:
        self._repo = AIDocumentChunkRepository(session)
        self._embedder = embedder or get_embedder()

    async def retrieve(
        self,
        query: str,
        *,
        top_k: int | None = None,
        min_score: float | None = None,
        source_types: list[str] | None = None,
    ) -> list[RetrievedChunk]:
        """Return relevant chunks for ``query``, best-first, above the score floor.

        Retrieves a slightly wider candidate set than ``top_k`` and then keeps
        only those clearing ``min_score`` — so a weakly-matching query correctly
        returns *few or zero* chunks (which the pipeline reads as "no reliable
        answer") instead of always padding to ``top_k`` with noise.
        """
        k = top_k or settings.ai.retrieval_top_k
        floor = settings.ai.retrieval_min_score if min_score is None else min_score
        query = (query or "").strip()
        if not query:
            return []

        embedding = self._embedder.embed(query)
        pairs = await self._repo.search(
            embedding, top_k=k, source_types=source_types
        )
        kept = [
            RetrievedChunk.from_row(chunk, score)
            for chunk, score in pairs
            if score >= floor
        ]
        return kept[:k]
