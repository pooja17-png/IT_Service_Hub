"""
Knowledge Base article model.

A KB article is the primary governed knowledge unit (Blueprint FR-U4, FR-AD3). It
carries the shared governance lifecycle (draft/published/archived + version +
freshness) via :class:`ContentLifecycleMixin`, an optional shared ``Category``,
free-form ``Tag`` labels, the article body, and lightweight engagement counters.

Only ``published`` articles are eligible for the unified search and (later) the
AI corpus — enforced in the service/search layer, not the model.
"""

from __future__ import annotations

import uuid
from typing import TYPE_CHECKING

from sqlalchemy import Column, ForeignKey, Integer, String, Table, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base_class import (
    Base,
    ContentLifecycleMixin,
    SoftDeleteMixin,
    TimestampMixin,
    UUIDPrimaryKeyMixin,
)

if TYPE_CHECKING:
    from app.models.taxonomy import Category, Tag

# Article <-> Tag join. Each content type owns its join table (shared Tag vocab).
article_tags = Table(
    "article_tags",
    Base.metadata,
    Column(
        "article_id",
        ForeignKey("knowledge_article.id", ondelete="CASCADE"),
        primary_key=True,
    ),
    Column("tag_id", ForeignKey("tag.id", ondelete="CASCADE"), primary_key=True),
)


class KnowledgeArticle(
    UUIDPrimaryKeyMixin,
    TimestampMixin,
    SoftDeleteMixin,
    ContentLifecycleMixin,
    Base,
):
    """A governed knowledge-base article."""

    title: Mapped[str] = mapped_column(String(300), index=True, nullable=False)
    # One-line summary shown in list/search results and used as citation context.
    summary: Mapped[str] = mapped_column(String(1000), nullable=False, default="")
    # Full article body (markdown / rich text as a string).
    body: Mapped[str] = mapped_column(Text, nullable=False, default="")

    # Trust / engagement signals (Blueprint §14 KB cards).
    reading_time_minutes: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    view_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    helpful_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    # Governance owner (the accountable admin). Nullable so seeds/imports work.
    owner_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("user.id", ondelete="SET NULL"), index=True, nullable=True
    )

    category_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("category.id", ondelete="SET NULL"), index=True, nullable=True
    )
    category: Mapped[Category | None] = relationship(lazy="selectin")
    tags: Mapped[list[Tag]] = relationship(secondary=article_tags, lazy="selectin")

    def __repr__(self) -> str:  # pragma: no cover - debug helper
        return f"<KnowledgeArticle {self.title!r} status={self.status.value}>"
