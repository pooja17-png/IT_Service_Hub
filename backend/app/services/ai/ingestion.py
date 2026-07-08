"""
Ingestion service — build and maintain the vector store from the corpus.

Ingestion is the bridge from the governed content modules to the AI engine's
retrievable knowledge. For each **published** knowledge unit it:

1. extracts the unit's text into one or more *source segments* (a segment carries
   its own text and an optional locator, e.g. a transcript timecode),
2. chunks each segment into embedding-sized windows,
3. embeds the chunks, and
4. atomically replaces that source's rows in the vector store.

Only ``PUBLISHED`` units are ingested — the same rule the unified search
enforces — so drafts and archived content are never citable by the AI. When a
unit leaves the published set (archived, unpublished, deleted) its chunks are
purged via :meth:`remove_source`, so the store never serves stale citations.

The service exposes both a **full reindex** (rebuild everything — used by the
seed/admin "reindex" action) and **per-source** ingest/remove hooks the content
services can call on publish/unpublish to keep the index live.
"""

from __future__ import annotations

import uuid
from collections.abc import Iterable
from dataclasses import dataclass

from sqlalchemy.ext.asyncio import AsyncSession

from app.db.base_class import ContentStatus
from app.models.ai import AIDocumentChunk
from app.repositories.ai import AIDocumentChunkRepository
from app.repositories.alert import ITAlertRepository
from app.repositories.knowledge import KnowledgeArticleRepository
from app.repositories.newsletter import NewsletterRepository
from app.repositories.query import ListQuery
from app.repositories.video import TrainingVideoRepository
from app.services.ai.chunking import chunk_text
from app.services.ai.embeddings import EmbeddingModel, get_embedder

# The four ingestible content types (the AI corpus / data sources).
SOURCE_TYPES = ("article", "video", "newsletter", "alert")

# Batch size for pulling published rows per type during a full reindex.
_PAGE = 200


@dataclass(frozen=True, slots=True)
class SourceSegment:
    """A named piece of a source document to be chunked independently.

    ``locator`` is an optional in-source position (e.g. a transcript start time)
    propagated onto every chunk so a citation can deep-link to the exact spot.
    """

    text: str
    locator: str | None = None


@dataclass(frozen=True, slots=True)
class IngestResult:
    """Outcome of an ingest run — surfaced to the admin reindex endpoint."""

    sources: int
    chunks: int


class IngestionService:
    """Extract → chunk → embed → store the published corpus."""

    def __init__(
        self, session: AsyncSession, *, embedder: EmbeddingModel | None = None
    ) -> None:
        self._session = session
        self._chunks = AIDocumentChunkRepository(session)
        self._articles = KnowledgeArticleRepository(session)
        self._videos = TrainingVideoRepository(session)
        self._newsletters = NewsletterRepository(session)
        self._alerts = ITAlertRepository(session)
        self._embedder = embedder or get_embedder()

    # --- public API ---------------------------------------------------------
    async def reindex_all(self) -> IngestResult:
        """Rebuild the entire vector store from all published content."""
        total_sources = 0
        total_chunks = 0
        for source_type in SOURCE_TYPES:
            for entity in await self._published_entities(source_type):
                n = await self._ingest_entity(source_type, entity)
                if n:
                    total_sources += 1
                    total_chunks += n
        return IngestResult(sources=total_sources, chunks=total_chunks)

    async def ingest_source(self, source_type: str, source_id: uuid.UUID) -> int:
        """(Re)ingest one source by id. Removes its chunks if it is no longer
        published. Returns the number of chunks stored."""
        entity = await self._load_entity(source_type, source_id)
        if entity is None or entity.status is not ContentStatus.PUBLISHED:
            await self.remove_source(source_type, source_id)
            return 0
        return await self._ingest_entity(source_type, entity)

    async def remove_source(self, source_type: str, source_id: uuid.UUID) -> int:
        """Purge a source's chunks from the store (unpublish/archive/delete)."""
        return await self._chunks.delete_source(source_type, source_id)

    async def store_size(self) -> int:
        return await self._chunks.total_chunks()

    # --- internals ----------------------------------------------------------
    async def _ingest_entity(self, source_type: str, entity) -> int:
        segments = self._segments_for(source_type, entity)
        title = getattr(entity, "title", "") or ""
        chunk_rows: list[AIDocumentChunk] = []
        index = 0
        # Collect chunk texts first, embed as one batch (far fewer model calls).
        pending: list[tuple[str, str | None]] = []
        for segment in segments:
            for tc in chunk_text(segment.text):
                pending.append((tc.text, segment.locator))
        if not pending:
            await self._chunks.replace_source(source_type, entity.id, [])
            return 0

        vectors = self._embedder.embed_batch([text for text, _ in pending])
        for (text, locator), vector in zip(pending, vectors, strict=True):
            chunk_rows.append(
                AIDocumentChunk(
                    source_type=source_type,
                    source_id=entity.id,
                    source_title=title[:300],
                    chunk_index=index,
                    content=text,
                    locator=locator,
                    embedding=vector,
                )
            )
            index += 1

        return await self._chunks.replace_source(source_type, entity.id, chunk_rows)

    @staticmethod
    def _segments_for(source_type: str, entity) -> list[SourceSegment]:
        """Map a content entity to the text segments to embed.

        Title + summary are always included as a lead segment (they carry the
        strongest topical signal); the body/transcript follows. Videos emit one
        segment per transcript line so citations can carry a timecode locator.
        """
        title = getattr(entity, "title", "") or ""
        summary = getattr(entity, "summary", "") or ""
        lead = f"{title}\n{summary}".strip()
        segments: list[SourceSegment] = []
        if lead:
            segments.append(SourceSegment(text=lead))

        if source_type == "video":
            for seg in getattr(entity, "transcript", []) or []:
                if seg.text and seg.text.strip():
                    segments.append(
                        SourceSegment(text=seg.text, locator=str(seg.start_seconds))
                    )
        else:
            body = getattr(entity, "body", "") or ""
            if body.strip():
                segments.append(SourceSegment(text=body))
        return segments

    async def _published_entities(self, source_type: str) -> Iterable:
        repo = self._repo_for(source_type)
        collected: list = []
        offset = 0
        while True:
            page = ListQuery(
                offset=offset,
                limit=_PAGE,
                filters={"status": ContentStatus.PUBLISHED},
            )
            rows, total = await repo.paginate(page)
            collected.extend(rows)
            offset += _PAGE
            if offset >= total or not rows:
                break
        return collected

    async def _load_entity(self, source_type: str, source_id: uuid.UUID):
        return await self._repo_for(source_type).get(source_id)

    def _repo_for(self, source_type: str):
        match source_type:
            case "article":
                return self._articles
            case "video":
                return self._videos
            case "newsletter":
                return self._newsletters
            case "alert":
                return self._alerts
        raise ValueError(f"Unknown source type: {source_type}")
