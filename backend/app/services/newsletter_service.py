"""Newsletter service."""

from __future__ import annotations

import uuid

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import ConflictError
from app.models.newsletter import Newsletter
from app.models.user import User
from app.repositories.newsletter import NewsletterRepository
from app.schemas.newsletter import NewsletterCreate, NewsletterUpdate
from app.services.content_base import ContentService


class NewsletterService(ContentService[Newsletter]):
    content_type = "newsletter"

    def __init__(self, session: AsyncSession) -> None:
        super().__init__(session, NewsletterRepository(session))
        self._newsletters = NewsletterRepository(session)

    def _snapshot(self, entity: Newsletter) -> dict:
        return {
            **super()._snapshot(entity),
            "title": entity.title,
            "summary": entity.summary,
            "body": entity.body,
            "issue_number": entity.issue_number,
            "topics": entity.topics,
            "category_id": str(entity.category_id) if entity.category_id else None,
            "tags": [t.slug for t in entity.tags],
        }

    async def _assert_issue_unique(
        self, issue_number: int | None, exclude_id: uuid.UUID | None = None
    ) -> None:
        if issue_number is None:
            return
        existing = await self._newsletters.get_by(issue_number=issue_number)
        if existing is not None and existing.id != exclude_id:
            raise ConflictError(
                f"Newsletter issue #{issue_number} already exists."
            )

    async def create(self, payload: NewsletterCreate, actor: User) -> Newsletter:
        await self._resolve_category(payload.category_id)
        await self._assert_issue_unique(payload.issue_number)
        tags = await self._resolve_tags(payload.tag_slugs)
        newsletter = Newsletter(
            title=payload.title,
            summary=payload.summary,
            body=payload.body,
            issue_number=payload.issue_number,
            topics=payload.topics or None,
            read_time_minutes=payload.read_time_minutes,
            cover_url=payload.cover_url,
            publish_date=payload.publish_date,
            category_id=payload.category_id,
            owner_id=actor.id,
            tags=tags or [],
        )
        return await self._finalize_create(newsletter, actor)

    async def update(
        self, newsletter_id: uuid.UUID, payload: NewsletterUpdate, actor: User
    ) -> Newsletter:
        newsletter = await self.get(newsletter_id)
        data = payload.model_dump(exclude_unset=True)

        if "issue_number" in data:
            await self._assert_issue_unique(data["issue_number"], exclude_id=newsletter_id)
            newsletter.issue_number = data["issue_number"]
        if "category_id" in data:
            await self._resolve_category(data["category_id"])
            newsletter.category_id = data["category_id"]
        if "tag_slugs" in data:
            newsletter.tags = await self._resolve_tags(data["tag_slugs"]) or []
        if "topics" in data:
            newsletter.topics = data["topics"] or None

        for field in (
            "title",
            "summary",
            "body",
            "read_time_minutes",
            "cover_url",
            "publish_date",
        ):
            if field in data:
                setattr(newsletter, field, data[field])

        return await self._finalize_update(newsletter, actor)

    async def register_read(self, newsletter_id: uuid.UUID) -> Newsletter:
        # Newsletters have no dedicated read counter column; reads are tracked as
        # user activity/analytics. Return the entity so the endpoint can 404.
        return await self.get(newsletter_id)
