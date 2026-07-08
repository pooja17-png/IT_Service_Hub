"""Category & Tag management service."""

from __future__ import annotations

import uuid

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import ConflictError, NotFoundError
from app.models.audit_log import AuditAction
from app.models.taxonomy import Category, Tag
from app.models.user import User
from app.repositories.query import ListQuery
from app.repositories.taxonomy import CategoryRepository, TagRepository
from app.schemas.taxonomy import (
    CategoryCreate,
    CategoryUpdate,
    TagCreate,
)
from app.services.audit_service import AuditService


class TaxonomyService:
    def __init__(self, session: AsyncSession) -> None:
        self._categories = CategoryRepository(session)
        self._tags = TagRepository(session)
        self._audit = AuditService(session)

    # --- categories ---------------------------------------------------------
    async def list_categories(self, query: ListQuery) -> tuple[list[Category], int]:
        return await self._categories.paginate(query)

    async def get_category(self, category_id: uuid.UUID) -> Category:
        category = await self._categories.get(category_id)
        if category is None:
            raise NotFoundError("Category not found.")
        return category

    async def create_category(self, payload: CategoryCreate, actor: User) -> Category:
        if await self._categories.slug_exists(payload.slug):
            raise ConflictError("A category with this slug already exists.")
        category = await self._categories.add(
            Category(slug=payload.slug, name=payload.name, description=payload.description)
        )
        await self._audit.log(
            AuditAction.CATEGORY_CREATED,
            actor_id=actor.id,
            actor_label=actor.email,
            target_type="category",
            target_id=str(category.id),
        )
        return category

    async def update_category(
        self, category_id: uuid.UUID, payload: CategoryUpdate, actor: User
    ) -> Category:
        category = await self.get_category(category_id)
        data = payload.model_dump(exclude_unset=True)
        for field in ("name", "description"):
            if field in data:
                setattr(category, field, data[field])
        category = await self._categories.update(category)
        await self._audit.log(
            AuditAction.CATEGORY_UPDATED,
            actor_id=actor.id,
            actor_label=actor.email,
            target_type="category",
            target_id=str(category.id),
        )
        return category

    async def delete_category(self, category_id: uuid.UUID, actor: User) -> None:
        category = await self.get_category(category_id)
        await self._categories.delete(category)
        await self._audit.log(
            AuditAction.CATEGORY_DELETED,
            actor_id=actor.id,
            actor_label=actor.email,
            target_type="category",
            target_id=str(category_id),
        )

    # --- tags ---------------------------------------------------------------
    async def list_tags(self, query: ListQuery) -> tuple[list[Tag], int]:
        return await self._tags.paginate(query)

    async def create_tag(self, payload: TagCreate, actor: User) -> Tag:
        if await self._tags.get_by_slug(payload.slug) is not None:
            raise ConflictError("A tag with this slug already exists.")
        tag = await self._tags.add(Tag(slug=payload.slug, name=payload.name))
        await self._audit.log(
            AuditAction.TAG_CREATED,
            actor_id=actor.id,
            actor_label=actor.email,
            target_type="tag",
            target_id=str(tag.id),
        )
        return tag

    async def delete_tag(self, tag_id: uuid.UUID, actor: User) -> None:
        tag = await self._tags.get(tag_id)
        if tag is None:
            raise NotFoundError("Tag not found.")
        await self._tags.delete(tag)
        await self._audit.log(
            AuditAction.TAG_DELETED,
            actor_id=actor.id,
            actor_label=actor.email,
            target_type="tag",
            target_id=str(tag_id),
        )
