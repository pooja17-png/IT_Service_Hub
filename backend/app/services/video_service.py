"""Training-video service."""

from __future__ import annotations

import uuid

from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User
from app.models.video import TrainingVideo, TranscriptSegment
from app.repositories.video import TrainingVideoRepository
from app.schemas.video import VideoCreate, VideoUpdate
from app.services.content_base import ContentService


class VideoService(ContentService[TrainingVideo]):
    content_type = "video"

    def __init__(self, session: AsyncSession) -> None:
        super().__init__(session, TrainingVideoRepository(session))
        self._videos = TrainingVideoRepository(session)

    def _snapshot(self, entity: TrainingVideo) -> dict:
        return {
            **super()._snapshot(entity),
            "title": entity.title,
            "summary": entity.summary,
            "duration_seconds": entity.duration_seconds,
            "difficulty": entity.difficulty.value,
            "instructor": entity.instructor,
            "category_id": str(entity.category_id) if entity.category_id else None,
            "tags": [t.slug for t in entity.tags],
            "transcript_segments": len(entity.transcript),
        }

    @staticmethod
    def _build_transcript(payload_transcript) -> list[TranscriptSegment]:
        return [
            TranscriptSegment(start_seconds=s.start_seconds, text=s.text)
            for s in payload_transcript
        ]

    async def create(self, payload: VideoCreate, actor: User) -> TrainingVideo:
        await self._resolve_category(payload.category_id)
        tags = await self._resolve_tags(payload.tag_slugs)
        video = TrainingVideo(
            title=payload.title,
            summary=payload.summary,
            source_url=payload.source_url,
            thumbnail_url=payload.thumbnail_url,
            duration_seconds=payload.duration_seconds,
            difficulty=payload.difficulty,
            instructor=payload.instructor,
            category_id=payload.category_id,
            owner_id=actor.id,
            tags=tags or [],
            transcript=self._build_transcript(payload.transcript),
        )
        return await self._finalize_create(video, actor)

    async def update(
        self, video_id: uuid.UUID, payload: VideoUpdate, actor: User
    ) -> TrainingVideo:
        video = await self.get(video_id)
        data = payload.model_dump(exclude_unset=True)

        if "category_id" in data:
            await self._resolve_category(data["category_id"])
            video.category_id = data["category_id"]
        if "tag_slugs" in data:
            video.tags = await self._resolve_tags(data["tag_slugs"]) or []
        if "transcript" in data and payload.transcript is not None:
            video.transcript = self._build_transcript(payload.transcript)

        for field in (
            "title",
            "summary",
            "source_url",
            "thumbnail_url",
            "duration_seconds",
            "difficulty",
            "instructor",
        ):
            if field in data:
                setattr(video, field, data[field])

        return await self._finalize_update(video, actor)

    async def attach_source(
        self, video_id: uuid.UUID, *, key: str, url: str
    ) -> TrainingVideo:
        """Record an uploaded source file (key/url from the storage service)."""
        video = await self.get(video_id)
        video.source_key = key
        video.source_url = url
        return await self._repo.update(video)

    async def register_view(self, video_id: uuid.UUID) -> TrainingVideo:
        video = await self.get(video_id)
        video.view_count += 1
        return await self._repo.update(video)
