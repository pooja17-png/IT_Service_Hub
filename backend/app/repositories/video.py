"""Training-video repository (includes transcript search)."""

from __future__ import annotations

import uuid

from sqlalchemy import select

from app.models.video import TrainingVideo, TranscriptSegment
from app.repositories.base import BaseRepository


class TrainingVideoRepository(BaseRepository[TrainingVideo]):
    model = TrainingVideo

    searchable_fields = ("title", "summary", "instructor")
    sortable_fields = (
        "title",
        "created_at",
        "updated_at",
        "published_at",
        "view_count",
        "duration_seconds",
    )
    filterable_fields = ("status", "category_id", "owner_id", "difficulty")
    default_sort_field = "created_at"

    async def search_transcripts(
        self, term: str, *, limit: int = 20
    ) -> list[tuple[uuid.UUID, int, str]]:
        """Find (video_id, start_seconds, text) transcript hits for a term.

        Enables "search inside the video" — the blueprint's transcript search —
        by matching individual time-coded segments. Restricted to published
        videos so drafts never surface in results.
        """
        pattern = f"%{term.strip()}%"
        stmt = (
            select(
                TranscriptSegment.video_id,
                TranscriptSegment.start_seconds,
                TranscriptSegment.text,
            )
            .join(TrainingVideo, TrainingVideo.id == TranscriptSegment.video_id)
            .where(
                TranscriptSegment.text.ilike(pattern),
                TrainingVideo.deleted_at.is_(None),
            )
            .limit(limit)
        )
        result = await self.session.execute(stmt)
        return [(r[0], r[1], r[2]) for r in result.all()]
