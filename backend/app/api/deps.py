"""
API dependency-injection providers.

FastAPI's ``Depends`` graph is the composition root for the request path. This
module wires it: a request-scoped DB session → services → the authenticated
user → authorization guards. Endpoints declare *what* they need (a service, the
current user, a required permission) and receive it constructed — they never new
up a repository or decode a token themselves.

The ``Annotated[...]`` aliases at the bottom let endpoints write
``user: CurrentUserDep`` instead of repeating ``Depends(...)`` everywhere.
"""

from __future__ import annotations

import uuid
from collections.abc import Callable
from typing import Annotated

from fastapi import Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import PermissionDeniedError, TokenInvalidError
from app.core.security.tokens import TokenError, TokenType, decode_token
from app.db import get_session
from app.models.user import User
from app.services.ai import AIAnalyticsService, AIService, IngestionService
from app.services.alert_service import AlertService
from app.services.audit_service import AuditService
from app.services.auth_service import AuthService
from app.services.authorization_service import AuthorizationService
from app.services.bookmark_service import BookmarkService
from app.services.feedback_service import FeedbackService
from app.services.knowledge_service import KnowledgeService
from app.services.newsletter_service import NewsletterService
from app.services.search_service import SearchService
from app.services.taxonomy_service import TaxonomyService
from app.services.tracking_service import TrackingService
from app.services.user_service import UserService
from app.services.video_service import VideoService

# auto_error=False → we raise our own typed error (uniform envelope) instead of
# FastAPI's default 403 when the Authorization header is missing.
_bearer_scheme = HTTPBearer(auto_error=False)


# --- session & services -----------------------------------------------------
SessionDep = Annotated[AsyncSession, Depends(get_session)]


def get_auth_service(session: SessionDep) -> AuthService:
    return AuthService(session)


def get_audit_service(session: SessionDep) -> AuditService:
    return AuditService(session)


def get_user_service(session: SessionDep) -> UserService:
    return UserService(session)


def get_taxonomy_service(session: SessionDep) -> TaxonomyService:
    return TaxonomyService(session)


def get_knowledge_service(session: SessionDep) -> KnowledgeService:
    return KnowledgeService(session)


def get_video_service(session: SessionDep) -> VideoService:
    return VideoService(session)


def get_newsletter_service(session: SessionDep) -> NewsletterService:
    return NewsletterService(session)


def get_alert_service(session: SessionDep) -> AlertService:
    return AlertService(session)


def get_bookmark_service(session: SessionDep) -> BookmarkService:
    return BookmarkService(session)


def get_feedback_service(session: SessionDep) -> FeedbackService:
    return FeedbackService(session)


def get_tracking_service(session: SessionDep) -> TrackingService:
    return TrackingService(session)


def get_search_service(session: SessionDep) -> SearchService:
    return SearchService(session)


def get_ai_service(session: SessionDep) -> AIService:
    return AIService(session)


def get_ingestion_service(session: SessionDep) -> IngestionService:
    return IngestionService(session)


def get_ai_analytics_service(session: SessionDep) -> AIAnalyticsService:
    return AIAnalyticsService(session)


AuthServiceDep = Annotated[AuthService, Depends(get_auth_service)]
AuditServiceDep = Annotated[AuditService, Depends(get_audit_service)]
UserServiceDep = Annotated[UserService, Depends(get_user_service)]
TaxonomyServiceDep = Annotated[TaxonomyService, Depends(get_taxonomy_service)]
KnowledgeServiceDep = Annotated[KnowledgeService, Depends(get_knowledge_service)]
VideoServiceDep = Annotated[VideoService, Depends(get_video_service)]
NewsletterServiceDep = Annotated[NewsletterService, Depends(get_newsletter_service)]
AlertServiceDep = Annotated[AlertService, Depends(get_alert_service)]
BookmarkServiceDep = Annotated[BookmarkService, Depends(get_bookmark_service)]
FeedbackServiceDep = Annotated[FeedbackService, Depends(get_feedback_service)]
TrackingServiceDep = Annotated[TrackingService, Depends(get_tracking_service)]
SearchServiceDep = Annotated[SearchService, Depends(get_search_service)]
AIServiceDep = Annotated[AIService, Depends(get_ai_service)]
IngestionServiceDep = Annotated[IngestionService, Depends(get_ingestion_service)]
AIAnalyticsServiceDep = Annotated[
    AIAnalyticsService, Depends(get_ai_analytics_service)
]


# --- authentication ---------------------------------------------------------
async def get_current_user(
    request: Request,
    session: SessionDep,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer_scheme)],
) -> User:
    """
    Resolve the authenticated user from the bearer access token.

    Decodes + validates the JWT, then loads the user (roles/permissions eager-
    loaded) so authorization can run without further queries. Raises a typed
    :class:`TokenInvalidError` on any failure.
    """
    if credentials is None or not credentials.credentials:
        raise TokenInvalidError("Missing bearer token.")

    try:
        payload = decode_token(credentials.credentials, expected_type=TokenType.ACCESS)
    except TokenError as exc:
        raise TokenInvalidError(str(exc)) from exc

    try:
        user_id = uuid.UUID(str(payload.get("sub")))
    except (ValueError, TypeError) as exc:
        raise TokenInvalidError("Malformed token subject.") from exc

    user = await UserService(session).get_by_id_or_none(user_id)
    if user is None or not user.is_active:
        raise TokenInvalidError("User is inactive or no longer exists.")
    return user


CurrentUserDep = Annotated[User, Depends(get_current_user)]


async def get_current_user_optional(
    request: Request,
    session: SessionDep,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer_scheme)],
) -> User | None:
    """Resolve the current user if a valid token is present, else ``None``.

    For endpoints that work anonymously but personalize when authenticated (the
    unified search records history only for a known user). Never raises on a
    missing/invalid token — it simply yields ``None``.
    """
    if credentials is None or not credentials.credentials:
        return None
    try:
        return await get_current_user(request, session, credentials)
    except TokenInvalidError:
        return None


CurrentUserOptionalDep = Annotated["User | None", Depends(get_current_user_optional)]


# --- authorization guards ---------------------------------------------------
def require_permission(permission_code: str) -> Callable[[User], User]:
    """Dependency factory: require a specific permission on the current user."""

    async def _guard(user: CurrentUserDep) -> User:
        AuthorizationService.require_permission(user, permission_code)
        return user

    return _guard


def require_role(role_code: str) -> Callable[[User], User]:
    """Dependency factory: require a specific role on the current user."""

    async def _guard(user: CurrentUserDep) -> User:
        AuthorizationService.require_role(user, role_code)
        return user

    return _guard


async def require_superuser(user: CurrentUserDep) -> User:
    if not user.is_superuser:
        raise PermissionDeniedError("Superuser privilege required.")
    return user
