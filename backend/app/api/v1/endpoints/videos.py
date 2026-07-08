"""
Training Video endpoints — full content lifecycle + source upload.

Mirrors the Knowledge Base surface (browse published / admin manage / lifecycle /
versions) with video-specific extras: a source-file upload wired to the storage
service, and a view counter. Transcript search is served by the unified search.
"""

from __future__ import annotations

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, File, Query, UploadFile, status

from app.api.deps import CurrentUserDep, VideoServiceDep, require_permission
from app.db.base_class import ContentStatus
from app.models.video import VideoDifficulty
from app.schemas.common import Envelope, ListParams, MessageResponse, Page
from app.schemas.content import ChangeNote, ContentVersionRead
from app.schemas.video import VideoCreate, VideoRead, VideoSummary, VideoUpdate
from app.services.storage import get_storage_service

router = APIRouter()

ListParamsDep = Annotated[ListParams, Depends()]
_MANAGE = Depends(require_permission("content:manage"))


@router.get("", response_model=Envelope[Page[VideoSummary]])
async def list_videos(
    _user: CurrentUserDep,
    service: VideoServiceDep,
    params: ListParamsDep,
    category_id: uuid.UUID | None = Query(default=None),
    difficulty: VideoDifficulty | None = Query(default=None),
) -> Envelope[Page[VideoSummary]]:
    query = params.to_query(category_id=category_id, difficulty=difficulty)
    items, total = await service.list(query, published_only=True)
    page = Page.build([VideoSummary.model_validate(v) for v in items], total, params)
    return Envelope(data=page)


@router.get("/{video_id}", response_model=Envelope[VideoRead])
async def get_video(
    video_id: uuid.UUID, _user: CurrentUserDep, service: VideoServiceDep
) -> Envelope[VideoRead]:
    video = await service.get(video_id)
    return Envelope(data=VideoRead.model_validate(video))


@router.post("/{video_id}/view", response_model=Envelope[VideoRead])
async def register_video_view(
    video_id: uuid.UUID, _user: CurrentUserDep, service: VideoServiceDep
) -> Envelope[VideoRead]:
    video = await service.register_view(video_id)
    return Envelope(data=VideoRead.model_validate(video))


@router.get("/manage/all", response_model=Envelope[Page[VideoSummary]], dependencies=[_MANAGE])
async def list_all_videos(
    _user: CurrentUserDep,
    service: VideoServiceDep,
    params: ListParamsDep,
    status_filter: ContentStatus | None = Query(default=None, alias="status"),
    category_id: uuid.UUID | None = Query(default=None),
) -> Envelope[Page[VideoSummary]]:
    query = params.to_query(status=status_filter, category_id=category_id)
    items, total = await service.list(query)
    page = Page.build([VideoSummary.model_validate(v) for v in items], total, params)
    return Envelope(data=page)


@router.post(
    "",
    response_model=Envelope[VideoRead],
    status_code=status.HTTP_201_CREATED,
    dependencies=[_MANAGE],
)
async def create_video(
    payload: VideoCreate, user: CurrentUserDep, service: VideoServiceDep
) -> Envelope[VideoRead]:
    video = await service.create(payload, user)
    return Envelope(data=VideoRead.model_validate(video))


@router.patch("/{video_id}", response_model=Envelope[VideoRead], dependencies=[_MANAGE])
async def update_video(
    video_id: uuid.UUID,
    payload: VideoUpdate,
    user: CurrentUserDep,
    service: VideoServiceDep,
) -> Envelope[VideoRead]:
    video = await service.update(video_id, payload, user)
    return Envelope(data=VideoRead.model_validate(video))


@router.delete("/{video_id}", response_model=Envelope[MessageResponse], dependencies=[_MANAGE])
async def delete_video(
    video_id: uuid.UUID, user: CurrentUserDep, service: VideoServiceDep
) -> Envelope[MessageResponse]:
    await service.delete(video_id, user)
    return Envelope(data=MessageResponse(message="Video deleted."))


@router.post("/{video_id}/publish", response_model=Envelope[VideoRead], dependencies=[_MANAGE])
async def publish_video(
    video_id: uuid.UUID, note: ChangeNote, user: CurrentUserDep, service: VideoServiceDep
) -> Envelope[VideoRead]:
    video = await service.publish(video_id, user, note.change_summary)
    return Envelope(data=VideoRead.model_validate(video))


@router.post("/{video_id}/archive", response_model=Envelope[VideoRead], dependencies=[_MANAGE])
async def archive_video(
    video_id: uuid.UUID, note: ChangeNote, user: CurrentUserDep, service: VideoServiceDep
) -> Envelope[VideoRead]:
    video = await service.archive(video_id, user, note.change_summary)
    return Envelope(data=VideoRead.model_validate(video))


@router.post("/{video_id}/draft", response_model=Envelope[VideoRead], dependencies=[_MANAGE])
async def revert_video_to_draft(
    video_id: uuid.UUID, user: CurrentUserDep, service: VideoServiceDep
) -> Envelope[VideoRead]:
    video = await service.to_draft(video_id, user)
    return Envelope(data=VideoRead.model_validate(video))


@router.get(
    "/{video_id}/versions",
    response_model=Envelope[list[ContentVersionRead]],
    dependencies=[_MANAGE],
)
async def video_versions(
    video_id: uuid.UUID, _user: CurrentUserDep, service: VideoServiceDep
) -> Envelope[list[ContentVersionRead]]:
    versions = await service.version_history(video_id)
    return Envelope(data=[ContentVersionRead.model_validate(v) for v in versions])


@router.post("/{video_id}/source", response_model=Envelope[VideoRead], dependencies=[_MANAGE])
async def upload_video_source(
    video_id: uuid.UUID,
    user: CurrentUserDep,
    service: VideoServiceDep,
    file: Annotated[UploadFile, File(description="Source video file.")],
) -> Envelope[VideoRead]:
    """Upload the source video file and attach it to the video record."""
    await service.get(video_id)  # 404 if missing
    stored = await get_storage_service().save(
        data=await file.read(),
        filename=file.filename or "video",
        content_type=file.content_type,
        namespace="videos",
    )
    video = await service.attach_source(video_id, key=stored.key, url=stored.url)
    return Envelope(data=VideoRead.model_validate(video))
