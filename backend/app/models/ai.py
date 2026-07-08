"""
Enterprise AI Engine models — vector store, conversation memory, query log.

These four tables back the RAG engine:

* :class:`AIDocumentChunk` — the **vector store**. Every published knowledge unit
  (article, video transcript, newsletter, alert) is chunked and embedded; each
  chunk row keeps the text, its embedding, and a back-reference to the source so
  a retrieved chunk can be turned into a citation. This is the *only* corpus the
  AI is allowed to answer from — the anti-hallucination boundary is enforced by
  never letting the model see anything but retrieved chunks.

* :class:`AIConversation` / :class:`AIMessage` — **conversation memory**. A
  session groups turns; each turn stores the question, the grounded answer, the
  confidence, and the citations/related resources as a JSON envelope so a
  conversation can be replayed and prior turns fed back as context.

* :class:`AIQueryLog` — the **analytics spine**. One append-only row per answered
  question capturing confidence, latency, whether it was answered or refused, and
  the retrieval scores — the raw signal the admin AI-analytics portal aggregates
  into popular/failed/low-confidence questions and knowledge gaps.

Portability note
----------------
The embedding column uses pgvector's ``Vector`` type on Postgres (native,
indexable KNN) and falls back to a portable JSON array on other backends (the
SQLite test suite). See :data:`EmbeddingColumn`. Application code never depends on
which variant is active — the retriever chooses its query strategy from the live
dialect.
"""

from __future__ import annotations

import uuid

from pgvector.sqlalchemy import Vector
from sqlalchemy import Float, ForeignKey, Integer, String, Text, types
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.config import settings
from app.db.base_class import (
    Base,
    JSONColumn,
    TimestampMixin,
    UUIDPrimaryKeyMixin,
)

# Embedding storage. On Postgres this is a real ``vector(N)`` column that pgvector
# can index and run ``<=>`` cosine-distance KNN against. On every other backend
# (notably the in-memory SQLite the test suite uses) it degrades to a JSON array
# of floats, which the retriever scans with numpy cosine similarity. Same column,
# same Python value (a ``list[float]``); only the physical type and query path
# differ — mirroring how ``JSONColumn`` handles JSONB-vs-JSON.
EmbeddingColumn = types.JSON().with_variant(
    Vector(settings.ai.embedding_dimension), "postgresql"
)


