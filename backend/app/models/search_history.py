"""
Search history model — a user's past queries.

Every search a user runs is recorded here (per Blueprint §17 demand signals and
the "closed feedback loop"). Beyond letting a user revisit recent searches, the
aggregate feeds the analytics that tell IT what employees struggle with and where
content gaps are. ``result_count`` and ``had_results`` make "searches that
returned nothing" — the strongest gap signal — trivially queryable.
"""

from __future__ import annotations

import uuid

from sqlalchemy import Boolean, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base_class import (
    Base,
    SoftDeleteMixin,
    TimestampMixin,
    UUIDPrimaryKeyMixin,
)


class SearchHistory(UUIDPrimaryKeyMixin, TimestampMixin, SoftDeleteMixin, Base):
    """One recorded search query and its outcome."""

    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("user.id", ondelete="CASCADE"), index=True, nullable=False
    )
    query: Mapped[str] = mapped_column(String(300), index=True, nullable=False)
    # Optional content-type scope the search was restricted to ("article", …).
    scope: Mapped[str | None] = mapped_column(String(30), nullable=True)
    result_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    had_results: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    def __repr__(self) -> str:  # pragma: no cover - debug helper
        return f"<SearchHistory user={self.user_id} q={self.query!r}>"
