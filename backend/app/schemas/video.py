"""Training-video schemas."""

from __future__ import annotations

import uuid
from datetime import datetime

from pydantic import Field

from app.db.base_class import ContentStatus
from app.models.video import VideoDifficulty
from app.schemas.common import AppModel
from app.schemas.taxonomy import CategoryRead, TagRead


class TranscriptSegmentIn(AppModel):
    start_seconds: int = Field(ge=0)
    text: str = Field(min_length=1)


class TranscriptSegmentRead(AppModel):
    start_seconds: int
    text: str


class VideoCreate(AppModel):
    title: str = Field(min_length=1, max_length=300)
    summary: str = Field(default="", max_length=1000)
    source_url: str | None = Field(default=None, max_length=1000)
    thumbnail_url: str | None = Field(default=None, max_length=1000)
    duration_seconds: int = Field(default=0, ge=0)
    difficulty: VideoDifficulty = VideoDifficulty.BEGINNER
    instructor: str | None = Field(default=None, max_length=200)
    category_id: uuid.UUID | None = None
    tag_slugs: list[str] = Field(default_factory=list)
    transcript: list[TranscriptSegmentIn] = Field(default_factory=list)


class VideoUpdate(AppModel):
    title: str | None = Field(default=None, min_length=1, max_length=300)
    summary: str | None = Field(default=None, max_length=1000)
    source_url: str | None = Field(default=None, max_length=1000)
    thumbnail_url: str | None = Field(default=None, max_length=1000)
    duration_seconds: int | None = Field(default=None, ge=0)
    difficulty: VideoDifficulty | None = None
    instructor: str | None = Field(default=None, max_length=200)
    category_id: uuid.UUID | None = None
    tag_slugs: list[str] | None = None
    transcript: list[TranscriptSegmentIn] | None = None


class VideoRead(AppModel):
    id: uuid.UUID
    title: str
    summary: str
    source_key: str | None = None
    source_url: str | None = None
    thumbnail_url: str | None = None
    duration_seconds: int
    difficulty: VideoDifficulty
    instructor: str | None = None
    view_count: int
    status: ContentStatus
    version: int
    owner_id: uuid.UUID | None = None
    category: CategoryRead | None = None
    tags: list[TagRead] = []
    transcript: list[TranscriptSegmentRead] = []
    published_at: datetime | None = None
    reviewed_at: datetime | None = None
    created_at: datetime
    updated_at: datetime


class VideoSummary(AppModel):
    id: uuid.UUID
    title: str
    summary: str
    thumbnail_url: str | None = None
    duration_seconds: int
    difficulty: VideoDifficulty
    instructor: str | None = None
    view_count: int
    status: ContentStatus
    category: CategoryRead | None = None
    tags: list[TagRead] = []
    published_at: datetime | None = None
    updated_at: datetime
