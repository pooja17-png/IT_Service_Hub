"""Knowledge-article schemas (create / update / read)."""

from __future__ import annotations

import uuid
from datetime import datetime

from pydantic import Field

from app.db.base_class import ContentStatus
from app.schemas.common import AppModel
from app.schemas.taxonomy import CategoryRead, TagRead


class ArticleCreate(AppModel):
    title: str = Field(min_length=1, max_length=300)
    summary: str = Field(default="", max_length=1000)
    body: str = Field(default="")
    reading_time_minutes: int = Field(default=1, ge=0, le=600)
    category_id: uuid.UUID | None = None
    # Tag slugs; resolved/created in the service so authors work in one vocabulary.
    tag_slugs: list[str] = Field(default_factory=list)


class ArticleUpdate(AppModel):
    """All fields optional — a partial update (PATCH semantics)."""

    title: str | None = Field(default=None, min_length=1, max_length=300)
    summary: str | None = Field(default=None, max_length=1000)
    body: str | None = None
    reading_time_minutes: int | None = Field(default=None, ge=0, le=600)
    category_id: uuid.UUID | None = None
    tag_slugs: list[str] | None = None


class ArticleRead(AppModel):
    id: uuid.UUID
    title: str
    summary: str
    body: str
    reading_time_minutes: int
    view_count: int
    helpful_count: int
    status: ContentStatus
    version: int
    owner_id: uuid.UUID | None = None
    category: CategoryRead | None = None
    tags: list[TagRead] = []
    published_at: datetime | None = None
    reviewed_at: datetime | None = None
    created_at: datetime
    updated_at: datetime


class ArticleSummary(AppModel):
    """Lightweight list/browse representation (omits the full body)."""

    id: uuid.UUID
    title: str
    summary: str
    reading_time_minutes: int
    view_count: int
    helpful_count: int
    status: ContentStatus
    category: CategoryRead | None = None
    tags: list[TagRead] = []
    published_at: datetime | None = None
    updated_at: datetime
