"""
Shared content-management service.

Every governed content type (articles, videos, newsletters, alerts) shares the
exact same lifecycle rules — Draft → Publish → Archive, version snapshotting,
freshness stamping, soft delete, tag resolution, and audit logging. Rather than
re-implement those rules four times (and risk them drifting apart),
:class:`ContentService` implements them generically over any
``ContentLifecycleMixin`` model, and each module subclasses it with only its
model, repository, content-type label, and a ``_snapshot`` projection.

This is where the "content management" requirements (draft/publish/archive,
version history, categories, tags, audit logging, soft delete) are centralized.
"""

from __future__ import annotations

import logging
import uuid
from typing import Any, Generic, TypeVar

from sqlalchemy import func
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import NotFoundError, ValidationAppError
from app.db.base_class import ContentLifecycleMixin, ContentStatus
from app.models.audit_log import AuditAction
from app.models.content_version import ContentVersion
from app.models.taxonomy import Tag
from app.models.user import User
from app.repositories.base import BaseRepository
from app.repositories.content_version import ContentVersionRepository
from app.repositories.query import ListQuery
from app.repositories.taxonomy import CategoryRepository, TagRepository
from app.schemas.common import ErrorDetail
from app.services.audit_service import AuditService

logger = logging.getLogger(__name__)

ModelT = TypeVar("ModelT", bound=ContentLifecycleMixin)