class AIDocumentChunk(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """One embedded slice of a source knowledge unit — a vector-store row."""

    # Pin the table name: the CamelCase→snake derivation renders the "AI" acronym
    # as ``a_i_…``; pin the clean ``ai_…`` the migration and FKs reference.
    __tablename__ = "ai_document_chunk"

    # --- provenance (turns a retrieved chunk into a citation) --------------
    #: Which content type this chunk came from: "article" | "video" |
    #: "newsletter" | "alert". Matches the project-wide CONTENT_TYPES vocab.
    source_type: Mapped[str] = mapped_column(String(30), index=True, nullable=False)
    #: The id of the owning content row (e.g. the KnowledgeArticle id).
    source_id: Mapped[uuid.UUID] = mapped_column(index=True, nullable=False)
    #: Human title of the source, denormalized so a citation needs no extra join.
    source_title: Mapped[str] = mapped_column(String(300), nullable=False, default="")

    #: Position of this chunk within the source document (0-based), for ordering
    #: and stable de-duplication when the same source is re-ingested.
    chunk_index: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    #: The chunk text the model actually reads and the citation quotes from.
    content: Mapped[str] = mapped_column(Text, nullable=False)

    #: Optional locator inside the source (e.g. a transcript timecode "125" so the
    #: citation can deep-link to the moment in the video).
    locator: Mapped[str | None] = mapped_column(String(100), nullable=True)

    #: The embedding vector. See :data:`EmbeddingColumn` for the portability story.
    embedding: Mapped[list[float] | None] = mapped_column(EmbeddingColumn, nullable=True)

    def __repr__(self) -> str:  # pragma: no cover - debug helper
        return (
            f"<AIDocumentChunk {self.source_type}:{self.source_id} "
            f"#{self.chunk_index}>"
        )


class AIConversation(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """A single AI chat session — the container for conversation memory."""

    __tablename__ = "ai_conversation"

    #: Owner of the conversation (nullable for anonymous sessions).
    user_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("user.id", ondelete="SET NULL"), index=True, nullable=True
    )
    #: Short, human-friendly label (usually the first question, truncated).
    title: Mapped[str] = mapped_column(String(300), nullable=False, default="New conversation")

    messages: Mapped[list[AIMessage]] = relationship(
        back_populates="conversation",
        lazy="selectin",
        cascade="all, delete-orphan",
        order_by="AIMessage.created_at",
    )

    def __repr__(self) -> str:  # pragma: no cover - debug helper
        return f"<AIConversation {self.id} title={self.title!r}>"


class AIMessage(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """One turn in a conversation: a user question or an assistant answer.

    Assistant turns carry the full grounded response envelope (confidence,
    sources, related resources, follow-ups) in ``payload`` so a conversation can
    be rehydrated exactly as it was answered — no recomputation, no drift.
    """

    __tablename__ = "ai_message"

    conversation_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("ai_conversation.id", ondelete="CASCADE"), index=True, nullable=False
    )
    #: "user" | "assistant". A closed vocabulary kept as a string (portable, and
    #: this is a high-volume append table where a native enum buys little).
    role: Mapped[str] = mapped_column(String(16), nullable=False)
    #: The message text — the question, or the assistant's answer prose.
    content: Mapped[str] = mapped_column(Text, nullable=False, default="")
    #: Assistant-only structured envelope (confidence/sources/related/followups).
    payload: Mapped[dict | None] = mapped_column(JSONColumn, nullable=True)

    conversation: Mapped[AIConversation] = relationship(back_populates="messages")

    def __repr__(self) -> str:  # pragma: no cover - debug helper
        return f"<AIMessage {self.role} conv={self.conversation_id}>"


class AIQueryLog(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """Append-only analytics record: one row per answered question.

    This is the source of truth for the admin AI-analytics portal. It is separate
    from the generic ``AnalyticsEvent`` stream because AI answers carry rich,
    query-specific metrics (confidence, retrieval quality, refusal) that deserve
    typed columns and dedicated aggregation queries (popular / failed / low-
    confidence questions, knowledge gaps, average response time).
    """

    __tablename__ = "ai_query_log"

    user_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("user.id", ondelete="SET NULL"), index=True, nullable=True
    )
    conversation_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("ai_conversation.id", ondelete="SET NULL"), index=True, nullable=True
    )

    #: The user's question (normalized-lower copy in ``question_norm`` so the
    #: "popular/failed questions" rollups group case-insensitively).
    question: Mapped[str] = mapped_column(Text, nullable=False)
    question_norm: Mapped[str] = mapped_column(String(500), index=True, nullable=False)

    #: Final answer confidence in [0, 1].
    confidence: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    #: Whether the engine produced a grounded answer (True) or refused because no
    #: reliable answer was found (False) — the core "failed question" signal.
    answered: Mapped[bool] = mapped_column(nullable=False, default=False)
    #: True when the answer cleared the retrieval bar but landed under the
    #: confidence threshold — the "low-confidence answer" signal, distinct from a
    #: hard refusal (nothing relevant retrieved at all).
    low_confidence: Mapped[bool] = mapped_column(nullable=False, default=False)

    #: Number of grounding chunks used and the best retrieval score seen — the
    #: "knowledge gap" signal (a question with zero/low retrieval means the corpus
    #: is missing content on that topic).
    sources_used: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    top_score: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)

    #: End-to-end response time in milliseconds (feeds "average response time").
    response_ms: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    #: Which LLM provider answered (so analytics can compare providers).
    provider: Mapped[str] = mapped_column(String(30), nullable=False, default="")

    def __repr__(self) -> str:  # pragma: no cover - debug helper
        return (
            f"<AIQueryLog answered={self.answered} conf={self.confidence:.2f} "
            f"q={self.question_norm[:40]!r}>"
        )
