"""Bookmark service — per-user saved knowledge units."""

from __future__ import annotations

import uuid

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import ConflictError, NotFoundError
from app.models.activity import ActivityType
from app.models.bookmark import Bookmark
from app.models.user import User
from app.repositories.bookmark import BookmarkRepository
from app.repositories.query import ListQuery
from app.schemas.engagement import BookmarkCreate
from app.services.tracking_service import TrackingService


class BookmarkService:
    def __init__(self, session: AsyncSession) -> None:
        self._repo = BookmarkRepository(session)
        self._tracking = TrackingService(session)

    async def list_for_user(
        self, user: User, query: ListQuery
    ) -> tuple[list[Bookmark], int]:
        return await self._repo.paginate(query.with_filters(user_id=user.id))

    async def create(self, payload: BookmarkCreate, user: User) -> Bookmark:
        existing = await self._repo.find(
            user.id, payload.content_type, payload.content_id
        )
        if existing is not None:
            raise ConflictError("This item is already bookmarked.")

        # A previously-removed bookmark is soft-deleted, but its row still holds
        # the (user, content_type, content_id) unique key. Re-bookmarking must
        # REVIVE that tombstone rather than INSERT a duplicate — otherwise the
        # insert violates uq_bookmark_user_content and 500s. This makes the
        # bookmark toggle idempotent and safe to repeat.
        tombstone = await self._repo.find_any(
            user.id, payload.content_type, payload.content_id
        )
        if tombstone is not None:
            tombstone.title = payload.title
            bookmark = await self._repo.restore(tombstone)
        else:
            bookmark = await self._repo.add(
                Bookmark(
                    user_id=user.id,
                    content_type=payload.content_type,
                    content_id=payload.content_id,
                    title=payload.title,
                )
            )
        await self._tracking.record_activity(
            user.id,
            ActivityType.BOOKMARK,
            target_type=payload.content_type,
            target_id=payload.content_id,
            label=payload.title,
        )
        return bookmark

    async def delete(self, bookmark_id: uuid.UUID, user: User) -> None:
        bookmark = await self._repo.get(bookmark_id)
        # A user may only remove their own bookmark (404, not 403, to avoid
        # leaking existence of another user's bookmark).
        if bookmark is None or bookmark.user_id != user.id:
            raise NotFoundError("Bookmark not found.")
        await self._repo.delete(bookmark)
