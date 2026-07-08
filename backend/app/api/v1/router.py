"""
Aggregate router for API v1.

Feature routers are registered here as they are implemented. Each business module
adds exactly one ``include_router`` line — the versioned surface grows without
touching the app factory.
"""

from __future__ import annotations

from fastapi import APIRouter

from app.api.v1.endpoints import (
    activity,
    ai,
    alerts,
    audit,
    auth,
    bookmarks,
    categories,
    feedback,
    health,
    knowledge,
    metrics,
    newsletters,
    search,
    users,
    videos,
)

api_router = APIRouter()

# --- Foundation ---
api_router.include_router(health.router, prefix="/health", tags=["health"])
api_router.include_router(auth.router, prefix="/auth", tags=["auth"])
api_router.include_router(users.router, prefix="/users", tags=["users"])

# --- Content management ---
api_router.include_router(categories.router, prefix="/taxonomy", tags=["taxonomy"])
api_router.include_router(knowledge.router, prefix="/knowledge", tags=["knowledge"])
api_router.include_router(videos.router, prefix="/videos", tags=["videos"])
api_router.include_router(newsletters.router, prefix="/newsletters", tags=["newsletters"])
api_router.include_router(alerts.router, prefix="/alerts", tags=["alerts"])

# --- Enterprise AI Engine ---
api_router.include_router(ai.router, prefix="/ai", tags=["ai"])

# --- Discovery & engagement ---
api_router.include_router(search.router, prefix="/search", tags=["search"])
api_router.include_router(bookmarks.router, prefix="/bookmarks", tags=["bookmarks"])
api_router.include_router(feedback.router, prefix="/feedback", tags=["feedback"])

# --- Tracking & analytics ---
# activity.router carries both /activity/* and /analytics/* paths.
api_router.include_router(activity.router, tags=["analytics"])

# --- Observability & governance ---
api_router.include_router(metrics.router, prefix="/metrics", tags=["observability"])
api_router.include_router(audit.router, prefix="/audit", tags=["audit"])
