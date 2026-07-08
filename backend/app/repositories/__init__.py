"""
Repository layer — the sole boundary between the application and the ORM.

Services receive an ``AsyncSession`` and construct the repositories they need.
Concentrating all query logic here keeps the service layer persistence-agnostic
and testable.
"""

from app.repositories.activity import UserActivityRepository
from app.repositories.alert import ITAlertRepository
from app.repositories.analytics_event import AnalyticsEventRepository
from app.repositories.audit_log import AuditLogRepository
from app.repositories.base import BaseRepository
from app.repositories.bookmark import BookmarkRepository
from app.repositories.content_version import ContentVersionRepository
from app.repositories.feedback import FeedbackRepository
from app.repositories.knowledge import KnowledgeArticleRepository
from app.repositories.newsletter import NewsletterRepository
from app.repositories.rbac import PermissionRepository, RoleRepository
from app.repositories.refresh_token import RefreshTokenRepository
from app.repositories.search_history import SearchHistoryRepository
from app.repositories.taxonomy import CategoryRepository, TagRepository
from app.repositories.user import UserRepository
from app.repositories.user_session import UserSessionRepository
from app.repositories.video import TrainingVideoRepository

__all__ = [
    "BaseRepository",
    # Foundation
    "UserRepository",
    "RoleRepository",
    "PermissionRepository",
    "RefreshTokenRepository",
    "UserSessionRepository",
    "AuditLogRepository",
    # Content management
    "ContentVersionRepository",
    "CategoryRepository",
    "TagRepository",
    "KnowledgeArticleRepository",
    "TrainingVideoRepository",
    "NewsletterRepository",
    "ITAlertRepository",
    # Engagement & telemetry
    "BookmarkRepository",
    "SearchHistoryRepository",
    "FeedbackRepository",
    "UserActivityRepository",
    "AnalyticsEventRepository",
]
