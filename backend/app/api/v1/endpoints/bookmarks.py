"""Bookmark endpoints — a user's saved knowledge units (self-scoped)."""

from __future__ import annotations

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, status

from app.api.deps import BookmarkServiceDep, CurrentUserDep
from app.schemas.common import Envelope, ListParams, MessageResponse, Page
from app.schemas.engagement import BookmarkCreate, BookmarkRead

router = APIRouter()

ListParamsDep = Annotated[ListParams, Depends()]


@router.get("", response_model=Envelope[Page[BookmarkRead]])
async def list_bookmarks(
    user: CurrentUserDep, service: BookmarkServiceDep, params: ListParamsDep
) -> Envelope[Page[BookmarkRead]]:
    items, total = await service.list_for_user(user, params.to_query())
    page = Page.build([BookmarkRead.model_validate(b) for b in items], total, params)
    return Envelope(data=page)


@router.post(
    "", response_model=Envelope[BookmarkRead], status_code=status.HTTP_201_CREATED
)
async def create_bookmark(
    payload: BookmarkCreate, user: CurrentUserDep, service: BookmarkServiceDep
) -> Envelope[BookmarkRead]:
    bookmark = await service.create(payload, user)
    return Envelope(data=BookmarkRead.model_validate(bookmark))


@router.delete("/{bookmark_id}", response_model=Envelope[MessageResponse])
async def delete_bookmark(
    bookmark_id: uuid.UUID, user: CurrentUserDep, service: BookmarkServiceDep
) -> Envelope[MessageResponse]:
    await service.delete(bookmark_id, user)
    return Envelope(data=MessageResponse(message="Bookmark removed."))
