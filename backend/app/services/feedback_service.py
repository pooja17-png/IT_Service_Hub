"""Feedback service — helpful/not-helpful + comments on content."""

from __future__ import annotations

import uuid

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import NotFoundError
from app.models.activity import ActivityType
from app.models.audit_log import AuditAction
from app.models.feedback import Feedback
from app.models.user import User
from app.repositories.feedback import FeedbackRepository
from app.repositories.query import ListQuery
from app.schemas.engagement import FeedbackCreate
from app.services.audit_service import AuditService
from app.services.tracking_service import TrackingService


class FeedbackService:
    def __init__(self, session: AsyncSession) -> None:
        self._repo = FeedbackRepository(session)
        self._tracking = TrackingService(session)
        self._audit = AuditService(session)

    async def submit(self, payload: FeedbackCreate, user: User) -> Feedback:
        feedback = await self._repo.add(
            Feedback(
                user_id=user.id,
                content_type=payload.content_type,
                content_id=payload.content_id,
                rating=payload.rating,
                comment=payload.comment,
            )
        )
        await self._tracking.record_activity(
            user.id,
            ActivityType.FEEDBACK,
            target_type=payload.content_type,
            target_id=payload.content_id,
            context={"rating": payload.rating.value},
        )
        await self._audit.log(
            AuditAction.FEEDBACK_SUBMITTED,
            actor_id=user.id,
            actor_label=user.email,
            target_type=payload.content_type,
            target_id=str(payload.content_id),
            metadata={"rating": payload.rating.value},
        )
        return feedback

    async def list(self, query: ListQuery) -> tuple[list[Feedback], int]:
        """Admin-facing feedback triage list."""
        return await self._repo.paginate(query)

    async def resolve(self, feedback_id: uuid.UUID, admin: User) -> Feedback:
        feedback = await self._repo.get(feedback_id)
        if feedback is None:
            raise NotFoundError("Feedback not found.")
        feedback.resolved = True
        feedback = await self._repo.update(feedback)
        await self._audit.log(
            AuditAction.FEEDBACK_RESOLVED,
            actor_id=admin.id,
            actor_label=admin.email,
            target_type="feedback",
            target_id=str(feedback_id),
        )
        return feedback
