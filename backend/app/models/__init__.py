"""
ORM models package.

Importing every model here ensures they are all registered on
``Base.metadata`` when this package is imported — which is what Alembic
autogeneration and ``create_all`` (tests) rely on to see the full schema. Import
models from ``app.models`` (not their individual modules) so new models are
picked up centrally.
"""

from app.db.base_class import Base, ContentStatus
from app.models.activity import ActivityType, UserActivity
from app.models.ai import (
    AIConversation,
    AIDocumentChunk,
    AIMessage,
    AIQueryLog,
)
from app.models.alert import (
    AlertKind,
    AlertOpStatus,
    AlertSeverity,
    ITAlert,
    alert_tags,
)
from app.models.analytics_event import AnalyticsEvent
from app.models.associations import role_permissions, user_roles
from app.models.audit_log import AuditAction, AuditLog, AuditOutcome
from app.models.bookmark import Bookmark
from app.models.content_version import ContentVersion
from app.models.feedback import Feedback, FeedbackRating
from app.models.knowledge import KnowledgeArticle, article_tags
from app.models.newsletter import Newsletter, newsletter_tags
from app.models.permission import Permission
from app.models.refresh_token import RefreshToken
from app.models.role import Role
from app.models.search_history import SearchHistory
from app.models.taxonomy import Category, Tag
from app.models.user import User, UserStatus
from app.models.user_session import UserSession
from app.models.video import (
    TrainingVideo,
    TranscriptSegment,
    VideoDifficulty,
    video_tags,
)

__all__ = [
    "Base",
    # Foundation
    "User",
    "UserStatus",
    "Role",
    "Permission",
    "RefreshToken",
    "UserSession",
    "AuditLog",
    "AuditAction",
    "AuditOutcome",
    "user_roles",
    "role_permissions",
    # Content lifecycle
    "ContentStatus",
    "ContentVersion",
    # Taxonomy
    "Category",
    "Tag",
    # Content types
    "KnowledgeArticle",
    "article_tags",
    "TrainingVideo",
    "TranscriptSegment",
    "VideoDifficulty",
    "video_tags",
    "Newsletter",
    "newsletter_tags",
    "ITAlert",
    "AlertSeverity",
    "AlertKind",
    "AlertOpStatus",
    "alert_tags",
    # Engagement & telemetry
    "Bookmark",
    "SearchHistory",
    "Feedback",
    "FeedbackRating",
    "UserActivity",
    "ActivityType",
    "AnalyticsEvent",
    # Enterprise AI Engine
    "AIDocumentChunk",
    "AIConversation",
    "AIMessage",
    "AIQueryLog",
]
