"""Bookmark repository — per-user saved knowledge units."""

from __future__ import annotations

import uuid

from app.models.bookmark import Bookmark
from app.repositories.base import BaseRepository


class BookmarkRepository(BaseRepository[Bookmark]):
    model = Bookmark

    searchable_fields = ("title",)
    sortable_fields = ("created_at",)
    filterable_fields = ("user_id", "content_type")
    default_sort_field = "created_at"

    async def find(
        self, user_id: uuid.UUID, content_type: str, content_id: uuid.UUID
    ) -> Bookmark | None:
        """Locate an existing (non-deleted) bookmark for uniqueness/toggle."""
        stmt = self._base_select().where(
            Bookmark.user_id == user_id,
            Bookmark.content_type == content_type,
            Bookmark.content_id == content_id,
        )
        return (await self.session.execute(stmt)).scalar_one_or_none()

    async def find_any(
        self, user_id: uuid.UUID, content_type: str, content_id: uuid.UUID
    ) -> Bookmark | None:
        """Locate a bookmark INCLUDING soft-deleted rows.

        Bookmarks are soft-deleted, but the ``uq_bookmark_user_content`` unique
        constraint still covers the dead row. Re-bookmarking the same item must
        therefore revive that row rather than INSERT a duplicate (which would hit
        the constraint). This surfaces the tombstone so the service can restore it.
        """
        stmt = self._base_select(include_deleted=True).where(
            Bookmark.user_id == user_id,
            Bookmark.content_type == content_type,
            Bookmark.content_id == content_id,
        )
        return (await self.session.execute(stmt)).scalar_one_or_none()
