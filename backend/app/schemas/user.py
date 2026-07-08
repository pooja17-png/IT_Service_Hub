"""
User schemas.

Separate input/output models so the API contract is explicit and safe: the
password is only ever an *input* (``UserCreate``), and the hash is never part of
any output model — there is no field through which it could be serialized.
"""

from __future__ import annotations

import uuid
from datetime import datetime

from pydantic import EmailStr, Field

from app.models.user import UserStatus
from app.schemas.common import AppModel
from app.schemas.rbac import RoleRead


class UserBase(AppModel):
    email: EmailStr
    full_name: str = Field(min_length=1, max_length=200)


class UserCreate(UserBase):
    """Payload to provision a new user. Password is validated against policy in
    the service layer before hashing."""

    password: str = Field(min_length=1, max_length=128)
    role_codes: list[str] = Field(default_factory=list)


class UserRead(UserBase):
    """Public representation of a user — never includes the password hash."""

    id: uuid.UUID
    status: UserStatus
    is_superuser: bool
    roles: list[RoleRead] = []
    created_at: datetime
    updated_at: datetime


class UserUpdate(AppModel):
    """Admin-facing partial update of a user (PATCH semantics).

    Password changes go through a dedicated flow, not this schema; here an admin
    edits profile, status, and role assignment. All fields optional.
    """

    full_name: str | None = Field(default=None, min_length=1, max_length=200)
    status: UserStatus | None = None
    role_codes: list[str] | None = None


class CurrentUser(UserBase):
    """The authenticated user's own profile, flattened for the frontend.

    Roles and permissions are exposed as code lists so the UI can gate features
    without resolving the RBAC graph itself."""

    id: uuid.UUID
    status: UserStatus
    is_superuser: bool
    roles: list[str] = []
    permissions: list[str] = []
