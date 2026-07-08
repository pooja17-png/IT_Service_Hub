"""
Shared content-management schemas.

Cross-cutting shapes reused by every content module: the version-history record
and the ``change_summary`` payload accepted by publish/edit actions. Keeping them
here (rather than duplicated per module) mirrors the shared
``ContentLifecycleMixin`` on the model side.
"""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any

from pydantic import Field

from app.db.base_class import ContentStatus
from app.schemas.common import AppModel


class ContentVersionRead(AppModel):
    """One version-history entry for a content unit."""

    id: uuid.UUID
    content_type: str
    content_id: uuid.UUID
    version: int
    status: str
    author_id: uuid.UUID | None = None
    author_label: str | None = None
    change_summary: str | None = None
    snapshot: dict[str, Any]
    created_at: datetime


class ChangeNote(AppModel):
    """Optional human note attached to a publish/archive/edit action."""

    change_summary: str | None = Field(default=None, max_length=500)


class LifecycleState(AppModel):
    """The lifecycle fields surfaced on every content read model."""

    status: ContentStatus
    version: int
    published_at: datetime | None = None
    reviewed_at: datetime | None = None
