"""Knowledge-article service — thin wrapper over the shared ContentService."""

from __future__ import annotations

from sqlalchemy.ext.asyncio import AsyncSession

from app.models.knowledge import KnowledgeArticle
from app.models.user import User
from app.repositories.knowledge import KnowledgeArticleRepository
from app.schemas.knowledge import ArticleCreate, ArticleUpdate
from app.services.content_base import ContentService


class KnowledgeService(ContentService[KnowledgeArticle]):
    content_type = "article"

    def __init__(self, session: AsyncSession) -> None:
        super().__init__(session, KnowledgeArticleRepository(session))

    def _snapshot(self, entity: KnowledgeArticle) -> dict:
        return {
            **super()._snapshot(entity),
            "title": entity.title,
            "summary": entity.summary,
            "body": entity.body,
            "reading_time_minutes": entity.reading_time_minutes,
            "category_id": str(entity.category_id) if entity.category_id else None,
            "tags": [t.slug for t in entity.tags],
        }

    async def create(self, payload: ArticleCreate, actor: User) -> KnowledgeArticle:
        await self._resolve_category(payload.category_id)
        tags = await self._resolve_tags(payload.tag_slugs)
        article = KnowledgeArticle(
            title=payload.title,
            summary=payload.summary,
            body=payload.body,
            reading_time_minutes=payload.reading_time_minutes,
            category_id=payload.category_id,
            owner_id=actor.id,
            tags=tags or [],
        )
        return await self._finalize_create(article, actor)

    async def update(
        self, article_id, payload: ArticleUpdate, actor: User
    ) -> KnowledgeArticle:
        article = await self.get(article_id)
        data = payload.model_dump(exclude_unset=True)

        if "category_id" in data:
            await self._resolve_category(data["category_id"])
            article.category_id = data["category_id"]
        if "tag_slugs" in data:
            article.tags = await self._resolve_tags(data["tag_slugs"]) or []

        for field in ("title", "summary", "body", "reading_time_minutes"):
            if field in data:
                setattr(article, field, data[field])

        return await self._finalize_update(article, actor)

    async def register_view(self, article_id) -> KnowledgeArticle:
        """Increment the view counter (engagement signal)."""
        article = await self.get(article_id)
        article.view_count += 1
        return await self._repo.update(article)

    async def mark_helpful(self, article_id) -> KnowledgeArticle:
        article = await self.get(article_id)
        article.helpful_count += 1
        return await self._repo.update(article)
