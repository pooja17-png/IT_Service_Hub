"""
Newsletter model.

A newsletter issue is a governed knowledge unit (FR-U6, FR-AD5): it shares the
lifecycle/category/tags of every content type and adds issue-specific fields —
an issue number, a body, topics, and a publish/scheduled date. Archived issues
remain searchable, matching the "Newsletter archived + searchable" outcome in
the blueprint's content lifecycle.
"""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Table, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base_class import (
    Base,
    ContentLifecycleMixin,
    JSONColumn,
    SoftDeleteMixin,
    TimestampMixin,
    UUIDPrimaryKeyMixin,
)

if TYPE_CHECKING:
    from app.models.taxonomy import Category, Tag

newsletter_tags = Table(
    "newsletter_tags",
    Base.metadata,
    Column(
        "newsletter_id",
        ForeignKey("newsletter.id", ondelete="CASCADE"),
        primary_key=True,
    ),
    Column("tag_id", ForeignKey("tag.id", ondelete="CASCADE"), primary_key=True),
)


class Newsletter(
    UUIDPrimaryKeyMixin,
    TimestampMixin,
    SoftDeleteMixin,
    ContentLifecycleMixin,
    Base,
):
    """A governed newsletter issue."""

    title: Mapped[str] = mapped_column(String(300), index=True, nullable=False)
    summary: Mapped[str] = mapped_column(String(1000), nullable=False, default="")
    body: Mapped[str] = mapped_column(Text, nullable=False, default="")

    # Sequential issue number (unique when set); nullable for drafts pre-numbering.
    issue_number: Mapped[int | None] = mapped_column(Integer, index=True, nullable=True)
    # High-level topics teased on the card (list of strings).
    topics: Mapped[list[str] | None] = mapped_column(JSONColumn, nullable=True)
    read_time_minutes: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    cover_url: Mapped[str | None] = mapped_column(String(1000), nullable=True)

    # When this issue is/was published (may be in the future when scheduled).
    publish_date: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    owner_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("user.id", ondelete="SET NULL"), index=True, nullable=True
    )
    category_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("category.id", ondelete="SET NULL"), index=True, nullable=True
    )
    category: Mapped[Category | None] = relationship(lazy="selectin")
    tags: Mapped[list[Tag]] = relationship(secondary=newsletter_tags, lazy="selectin")

    def __repr__(self) -> str:  # pragma: no cover - debug helper
        return f"<Newsletter #{self.issue_number} {self.title!r}>"
