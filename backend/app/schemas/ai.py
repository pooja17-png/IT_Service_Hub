"""
AI-engine schemas — the ask/answer contract and admin analytics shapes.

The response schema is the flagship contract: every answer carries an **answer**,
a **confidence score**, **sources**, **related articles/videos**, and **suggested
follow-up questions** — and, when confidence is low, an honest explanation plus a
support-ticket offer instead of an invented answer. Keeping this shape in one
schema guarantees the frontend always receives the full, uniform envelope.
"""

from __future__ import annotations

import uuid
from datetime import datetime

from pydantic import Field

from app.schemas.common import AppModel

# Content types the AI may be scoped to (mirrors the project-wide vocabulary).
_SCOPE_PATTERN = r"^(article|video|newsletter|alert)$"


# --- request ----------------------------------------------------------------
class AskRequest(AppModel):
    """A question to the AI engine, optionally continuing a conversation."""

    question: str = Field(min_length=3, max_length=1000)
    conversation_id: uuid.UUID | None = Field(
        default=None, description="Continue an existing conversation for memory."
    )
    scope: list[str] | None = Field(
        default=None,
        description="Restrict retrieval to these content types.",
    )


# --- response building blocks -----------------------------------------------
class Source(AppModel):
    """One cited source backing the answer."""

    ref: int
    type: str
    id: uuid.UUID
    title: str
    locator: str | None = None
    score: float
    snippet: str


class RelatedResource(AppModel):
    """A related article/video surfaced alongside the answer (or as a fallback
    recommendation when confidence is low)."""

    type: str
    id: uuid.UUID
    title: str
    score: float


class AIAnswer(AppModel):
    """The full, uniform AI response envelope."""

    conversation_id: uuid.UUID
    message_id: uuid.UUID
    question: str
    answer: str
    confidence: float
    #: True when a grounded answer was produced; False when the engine refused
    #: because no reliable answer was found (see ``low_confidence`` guidance).
    answered: bool
    low_confidence: bool

    sources: list[Source] = Field(default_factory=list)
    related_articles: list[RelatedResource] = Field(default_factory=list)
    related_videos: list[RelatedResource] = Field(default_factory=list)
    followups: list[str] = Field(default_factory=list)

    #: On low confidence / refusal: an honest message and the offer to raise a
    #: support ticket instead of an invented answer.
    can_raise_ticket: bool = False
    guidance: str | None = None

    provider: str = ""
    response_ms: int = 0


# --- conversation history ----------------------------------------------------
class AIMessageRead(AppModel):
    id: uuid.UUID
    role: str
    content: str
    payload: dict | None = None
    created_at: datetime


class AIConversationRead(AppModel):
    id: uuid.UUID
    title: str
    created_at: datetime
    updated_at: datetime
    messages: list[AIMessageRead] = Field(default_factory=list)


# --- admin: ingestion --------------------------------------------------------
class ReindexResult(AppModel):
    sources: int
    chunks: int
    store_size: int


# --- admin: analytics --------------------------------------------------------
class QuestionCount(AppModel):
    question: str
    count: int


class KnowledgeGap(AppModel):
    question: str
    avg_top_score: float
    times_asked: int


class AIAnalyticsOverview(AppModel):
    """The admin AI-analytics dashboard payload."""

    total_questions: int
    answered: int
    refused: int
    low_confidence: int
    answer_rate: float
    avg_response_ms: float
    avg_confidence: float
    vector_store_size: int

    popular_questions: list[QuestionCount] = Field(default_factory=list)
    failed_questions: list[QuestionCount] = Field(default_factory=list)
    low_confidence_questions: list[QuestionCount] = Field(default_factory=list)
    knowledge_gaps: list[KnowledgeGap] = Field(default_factory=list)
