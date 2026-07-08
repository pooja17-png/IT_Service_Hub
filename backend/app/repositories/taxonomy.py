"""Category and Tag repositories."""

from __future__ import annotations

from app.models.taxonomy import Category, Tag
from app.repositories.base import BaseRepository


class CategoryRepository(BaseRepository[Category]):
    model = Category

    searchable_fields = ("name", "slug", "description")
    sortable_fields = ("name", "slug", "created_at")
    filterable_fields = ()
    default_sort_field = "name"

    async def get_by_slug(self, slug: str) -> Category | None:
        return await self.get_by(slug=slug)

    async def slug_exists(self, slug: str) -> bool:
        stmt = self._base_select().where(Category.slug == slug)
        return (await self.session.execute(stmt)).scalar_one_or_none() is not None


class TagRepository(BaseRepository[Tag]):
    model = Tag

    searchable_fields = ("name", "slug")
    sortable_fields = ("name", "slug", "created_at")
    default_sort_field = "name"

    async def get_by_slug(self, slug: str) -> Tag | None:
        return await self.get_by(slug=slug)

    async def get_by_slugs(self, slugs: list[str]) -> list[Tag]:
        if not slugs:
            return []
        stmt = self._base_select().where(Tag.slug.in_(slugs))
        result = await self.session.execute(stmt)
        return list(result.scalars().all())
