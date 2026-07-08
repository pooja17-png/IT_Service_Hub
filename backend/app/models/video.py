"""
Training Video model (+ time-coded transcript segments).

A training video is a governed knowledge unit (FR-U5, FR-AD4) carrying the shared
lifecycle, category, and tags like every other content type, plus video-specific
fields: source/thumbnail references (populated via the storage service on
upload), duration, difficulty, and a searchable, time-coded transcript.

The transcript is a child table (``TranscriptSegment``) rather than a JSON blob
so segments are individually searchable — the blueprint calls for "transcript
search" (search *inside* the video), which the unified search targets.
"""

from __future__ import annotations

import enum
import uuid
from typing import TYPE_CHECKING

from sqlalchemy import (
    Column,
    Enum,
    ForeignKey,
    Integer,
    String,
    Table,
    Text,
)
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


class VideoDifficulty(str, enum.Enum):
    """Learning difficulty surfaced on cards/detail (never color alone, §27)."""

    BEGINNER = "beginner"
    INTERMEDIATE = "intermediate"
    ADVANCED = "advanced"


video_tags = Table(
    "video_tags",
    Base.metadata,
    Column(
        "video_id",
        ForeignKey("training_video.id", ondelete="CASCADE"),
        primary_key=True,
    ),
    Column("tag_id", ForeignKey("tag.id", ondelete="CASCADE"), primary_key=True),
)


class TrainingVideo(
    UUIDPrimaryKeyMixin,
    TimestampMixin,
    SoftDeleteMixin,
    ContentLifecycleMixin,
    Base,
):
    """A governed training video."""

    title: Mapped[str] = mapped_column(String(300), index=True, nullable=False)
    summary: Mapped[str] = mapped_column(String(1000), nullable=False, default="")

    # Storage references (keys/URLs from the storage service; nullable for links).
    source_key: Mapped[str | None] = mapped_column(String(500), nullable=True)
    source_url: Mapped[str | None] = mapped_column(String(1000), nullable=True)
    thumbnail_url: Mapped[str | None] = mapped_column(String(1000), nullable=True)

    duration_seconds: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    difficulty: Mapped[VideoDifficulty] = mapped_column(
        Enum(VideoDifficulty, native_enum=False, length=20),
        default=VideoDifficulty.BEGINNER,
        nullable=False,
    )
    instructor: Mapped[str | None] = mapped_column(String(200), nullable=True)
    view_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    owner_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("user.id", ondelete="SET NULL"), index=True, nullable=True
    )
    category_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("category.id", ondelete="SET NULL"), index=True, nullable=True
    )
    category: Mapped[Category | None] = relationship(lazy="selectin")
    tags: Mapped[list[Tag]] = relationship(secondary=video_tags, lazy="selectin")
    transcript: Mapped[list[TranscriptSegment]] = relationship(
        back_populates="video",
        lazy="selectin",
        cascade="all, delete-orphan",
        order_by="TranscriptSegment.start_seconds",
    )

    def __repr__(self) -> str:  # pragma: no cover - debug helper
        return f"<TrainingVideo {self.title!r} status={self.status.value}>"


class TranscriptSegment(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """One time-coded, individually-searchable line of a video transcript."""

    video_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("training_video.id", ondelete="CASCADE"), index=True, nullable=False
    )
    start_seconds: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    text: Mapped[str] = mapped_column(Text, nullable=False)

    video: Mapped[TrainingVideo] = relationship(back_populates="transcript")
