"""IT-alert service."""

from __future__ import annotations

import uuid

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import ValidationAppError
from app.models.alert import ITAlert
from app.models.user import User
from app.repositories.alert import ITAlertRepository
from app.schemas.alert import AlertCreate, AlertUpdate
from app.schemas.common import ErrorDetail
from app.services.content_base import ContentService


class AlertService(ContentService[ITAlert]):
    content_type = "alert"

    def __init__(self, session: AsyncSession) -> None:
        super().__init__(session, ITAlertRepository(session))

    def _snapshot(self, entity: ITAlert) -> dict:
        return {
            **super()._snapshot(entity),
            "title": entity.title,
            "summary": entity.summary,
            "body": entity.body,
            "severity": entity.severity.value,
            "kind": entity.kind.value,
            "op_status": entity.op_status.value,
            "audience": entity.audience,
            "affected_systems": entity.affected_systems,
            "category_id": str(entity.category_id) if entity.category_id else None,
            "tags": [t.slug for t in entity.tags],
        }

    @staticmethod
    def _validate_window(active_from, active_until) -> None:
        if active_from and active_until and active_until < active_from:
            raise ValidationAppError(
                "The alert's active window is invalid.",
                details=[
                    ErrorDetail(
                        field="active_until",
                        message="active_until must be on or after active_from.",
                    )
                ],
            )

    async def create(self, payload: AlertCreate, actor: User) -> ITAlert:
        await self._resolve_category(payload.category_id)
        self._validate_window(payload.active_from, payload.active_until)
        tags = await self._resolve_tags(payload.tag_slugs)
        alert = ITAlert(
            title=payload.title,
            summary=payload.summary,
            body=payload.body,
            severity=payload.severity,
            kind=payload.kind,
            op_status=payload.op_status,
            audience=payload.audience,
            affected_systems=payload.affected_systems or None,
            maintenance_window=payload.maintenance_window,
            active_from=payload.active_from,
            active_until=payload.active_until,
            category_id=payload.category_id,
            owner_id=actor.id,
            tags=tags or [],
        )
        return await self._finalize_create(alert, actor)

    async def update(
        self, alert_id: uuid.UUID, payload: AlertUpdate, actor: User
    ) -> ITAlert:
        alert = await self.get(alert_id)
        data = payload.model_dump(exclude_unset=True)

        new_from = data.get("active_from", alert.active_from)
        new_until = data.get("active_until", alert.active_until)
        self._validate_window(new_from, new_until)

        if "category_id" in data:
            await self._resolve_category(data["category_id"])
            alert.category_id = data["category_id"]
        if "tag_slugs" in data:
            alert.tags = await self._resolve_tags(data["tag_slugs"]) or []
        if "affected_systems" in data:
            alert.affected_systems = data["affected_systems"] or None

        for field in (
            "title",
            "summary",
            "body",
            "severity",
            "kind",
            "op_status",
            "audience",
            "maintenance_window",
            "active_from",
            "active_until",
        ):
            if field in data:
                setattr(alert, field, data[field])

        return await self._finalize_update(alert, actor)
