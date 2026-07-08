"""Read schemas for roles and permissions (RBAC)."""

from __future__ import annotations

import uuid

from app.schemas.common import AppModel


class PermissionRead(AppModel):
    id: uuid.UUID
    code: str
    name: str
    description: str | None = None
    resource: str


class RoleRead(AppModel):
    id: uuid.UUID
    code: str
    name: str
    description: str | None = None
    is_system: bool
    permissions: list[PermissionRead] = []
