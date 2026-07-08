"""
Application entrypoint for the IT Service Hub backend.

The app factory (:func:`create_app`) assembles the application from focused,
config-driven modules:

* logging          — :func:`app.core.logging.configure_logging`
* lifespan         — startup/shutdown events (:func:`lifespan`)
* middleware stack — :func:`app.core.middleware.register_middleware`
* error handling   — :func:`app.core.exception_handlers.register_exception_handlers`
* CORS             — from ``settings.security``
* routing          — the versioned API router (``/api/v1``)

Everything the app needs is read from the centralized, validated configuration
(``app.core.config.settings``), so the same image runs in any environment with
only configuration changes. Business modules are added in future sprints as
routers under ``app/api/v1/endpoints/`` — the factory does not change.
"""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.api.v1.router import api_router
from app.core.config import settings
from app.core.exception_handlers import register_exception_handlers
from app.core.logging import configure_logging
from app.core.middleware import register_middleware
from app.core.settings.enums import StorageProvider
from app.db import dispose_engine

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application startup and shutdown events.

    Startup runs before the app accepts traffic; shutdown runs on graceful
    termination. We keep startup light (no blocking schema creation — migrations
    own the schema) and ensure the database connection pool is disposed cleanly
    on shutdown so no connections leak.
    """
    logger.info(
        "Startup: %s v%s [env=%s]",
        settings.project_name,
        settings.version,
        settings.environment.value,
    )
    if settings.features.enable_maintenance_mode:
        logger.warning("Maintenance mode is ENABLED — non-health requests will 503.")
    try:
        yield
    finally:
        logger.info("Shutdown: disposing database engine.")
        await dispose_engine()


def create_app() -> FastAPI:
    """Application factory — build and configure the FastAPI instance."""
    # Configure logging first so startup messages honor the configured format.
    configure_logging(settings)

    app = FastAPI(
        title=settings.project_name,
        version=settings.version,
        debug=settings.debug,
        openapi_url=settings.api.openapi_url,
        docs_url=f"{settings.api.v1_prefix}/docs",  # Swagger UI
        redoc_url=f"{settings.api.v1_prefix}/redoc",  # ReDoc
        lifespan=lifespan,
    )

    # CORS — origins/credentials come from centralized security config.
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.security.cors_origins,
        allow_credentials=settings.security.cors_allow_credentials,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=["X-Request-ID"],
    )

    # Custom middleware stack (context, access log, rate limit, headers, …).
    register_middleware(app)

    # Global exception handlers → canonical error envelope.
    register_exception_handlers(app)

    # Top-level liveness probe (kept for load balancers that probe the root).
    @app.get("/health", tags=["meta"])
    def health() -> dict[str, str]:
        """Liveness probe — used by orchestration / load balancers."""
        return {"status": "ok", "service": settings.project_name}

    @app.get(f"{settings.api.v1_prefix}/version", tags=["meta"])
    def version() -> dict[str, str]:
        """Report service version and environment (non-secret diagnostics)."""
        return {
            "service": settings.project_name,
            "version": settings.version,
            "environment": settings.environment.value,
        }

    # Serve locally-stored uploads. Only mounted for the local/network backend;
    # cloud backends return their own URLs and need no app-served route. The
    # route prefix matches StorageService's `_LOCAL_ROUTE_PREFIX`.
    if settings.storage.provider in (StorageProvider.LOCAL, StorageProvider.NETWORK):
        storage_root = Path(settings.storage.local_path)
        storage_root.mkdir(parents=True, exist_ok=True)
        app.mount(
            "/files",
            StaticFiles(directory=str(storage_root)),
            name="files",
        )

    app.include_router(api_router, prefix=settings.api.v1_prefix)

    return app


app = create_app()
