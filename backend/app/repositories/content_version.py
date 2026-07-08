"""Content-version repository — append-only version snapshots."""

from __future__ import annotations

import uuid

from sqlalchemy import desc, select

from app.models.content_version import ContentVersion
from app.repositories.base import BaseRepository


class ContentVersionRepository(BaseRepository[ContentVersion]):
    model = ContentVersion

    sortable_fields = ("version", "created_at")
    default_sort_field = "version"

    async def list_for(
        self, content_type: str, content_id: uuid.UUID
    ) -> list[ContentVersion]:
        """All snapshots for one content unit, newest version first."""
        stmt = (
            select(ContentVersion)
            .where(
                ContentVersion.content_type == content_type,
                ContentVersion.content_id == content_id,
            )
            .order_by(desc(ContentVersion.version))
        )
        result = await self.session.execute(stmt)
        return list(result.scalars().all())

    async def get_version(
        self, content_type: str, content_id: uuid.UUID, version: int
    ) -> ContentVersion | None:
        stmt = select(ContentVersion).where(
            ContentVersion.content_type == content_type,
            ContentVersion.content_id == content_id,
            ContentVersion.version == version,
        )
        result = await self.session.execute(stmt)
        return result.scalar_one_or_none()
