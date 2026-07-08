"""
Engagement schemas — bookmarks, search history, feedback, activity, analytics.

Grouped together because they are the small, user-centric tracking models that
share a shape (a user + a generic content/target reference + a timestamp). The
unified-search request/response schemas also live here since search drives most
of these signals.
"""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any

from pydantic import Field

from app.models.activity import ActivityType
from app.models.feedback import FeedbackRating
from app.schemas.common import AppModel

# --- Bookmarks ---------------------------------------------------------------

# The content types a user may bookmark / search / give feedback on. Central list
# so every generic endpoint validates against the same closed set.
CONTENT_TYPES = ("article", "video", "newsletter", "alert")


class BookmarkCreate(AppModel):
    content_type: str = Field(pattern=r"^(article|video|newsletter|alert)$")
    content_id: uuid.UUID
    title: str | None = Field(default=None, max_length=300)


class BookmarkRead(AppModel):
    id: uuid.UUID
    content_type: str
    content_id: uuid.UUID
    title: str | None = None
    created_at: datetime


# --- Search history ----------------------------------------------------------


class SearchHistoryRead(AppModel):
    id: uuid.UUID
    query: str
    scope: str | None = None
    result_count: int
    had_results: bool
    created_at: datetime


# --- Feedback ----------------------------------------------------------------


class FeedbackCreate(AppModel):
    content_type: str = Field(pattern=r"^(article|video|newsletter|alert|ai_answer)$")
    content_id: uuid.UUID
    rating: FeedbackRating
    comment: str | None = Field(default=None, max_length=2000)


class FeedbackRead(AppModel):
    id: uuid.UUID
    user_id: uuid.UUID | None = None
    content_type: str
    content_id: uuid.UUID
    rating: FeedbackRating
    comment: str | None = None
    resolved: bool
    created_at: datetime


# --- User activity -----------------------------------------------------------


class ActivityCreate(AppModel):
    """Client-emitted activity (e.g. a view). Server-side events are recorded
    directly by services, not through this schema."""

    activity_type: ActivityType
    target_type: str | None = Field(default=None, max_length=30)
    target_id: uuid.UUID | None = None
    label: str | None = Field(default=None, max_length=300)
    context: dict[str, Any] | None = None


class ActivityRead(AppModel):
    id: uuid.UUID
    activity_type: ActivityType
    target_type: str | None = None
    target_id: uuid.UUID | None = None
    label: str | None = None
    context: dict[str, Any] | None = None
    created_at: datetime


# --- Analytics events --------------------------------------------------------


class AnalyticsEventCreate(AppModel):
    name: str = Field(min_length=1, max_length=80)
    target_type: str | None = Field(default=None, max_length=30)
    target_id: uuid.UUID | None = None
    session_id: str | None = Field(default=None, max_length=64)
    properties: dict[str, Any] | None = None


class AnalyticsEventRead(AppModel):
    id: uuid.UUID
    name: str
    actor_id: uuid.UUID | None = None
    target_type: str | None = None
    target_id: uuid.UUID | None = None
    session_id: str | None = None
    properties: dict[str, Any] | None = None
    created_at: datetime


class AnalyticsCount(AppModel):
    """One row of the ``count by event name`` rollup."""

    name: str
    count: int
