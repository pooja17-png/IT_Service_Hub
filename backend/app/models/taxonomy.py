"""
Shared taxonomy — Categories and Tags.

The blueprint's content model is "one corpus, many types" where **everything is
categorized and tagged** (§11.2). Category and Tag are therefore first-class,
shared vocabularies: a single ``Category`` / ``Tag`` table is referenced by every
content type (articles, videos, newsletters, alerts) rather than each module
inventing its own. This keeps browse/filter facets consistent across the portal
and lets the unified search treat a category or tag uniformly regardless of which
content type a result came from.

* A **Category** is a single-select, browsable bucket (e.g. "Network/VPN"). Each
  content type carries an optional ``category_id`` FK to it.
* A **Tag** is a free-form, many-to-many label. Each content type has its own
  join table to ``Tag`` (declared alongside that content model) — separate join
  tables preserve referential integrity while sharing the tag vocabulary.
"""

from __future__ import annotations

from sqlalchemy import String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base_class import (
    Base,
    SoftDeleteMixin,
    TimestampMixin,
    UUIDPrimaryKeyMixin,
)


class Category(UUIDPrimaryKeyMixin, TimestampMixin, SoftDeleteMixin, Base):
    """A browsable content category shared across all knowledge-unit types."""

    # Stable machine value used for filtering (e.g. "network-vpn"); unique.
    slug: Mapped[str] = mapped_column(String(80), unique=True, index=True, nullable=False)
    # Human label shown in the sidebar/filters (e.g. "Network & VPN").
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)

    def __repr__(self) -> str:  # pragma: no cover - debug helper
        return f"<Category {self.slug}>"


class Tag(UUIDPrimaryKeyMixin, TimestampMixin, SoftDeleteMixin, Base):
    """A free-form label attachable (many-to-many) to any content type."""

    slug: Mapped[str] = mapped_column(String(80), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(80), nullable=False)

    def __repr__(self) -> str:  # pragma: no cover - debug helper
        return f"<Tag {self.slug}>"
