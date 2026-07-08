"""
Global exception handlers — the single place HTTP error responses are shaped.

Registered on the app in the factory. Every handler renders the canonical
:class:`~app.schemas.common.ErrorResponse` envelope so clients get one
consistent error contract, and every handler stamps the ``request_id`` from the
request context so a client-visible error can be correlated with server logs.

Security posture: unexpected (unhandled) exceptions are always logged in full
server-side, but the response body never leaks internals unless ``APP_DEBUG`` is
on — production clients see a generic message and the request id, nothing more.
"""

from __future__ import annotations

import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.core.config import settings
from app.core.errors import AppError
from app.core.observability.error_monitoring import report_exception
from app.core.request_context import get_request_id
from app.schemas.common import ErrorBody, ErrorDetail, ErrorResponse, ResponseMeta

logger = logging.getLogger("app.error")


def _render(status_code: int, body: ErrorBody) -> JSONResponse:
    payload = ErrorResponse(error=body, meta=ResponseMeta(request_id=get_request_id()))
    # mode="json" so datetimes/UUIDs serialize correctly inside JSONResponse.
    return JSONResponse(status_code=status_code, content=payload.model_dump(mode="json"))


async def _handle_app_error(request: Request, exc: AppError) -> JSONResponse:
    # Client/expected errors log at WARNING; genuine 5xx at ERROR.
    log = logger.error if exc.status_code >= 500 else logger.warning
    log("AppError %s (%s): %s", exc.code, exc.status_code, exc.message)
    body = ErrorBody(code=exc.code, message=exc.message, details=exc.details)
    return _render(exc.status_code, body)


async def _handle_validation_error(
    request: Request, exc: RequestValidationError
) -> JSONResponse:
    details = [
        ErrorDetail(
            field=".".join(str(p) for p in err.get("loc", []) if p != "body"),
            message=err.get("msg", "Invalid value."),
        )
        for err in exc.errors()
    ]
    body = ErrorBody(
        code="validation_error",
        message="The request failed validation.",
        details=details,
    )
    return _render(422, body)


async def _handle_http_exception(
    request: Request, exc: StarletteHTTPException
) -> JSONResponse:
    body = ErrorBody(code=f"http_{exc.status_code}", message=str(exc.detail))
    return _render(exc.status_code, body)


async def _handle_unexpected(request: Request, exc: Exception) -> JSONResponse:
    # Funnel through the pluggable error reporter (structured capture + metric).
    # This is the single seam where unhandled 5xx errors are captured; a real
    # backend (e.g. Sentry) is swapped in behind it without touching this handler.
    report_exception(exc, method=request.method, path=request.url.path)
    message = (
        f"{type(exc).__name__}: {exc}"
        if settings.debug
        else "An internal server error occurred."
    )
    return _render(500, ErrorBody(code="internal_error", message=message))


def register_exception_handlers(app: FastAPI) -> None:
    """Attach all handlers to the application (called from the app factory)."""
    app.add_exception_handler(AppError, _handle_app_error)
    app.add_exception_handler(RequestValidationError, _handle_validation_error)
    app.add_exception_handler(StarletteHTTPException, _handle_http_exception)
    app.add_exception_handler(Exception, _handle_unexpected)
