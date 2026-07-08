"""IT-alert schemas."""

from __future__ import annotations

import uuid
from datetime import datetime

from pydantic import Field

from app.db.base_class import ContentStatus
from app.models.alert import AlertKind, AlertOpStatus, AlertSeverity
from app.schemas.common import AppModel
from app.schemas.taxonomy import CategoryRead, TagRead


class AlertCreate(AppModel):
    title: str = Field(min_length=1, max_length=300)
    summary: str = Field(default="", max_length=1000)
    body: str = Field(default="")
    severity: AlertSeverity = AlertSeverity.INFO
    kind: AlertKind = AlertKind.ANNOUNCEMENT
    op_status: AlertOpStatus = AlertOpStatus.INVESTIGATING
    audience: str | None = Field(default=None, max_length=200)
    affected_systems: list[str] = Field(default_factory=list)
    maintenance_window: str | None = Field(default=None, max_length=200)
    active_from: datetime | None = None
    active_until: datetime | None = None
    category_id: uuid.UUID | None = None
    tag_slugs: list[str] = Field(default_factory=list)


class AlertUpdate(AppModel):
    title: str | None = Field(default=None, min_length=1, max_length=300)
    summary: str | None = Field(default=None, max_length=1000)
    body: str | None = None
    severity: AlertSeverity | None = None
    kind: AlertKind | None = None
    op_status: AlertOpStatus | None = None
    audience: str | None = Field(default=None, max_length=200)
    affected_systems: list[str] | None = None
    maintenance_window: str | None = Field(default=None, max_length=200)
    active_from: datetime | None = None
    active_until: datetime | None = None
    category_id: uuid.UUID | None = None
    tag_slugs: list[str] | None = None


class AlertRead(AppModel):
    id: uuid.UUID
    title: str
    summary: str
    body: str
    severity: AlertSeverity
    kind: AlertKind
    op_status: AlertOpStatus
    audience: str | None = None
    affected_systems: list[str] | None = None
    maintenance_window: str | None = None
    active_from: datetime | None = None
    active_until: datetime | None = None
    status: ContentStatus
    version: int
    owner_id: uuid.UUID | None = None
    category: CategoryRead | None = None
    tags: list[TagRead] = []
    published_at: datetime | None = None
    reviewed_at: datetime | None = None
    created_at: datetime
    updated_at: datetime


class AlertSummary(AppModel):
    id: uuid.UUID
    title: str
    summary: str
    severity: AlertSeverity
    kind: AlertKind
    op_status: AlertOpStatus
    audience: str | None = None
    active_from: datetime | None = None
    active_until: datetime | None = None
    status: ContentStatus
    category: CategoryRead | None = None
    tags: list[TagRead] = []
    updated_at: datetime
