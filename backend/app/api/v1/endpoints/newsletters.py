"""Newsletter endpoints — full content lifecycle + cover upload."""

from __future__ import annotations

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, File, Query, UploadFile, status

from app.api.deps import (
    CurrentUserDep,
    NewsletterServiceDep,
    require_permission,
)
from app.db.base_class import ContentStatus
from app.schemas.common import Envelope, ListParams, MessageResponse, Page
from app.schemas.content import ChangeNote, ContentVersionRead
from app.schemas.newsletter import (
    NewsletterCreate,
    NewsletterRead,
    NewsletterSummary,
    NewsletterUpdate,
)
from app.services.storage import get_storage_service

router = APIRouter()

ListParamsDep = Annotated[ListParams, Depends()]
_MANAGE = Depends(require_permission("content:manage"))


@router.get("", response_model=Envelope[Page[NewsletterSummary]])
async def list_newsletters(
    _user: CurrentUserDep,
    service: NewsletterServiceDep,
    params: ListParamsDep,
    category_id: uuid.UUID | None = Query(default=None),
) -> Envelope[Page[NewsletterSummary]]:
    query = params.to_query(category_id=category_id)
    items, total = await service.list(query, published_only=True)
    page = Page.build([NewsletterSummary.model_validate(n) for n in items], total, params)
    return Envelope(data=page)


@router.get("/{newsletter_id}", response_model=Envelope[NewsletterRead])
async def get_newsletter(
    newsletter_id: uuid.UUID, _user: CurrentUserDep, service: NewsletterServiceDep
) -> Envelope[NewsletterRead]:
    newsletter = await service.get(newsletter_id)
    return Envelope(data=NewsletterRead.model_validate(newsletter))


@router.get(
    "/manage/all", response_model=Envelope[Page[NewsletterSummary]], dependencies=[_MANAGE]
)
async def list_all_newsletters(
    _user: CurrentUserDep,
    service: NewsletterServiceDep,
    params: ListParamsDep,
    status_filter: ContentStatus | None = Query(default=None, alias="status"),
) -> Envelope[Page[NewsletterSummary]]:
    query = params.to_query(status=status_filter)
    items, total = await service.list(query)
    page = Page.build([NewsletterSummary.model_validate(n) for n in items], total, params)
    return Envelope(data=page)


@router.post(
    "",
    response_model=Envelope[NewsletterRead],
    status_code=status.HTTP_201_CREATED,
    dependencies=[_MANAGE],
)
async def create_newsletter(
    payload: NewsletterCreate, user: CurrentUserDep, service: NewsletterServiceDep
) -> Envelope[NewsletterRead]:
    newsletter = await service.create(payload, user)
    return Envelope(data=NewsletterRead.model_validate(newsletter))


@router.patch("/{newsletter_id}", response_model=Envelope[NewsletterRead], dependencies=[_MANAGE])
async def update_newsletter(
    newsletter_id: uuid.UUID,
    payload: NewsletterUpdate,
    user: CurrentUserDep,
    service: NewsletterServiceDep,
) -> Envelope[NewsletterRead]:
    newsletter = await service.update(newsletter_id, payload, user)
    return Envelope(data=NewsletterRead.model_validate(newsletter))


@router.delete("/{newsletter_id}", response_model=Envelope[MessageResponse], dependencies=[_MANAGE])
async def delete_newsletter(
    newsletter_id: uuid.UUID, user: CurrentUserDep, service: NewsletterServiceDep
) -> Envelope[MessageResponse]:
    await service.delete(newsletter_id, user)
    return Envelope(data=MessageResponse(message="Newsletter deleted."))


@router.post(
    "/{newsletter_id}/publish",
    response_model=Envelope[NewsletterRead],
    dependencies=[_MANAGE],
)
async def publish_newsletter(
    newsletter_id: uuid.UUID,
    note: ChangeNote,
    user: CurrentUserDep,
    service: NewsletterServiceDep,
) -> Envelope[NewsletterRead]:
    newsletter = await service.publish(newsletter_id, user, note.change_summary)
    return Envelope(data=NewsletterRead.model_validate(newsletter))


@router.post(
    "/{newsletter_id}/archive",
    response_model=Envelope[NewsletterRead],
    dependencies=[_MANAGE],
)
async def archive_newsletter(
    newsletter_id: uuid.UUID,
    note: ChangeNote,
    user: CurrentUserDep,
    service: NewsletterServiceDep,
) -> Envelope[NewsletterRead]:
    newsletter = await service.archive(newsletter_id, user, note.change_summary)
    return Envelope(data=NewsletterRead.model_validate(newsletter))


@router.post(
    "/{newsletter_id}/draft",
    response_model=Envelope[NewsletterRead],
    dependencies=[_MANAGE],
)
async def revert_newsletter_to_draft(
    newsletter_id: uuid.UUID, user: CurrentUserDep, service: NewsletterServiceDep
) -> Envelope[NewsletterRead]:
    newsletter = await service.to_draft(newsletter_id, user)
    return Envelope(data=NewsletterRead.model_validate(newsletter))


@router.get(
    "/{newsletter_id}/versions",
    response_model=Envelope[list[ContentVersionRead]],
    dependencies=[_MANAGE],
)
async def newsletter_versions(
    newsletter_id: uuid.UUID, _user: CurrentUserDep, service: NewsletterServiceDep
) -> Envelope[list[ContentVersionRead]]:
    versions = await service.version_history(newsletter_id)
    return Envelope(data=[ContentVersionRead.model_validate(v) for v in versions])


@router.post(
    "/{newsletter_id}/cover",
    response_model=Envelope[NewsletterRead],
    dependencies=[_MANAGE],
)
async def upload_newsletter_cover(
    newsletter_id: uuid.UUID,
    user: CurrentUserDep,
    service: NewsletterServiceDep,
    file: Annotated[UploadFile, File(description="Cover image.")],
) -> Envelope[NewsletterRead]:
    await service.get(newsletter_id)
    stored = await get_storage_service().save(
        data=await file.read(),
        filename=file.filename or "cover",
        content_type=file.content_type,
        namespace="newsletters",
    )
    newsletter = await service.update(
        newsletter_id,
        NewsletterUpdate(cover_url=stored.url),
        user,
    )
    return Envelope(data=NewsletterRead.model_validate(newsletter))
