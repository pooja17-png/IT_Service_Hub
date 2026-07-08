"""
Service layer — application/business logic orchestrated over repositories.

Services are the transaction-agnostic use-case boundary: API endpoints depend on
services (via DI), services depend on repositories and security primitives, and
nothing in this layer imports FastAPI. Errors are raised as typed
:mod:`app.core.errors` exceptions.
"""

from app.services.alert_service import AlertService
from app.services.audit_service import AuditService
from app.services.auth_service import AuthService
from app.services.authorization_service import AuthorizationService
from app.services.bookmark_service import BookmarkService
from app.services.content_base import ContentService
from app.services.feedback_service import FeedbackService
from app.services.knowledge_service import KnowledgeService
from app.services.newsletter_service import NewsletterService
from app.services.search_service import SearchService
from app.services.taxonomy_service import TaxonomyService
from app.services.tracking_service import TrackingService
from app.services.user_service import UserService
from app.services.video_service import VideoService

__all__ = [
    # Foundation
    "AuthService",
    "UserService",
    "AuthorizationService",
    "AuditService",
    # Content management
    "ContentService",
    "TaxonomyService",
    "KnowledgeService",
    "VideoService",
    "NewsletterService",
    "AlertService",
    # Engagement & telemetry
    "BookmarkService",
    "FeedbackService",
    "TrackingService",
    "SearchService",
]
