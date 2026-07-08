"""
Unified-search schemas.

The unified search returns a **single, homogeneous result shape** regardless of
which content type a hit came from — that uniform "knowledge unit" projection is
what lets the frontend render mixed results and what a future AI semantic ranker
re-scores. Each result carries a ``score`` (currently a simple lexical relevance,
later a semantic similarity) and a ``highlight`` snippet, so swapping in AI
ranking is a service change with no contract change.
"""

from __future__ import annotations

import uuid
from datetime import datetime

from pydantic import Field

from app.schemas.common import AppModel


class SearchHit(AppModel):
    """One result in the unified corpus, normalized across content types."""

    id: uuid.UUID
    type: str  # "article" | "video" | "newsletter" | "alert"
    title: str
    summary: str
    category: str | None = None
    # Relevance score (lexical today; semantic when AI search lands). Higher first.
    score: float = 0.0
    # Optional matched snippet for display (e.g. transcript line for a video).
    highlight: str | None = None
    updated_at: datetime | None = None


class SearchResults(AppModel):
    """The unified-search response payload."""

    query: str
    total: int
    hits: list[SearchHit] = Field(default_factory=list)
    # Which retrieval mode produced these results — makes the AI upgrade explicit
    # to clients and future-proofs the contract.
    mode: str = "lexical"
