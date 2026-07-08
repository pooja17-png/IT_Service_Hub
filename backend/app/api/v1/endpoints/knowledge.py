"""
Knowledge Base article endpoints.

Demonstrates the full content-management surface every content module exposes:

* **Public/browse reads** — list & detail restricted to *published* articles for
  end users (drafts never leak).
* **Admin reads/writes** — full CRUD guarded by content permissions, plus the
  lifecycle actions (draft → publish → archive → draft) and version history.
* **Engagement** — view/helpful counters and a file-upload attachment endpoint.

Listing supports pagination, search (``?search=``), sorting (``?sort=&order=``),
and exact filters (``?status=&category_id=``), all parsed by :class:`ListParams`
and whitelisted in the repository.
"""

from __future__ import annotations

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, File, Query, UploadFile, status

from app.api.deps import (
    CurrentUserDep,
    KnowledgeServiceDep,
    require_permission,
)
from app.db.base_class import ContentStatus
from app.schemas.common import Envelope, ListParams, MessageResponse, Page
from app.schemas.content import ChangeNote, ContentVersionRead
from app.schemas.knowledge import (
    ArticleCreate,
    ArticleRead,
    ArticleSummary,
    ArticleUpdate,
)
from app.services.storage import get_storage_service

router = APIRouter()

ListParamsDep = Annotated[ListParams, Depends()]

_MANAGE = Depends(require_permission("content:manage"))


# --- browse (published) -----------------------------------------------------
@router.get("", response_model=Envelope[Page[ArticleSummary]])
async def list_articles(
    _user: CurrentUserDep,
    service: KnowledgeServiceDep,
    params: ListParamsDep,
    category_id: uuid.UUID | None = Query(default=None),
) -> Envelope[Page[ArticleSummary]]:
    """List published articles (browse). Admins use ``/manage`` for all states."""
    query = params.to_query(category_id=category_id)
    items, total = await service.list(query, published_only=True)
    page = Page.build([ArticleSummary.model_validate(a) for a in items], total, params)
    return Envelope(data=page)


@router.get("/{article_id}", response_model=Envelope[ArticleRead])
async def get_article(
    article_id: uuid.UUID, _user: CurrentUserDep, service: KnowledgeServiceDep
) -> Envelope[ArticleRead]:
    article = await service.get(article_id)
    return Envelope(data=ArticleRead.model_validate(article))


@router.post("/{article_id}/view", response_model=Envelope[ArticleRead])
async def register_article_view(
    article_id: uuid.UUID, _user: CurrentUserDep, service: KnowledgeServiceDep
) -> Envelope[ArticleRead]:
    article = await service.register_view(article_id)
    return Envelope(data=ArticleRead.model_validate(article))


@router.post("/{article_id}/helpful", response_model=Envelope[ArticleRead])
async def mark_article_helpful(
    article_id: uuid.UUID, _user: CurrentUserDep, service: KnowledgeServiceDep
) -> Envelope[ArticleRead]:
    article = await service.mark_helpful(article_id)
    return Envelope(data=ArticleRead.model_validate(article))


# --- admin management -------------------------------------------------------
@router.get("/manage/all", response_model=Envelope[Page[ArticleSummary]], dependencies=[_MANAGE])
async def list_all_articles(
    _user: CurrentUserDep,
    service: KnowledgeServiceDep,
    params: ListParamsDep,
    status_filter: ContentStatus | None = Query(default=None, alias="status"),
    category_id: uuid.UUID | None = Query(default=None),
) -> Envelope[Page[ArticleSummary]]:
    """List articles in *any* lifecycle state (admin content management)."""
    query = params.to_query(status=status_filter, category_id=category_id)
    items, total = await service.list(query)
    page = Page.build([ArticleSummary.model_validate(a) for a in items], total, params)
    return Envelope(data=page)


@router.post(
    "",
    response_model=Envelope[ArticleRead],
    status_code=status.HTTP_201_CREATED,
    dependencies=[_MANAGE],
)
async def create_article(
    payload: ArticleCreate, user: CurrentUserDep, service: KnowledgeServiceDep
) -> Envelope[ArticleRead]:
    article = await service.create(payload, user)
    return Envelope(data=ArticleRead.model_validate(article))


@router.patch("/{article_id}", response_model=Envelope[ArticleRead], dependencies=[_MANAGE])
async def update_article(
    article_id: uuid.UUID,
    payload: ArticleUpdate,
    user: CurrentUserDep,
    service: KnowledgeServiceDep,
) -> Envelope[ArticleRead]:
    article = await service.update(article_id, payload, user)
    return Envelope(data=ArticleRead.model_validate(article))


@router.delete(
    "/{article_id}", response_model=Envelope[MessageResponse], dependencies=[_MANAGE]
)
async def delete_article(
    article_id: uuid.UUID, user: CurrentUserDep, service: KnowledgeServiceDep
) -> Envelope[MessageResponse]:
    await service.delete(article_id, user)
    return Envelope(data=MessageResponse(message="Article deleted."))


# --- lifecycle transitions --------------------------------------------------
@router.post("/{article_id}/publish", response_model=Envelope[ArticleRead], dependencies=[_MANAGE])
async def publish_article(
    article_id: uuid.UUID,
    note: ChangeNote,
    user: CurrentUserDep,
    service: KnowledgeServiceDep,
) -> Envelope[ArticleRead]:
    article = await service.publish(article_id, user, note.change_summary)
    return Envelope(data=ArticleRead.model_validate(article))


@router.post("/{article_id}/archive", response_model=Envelope[ArticleRead], dependencies=[_MANAGE])
async def archive_article(
    article_id: uuid.UUID,
    note: ChangeNote,
    user: CurrentUserDep,
    service: KnowledgeServiceDep,
) -> Envelope[ArticleRead]:
    article = await service.archive(article_id, user, note.change_summary)
    return Envelope(data=ArticleRead.model_validate(article))


@router.post("/{article_id}/draft", response_model=Envelope[ArticleRead], dependencies=[_MANAGE])
async def revert_article_to_draft(
    article_id: uuid.UUID, user: CurrentUserDep, service: KnowledgeServiceDep
) -> Envelope[ArticleRead]:
    article = await service.to_draft(article_id, user)
    return Envelope(data=ArticleRead.model_validate(article))


@router.get(
    "/{article_id}/versions",
    response_model=Envelope[list[ContentVersionRead]],
    dependencies=[_MANAGE],
)
async def article_versions(
    article_id: uuid.UUID, _user: CurrentUserDep, service: KnowledgeServiceDep
) -> Envelope[list[ContentVersionRead]]:
    versions = await service.version_history(article_id)
    return Envelope(data=[ContentVersionRead.model_validate(v) for v in versions])


# --- file upload (attachment) ----------------------------------------------
@router.post(
    "/{article_id}/attachments",
    response_model=Envelope[dict],
    dependencies=[_MANAGE],
)
async def upload_article_attachment(
    article_id: uuid.UUID,
    user: CurrentUserDep,
    service: KnowledgeServiceDep,
    file: Annotated[UploadFile, File(description="Attachment for the article.")],
) -> Envelope[dict]:
    """Upload a file attachment for an article (validated by the storage service)."""
    await service.get(article_id)  # 404 if the article doesn't exist
    stored = await get_storage_service().save(
        data=await file.read(),
        filename=file.filename or "attachment",
        content_type=file.content_type,
        namespace="articles",
    )
    return Envelope(
        data={
            "key": stored.key,
            "url": stored.url,
            "filename": stored.filename,
            "size": stored.size,
            "content_type": stored.content_type,
        }
    )
