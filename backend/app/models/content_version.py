"""
Content version history — an immutable snapshot per content revision.

The blueprint requires knowledge versioning and freshness (FR-AD3, §11.1
"Version / Freshness"). Rather than a bespoke history table per content type,
``ContentVersion`` is a generic, append-only snapshot store keyed by
``(content_type, content_id)``. Whenever the content service publishes or edits a
governed unit it writes one snapshot here, so any content type gets full,
uniform version history without its own schema.

Design mirrors :class:`app.models.audit_log.AuditLog`: append-only, generic
target, JSON payload — no schema change is needed when a new content type or a
new field is added.
"""

from __future__ import annotations

import uuid
from typing import Any

from sqlalchemy import Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base_class import (
    Base,
    JSONColumn,
    TimestampMixin,
    UUIDPrimaryKeyMixin,
)


class ContentVersion(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """One immutable snapshot of a content unit at a given version number."""

    # Which content type this snapshot belongs to ("article", "video", …) and
    # the id of that row. Generic (no FK) so one table serves every module.
    content_type: Mapped[str] = mapped_column(String(30), index=True, nullable=False)
    content_id: Mapped[uuid.UUID] = mapped_column(index=True, nullable=False)

    # Monotonic version number matching the content row's ``version`` at capture.
    version: Mapped[int] = mapped_column(Integer, nullable=False)

    # The lifecycle status at the moment of capture (draft/published/archived).
    status: Mapped[str] = mapped_column(String(20), nullable=False)

    # Who produced this revision (nullable for system-generated snapshots).
    author_id: Mapped[uuid.UUID | None] = mapped_column(index=True, nullable=True)
    author_label: Mapped[str | None] = mapped_column(String(320), nullable=True)

    # Optional human note describing the change ("Fixed VPN steps for macOS 15").
    change_summary: Mapped[str | None] = mapped_column(String(500), nullable=True)

    # Full serialized snapshot of the content fields at this version.
    snapshot: Mapped[dict[str, Any]] = mapped_column(JSONColumn, nullable=False)

    def __repr__(self) -> str:  # pragma: no cover - debug helper
        return f"<ContentVersion {self.content_type}:{self.content_id} v{self.version}>"