class ContentService(Generic[ModelT]):
    """Generic lifecycle/governance operations for one content type."""

    #: Machine label for this content type ("article", "video", …). Used for the
    #: version-history key, audit target, and bookmark/feedback references.
    content_type: str

    def __init__(
        self,
        session: AsyncSession,
        repository: BaseRepository[ModelT],
    ) -> None:
        self._session = session
        self._repo = repository
        self._versions = ContentVersionRepository(session)
        self._categories = CategoryRepository(session)
        self._tags = TagRepository(session)
        self._audit = AuditService(session)

    # --- AI index sync ------------------------------------------------------
    async def _sync_ai_index(self, entity_id: uuid.UUID) -> None:
        """Keep the AI vector store consistent with a content unit's state.

        Called after every lifecycle transition: on publish the source is
        (re)ingested into the vector store; on unpublish/archive/delete its
        chunks are purged. Ingestion re-checks the live status, so passing the id
        after any transition does the right thing. Best-effort and gated by the
        AI feature flag — a failure here never fails the content operation, since
        the index can always be rebuilt via the admin reindex endpoint.

        Imported lazily so the (heavy) AI stack loads only when AI is enabled and
        a content transition actually occurs — module import stays cheap.
        """
        from app.core.config import settings

        if not settings.features.enable_ai:
            return
        try:
            from app.services.ai.ingestion import IngestionService

            await IngestionService(self._session).ingest_source(
                self.content_type, entity_id
            )
        except Exception:  # noqa: BLE001 - index sync must never break content ops
            logger.warning(
                "AI index sync failed for %s %s; rebuild via /ai/reindex.",
                self.content_type,
                entity_id,
                exc_info=True,
            )

    # --- subclass hook ------------------------------------------------------
    def _snapshot(self, entity: ModelT) -> dict[str, Any]:
        """Serialize the content-specific fields for the version snapshot.

        Subclasses override to capture their own columns; the base captures the
        lifecycle fields common to all.
        """
        return {
            "status": entity.status.value,
            "version": entity.version,
        }

    # --- reads --------------------------------------------------------------
    async def get(self, entity_id: uuid.UUID) -> ModelT:
        entity = await self._repo.get(entity_id)
        if entity is None:
            raise NotFoundError(f"{self.content_type.capitalize()} not found.")
        return entity

    async def list(
        self, query: ListQuery, *, published_only: bool = False
    ) -> tuple[list[ModelT], int]:
        """Paginated list. ``published_only`` restricts to the public corpus —
        the guarantee that drafts never leak to end users or AI/search."""
        extra = None
        if published_only:
            extra = [self._repo.model.status == ContentStatus.PUBLISHED]  # type: ignore[attr-defined]
        return await self._repo.paginate(query, extra_filters=extra)

    # --- taxonomy helpers ---------------------------------------------------
    async def _resolve_category(self, category_id: uuid.UUID | None) -> None:
        if category_id is None:
            return
        if await self._categories.get(category_id) is None:
            raise ValidationAppError(
                "The specified category does not exist.",
                details=[ErrorDetail(field="category_id", message=str(category_id))],
            )

    async def _resolve_tags(self, tag_slugs: list[str] | None) -> list[Tag] | None:
        """Resolve tag slugs to Tag rows, creating any that don't exist yet.

        Authors work in one shared vocabulary; unknown slugs auto-provision a tag
        rather than failing, so tagging stays frictionless while still backed by
        real rows the taxonomy endpoints can manage.
        """
        if tag_slugs is None:
            return None
        wanted = [s.strip().lower() for s in tag_slugs if s.strip()]
        if not wanted:
            return []
        existing = {t.slug: t for t in await self._tags.get_by_slugs(wanted)}
        resolved: list[Tag] = []
        for slug in dict.fromkeys(wanted):  # de-dupe, preserve order
            tag = existing.get(slug)
            if tag is None:
                tag = await self._tags.add(Tag(slug=slug, name=slug.replace("-", " ")))
            resolved.append(tag)
        return resolved

    # --- version snapshots --------------------------------------------------
    async def _record_version(
        self, entity: ModelT, actor: User | None, change_summary: str | None
    ) -> None:
        snapshot = ContentVersion(
            content_type=self.content_type,
            content_id=entity.id,  # type: ignore[attr-defined]
            version=entity.version,
            status=entity.status.value,
            author_id=actor.id if actor else None,
            author_label=actor.email if actor else None,
            change_summary=change_summary,
            snapshot=self._snapshot(entity),
        )
        await self._versions.add(snapshot)

    async def version_history(self, entity_id: uuid.UUID) -> list[ContentVersion]:
        await self.get(entity_id)  # 404 if missing
        return await self._versions.list_for(self.content_type, entity_id)

    # --- lifecycle transitions ---------------------------------------------
    async def _finalize_create(
        self, entity: ModelT, actor: User | None, change_summary: str | None = None
    ) -> ModelT:
        """Persist a new content entity as a draft + its v1 snapshot + audit."""
        saved = await self._repo.add(entity)
        await self._record_version(saved, actor, change_summary or "Created")
        await self._audit.log(
            AuditAction.CONTENT_CREATED,
            actor_id=actor.id if actor else None,
            actor_label=actor.email if actor else None,
            target_type=self.content_type,
            target_id=str(saved.id),  # type: ignore[attr-defined]
        )
        return saved

    async def _finalize_update(
        self, entity: ModelT, actor: User | None, change_summary: str | None = None
    ) -> ModelT:
        """Bump version, snapshot, and audit an edit to existing content."""
        entity.version += 1
        entity.reviewed_at = func.now()  # type: ignore[assignment]
        saved = await self._repo.update(entity)
        await self._record_version(saved, actor, change_summary)
        await self._audit.log(
            AuditAction.CONTENT_UPDATED,
            actor_id=actor.id if actor else None,
            actor_label=actor.email if actor else None,
            target_type=self.content_type,
            target_id=str(saved.id),  # type: ignore[attr-defined]
        )
        return saved

    async def publish(
        self, entity_id: uuid.UUID, actor: User, change_summary: str | None = None
    ) -> ModelT:
        """Transition to Published, stamping ``published_at`` on first publish."""
        entity = await self.get(entity_id)
        entity.status = ContentStatus.PUBLISHED
        if entity.published_at is None:
            entity.published_at = func.now()  # type: ignore[assignment]
        entity.reviewed_at = func.now()  # type: ignore[assignment]
        entity.version += 1
        saved = await self._repo.update(entity)
        await self._record_version(saved, actor, change_summary or "Published")
        await self._audit.log(
            AuditAction.CONTENT_PUBLISHED,
            actor_id=actor.id,
            actor_label=actor.email,
            target_type=self.content_type,
            target_id=str(saved.id),  # type: ignore[attr-defined]
        )
        await self._sync_ai_index(saved.id)  # type: ignore[attr-defined]
        return saved

    async def archive(
        self, entity_id: uuid.UUID, actor: User, change_summary: str | None = None
    ) -> ModelT:
        """Transition to Archived — removed from the live corpus, still stored."""
        entity = await self.get(entity_id)
        entity.status = ContentStatus.ARCHIVED
        entity.version += 1
        saved = await self._repo.update(entity)
        await self._record_version(saved, actor, change_summary or "Archived")
        await self._audit.log(
            AuditAction.CONTENT_ARCHIVED,
            actor_id=actor.id,
            actor_label=actor.email,
            target_type=self.content_type,
            target_id=str(saved.id),  # type: ignore[attr-defined]
        )
        await self._sync_ai_index(saved.id)  # type: ignore[attr-defined]
        return saved

    async def to_draft(self, entity_id: uuid.UUID, actor: User) -> ModelT:
        """Return published/archived content to Draft (unpublish)."""
        entity = await self.get(entity_id)
        entity.status = ContentStatus.DRAFT
        entity.version += 1
        saved = await self._repo.update(entity)
        await self._record_version(saved, actor, "Reverted to draft")
        await self._audit.log(
            AuditAction.CONTENT_UPDATED,
            actor_id=actor.id,
            actor_label=actor.email,
            target_type=self.content_type,
            target_id=str(saved.id),  # type: ignore[attr-defined]
        )
        await self._sync_ai_index(saved.id)  # type: ignore[attr-defined]
        return saved

    async def delete(self, entity_id: uuid.UUID, actor: User) -> None:
        """Soft-delete the content unit and audit it."""
        entity = await self.get(entity_id)
        await self._repo.delete(entity)
        await self._audit.log(
            AuditAction.CONTENT_DELETED,
            actor_id=actor.id,
            actor_label=actor.email,
            target_type=self.content_type,
            target_id=str(entity_id),
        )
        await self._sync_ai_index(entity_id)
