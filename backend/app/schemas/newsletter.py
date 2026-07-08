"""Newsletter schemas."""

from __future__ import annotations

import uuid
from datetime import datetime

from pydantic import Field

from app.db.base_class import ContentStatus
from app.schemas.common import AppModel
from app.schemas.taxonomy import CategoryRead, TagRead


class NewsletterCreate(AppModel):
    title: str = Field(min_length=1, max_length=300)
    summary: str = Field(default="", max_length=1000)
    body: str = Field(default="")
    issue_number: int | None = Field(default=None, ge=1)
    topics: list[str] = Field(default_factory=list)
    read_time_minutes: int = Field(default=1, ge=0, le=600)
    cover_url: str | None = Field(default=None, max_length=1000)
    publish_date: datetime | None = None
    category_id: uuid.UUID | None = None
    tag_slugs: list[str] = Field(default_factory=list)


class NewsletterUpdate(AppModel):
    title: str | None = Field(default=None, min_length=1, max_length=300)
    summary: str | None = Field(default=None, max_length=1000)
    body: str | None = None
    issue_number: int | None = Field(default=None, ge=1)
    topics: list[str] | None = None
    read_time_minutes: int | None = Field(default=None, ge=0, le=600)
    cover_url: str | None = Field(default=None, max_length=1000)
    publish_date: datetime | None = None
    category_id: uuid.UUID | None = None
    tag_slugs: list[str] | None = None


class NewsletterRead(AppModel):
    id: uuid.UUID
    title: str
    summary: str
    body: str
    issue_number: int | None = None
    topics: list[str] | None = None
    read_time_minutes: int
    cover_url: str | None = None
    status: ContentStatus
    version: int
    owner_id: uuid.UUID | None = None
    category: CategoryRead | None = None
    tags: list[TagRead] = []
    publish_date: datetime | None = None
    published_at: datetime | None = None
    reviewed_at: datetime | None = None
    created_at: datetime
    updated_at: datetime


class NewsletterSummary(AppModel):
    id: uuid.UUID
    title: str
    summary: str
    issue_number: int | None = None
    topics: list[str] | None = None
    read_time_minutes: int
    cover_url: str | None = None
    status: ContentStatus
    category: CategoryRead | None = None
    tags: list[TagRead] = []
    publish_date: datetime | None = None
    updated_at: datetime
