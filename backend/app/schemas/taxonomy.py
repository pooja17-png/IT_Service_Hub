"""Category and Tag schemas."""

from __future__ import annotations

import uuid
from datetime import datetime

from pydantic import Field

from app.schemas.common import AppModel


class CategoryCreate(AppModel):
    slug: str = Field(min_length=1, max_length=80, pattern=r"^[a-z0-9-]+$")
    name: str = Field(min_length=1, max_length=120)
    description: str | None = Field(default=None, max_length=2000)


class CategoryUpdate(AppModel):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    description: str | None = Field(default=None, max_length=2000)


class CategoryRead(AppModel):
    id: uuid.UUID
    slug: str
    name: str
    description: str | None = None
    created_at: datetime
    updated_at: datetime


class TagCreate(AppModel):
    slug: str = Field(min_length=1, max_length=80, pattern=r"^[a-z0-9-]+$")
    name: str = Field(min_length=1, max_length=80)


class TagRead(AppModel):
    id: uuid.UUID
    slug: str
    name: str
