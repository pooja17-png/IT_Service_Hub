"""
HTTP middleware stack.

Each middleware is small, single-purpose, and config-driven, and they are
registered in the app factory. Ordering matters (see :func:`register_middleware`):
request context is established first so everything downstream — including error
handling, access logging, metrics, and audit — can see the request id.

Included:

* :class:`RequestContextMiddleware` — assigns/propagates a request id and client
  info, and echoes the id back in the ``X-Request-ID`` response header.
* :class:`AccessLogMiddleware` — structured access log with method, path,
  status, and duration.
* :class:`PerformanceMonitoringMiddleware` — records per-request latency into the
  metrics registry, tracks in-flight requests, flags slow requests, and adds a
  ``Server-Timing`` header.
* :class:`RateLimitMiddleware` — throttles by client using the pluggable limiter.
* :class:`InputSanitizationMiddleware` — rejects oversized/malformed bodies and
  strips dangerous control bytes from inbound text.
* :class:`SecurityHeadersMiddleware` — standard hardening headers (CSP, HSTS, …).
* :class:`MaintenanceModeMiddleware` — short-circuits traffic during maintenance.
"""

from __future__ import annotations

import logging
import time
import uuid

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

from app.core.config import settings
from app.core.metrics_bridge import increment_metric, set_gauge_metric
from app.core.observability.metrics import get_metrics_collector
from app.core.observability.sanitization import contains_control_characters
from app.core.rate_limit import RateLimiter, default_rate_limiter
from app.core.request_context import get_request_id, set_request_context

access_logger = logging.getLogger("app.access")
perf_logger = logging.getLogger("app.performance")

REQUEST_ID_HEADER = "X-Request-ID"

# Static hardening headers (dynamic ones — CSP/HSTS — are added from config).
_STATIC_SECURITY_HEADERS = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "X-XSS-Protection": "0",  # modern guidance: disable the legacy auditor
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Cross-Origin-Opener-Policy": "same-origin",
    "Cross-Origin-Resource-Policy": "same-origin",
}


def _client_ip(request: Request) -> str | None:
    """Best-effort client IP, honoring a reverse proxy's X-Forwarded-For."""
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else None


def _route_template(request: Request) -> str:
    """The matched route's path template, or the raw path as a fallback.

    Uses the template (e.g. ``/api/v1/users/{user_id}``) so metric labels stay
    bounded — raw paths with ids would explode cardinality.
    """
    route = request.scope.get("route")
    return getattr(route, "path", None) or request.url.path


class RequestContextMiddleware(BaseHTTPMiddleware):
    """Establish per-request context and echo the request id back to the client."""

    async def dispatch(self, request: Request, call_next):  # type: ignore[override]
        request_id = request.headers.get(REQUEST_ID_HEADER) or uuid.uuid4().hex
        set_request_context(
            request_id=request_id,
            client_ip=_client_ip(request),
            user_agent=request.headers.get("user-agent"),
        )
        response = await call_next(request)
        response.headers[REQUEST_ID_HEADER] = request_id
        return response


class AccessLogMiddleware(BaseHTTPMiddleware):
    """Emit one structured access-log line per request with latency."""

    async def dispatch(self, request: Request, call_next):  # type: ignore[override]
        start = time.perf_counter()
        response = await call_next(request)
        duration_ms = (time.perf_counter() - start) * 1000
        access_logger.info(
            "%s %s -> %s (%.1fms) [request_id=%s]",
            request.method,
            request.url.path,
            response.status_code,
            duration_ms,
            get_request_id(),
        )
        return response


class PerformanceMonitoringMiddleware(BaseHTTPMiddleware):
    """Record latency + throughput into the metrics registry and flag slow calls.

    Runs *inside* the routing layer so ``request.scope['route']`` is populated by
    the time the response returns, giving us the low-cardinality route template.
    """

    def __init__(self, app, *, slow_request_ms: int) -> None:
        super().__init__(app)
        self._slow_ms = slow_request_ms
        self._collector = get_metrics_collector()

    async def dispatch(self, request: Request, call_next):  # type: ignore[override]
        set_gauge_metric("http_requests_in_flight", self._inflight(+1))
        start = time.perf_counter()
        try:
            response = await call_next(request)
        except Exception:
            # The exception handler will produce the 500; record the failed call
            # so error latency is not invisible, then re-raise.
            duration_ms = (time.perf_counter() - start) * 1000
            self._collector.observe_request(
                request.method, _route_template(request), 500, duration_ms
            )
            set_gauge_metric("http_requests_in_flight", self._inflight(-1))
            raise

        duration_ms = (time.perf_counter() - start) * 1000
        route = _route_template(request)
        self._collector.observe_request(request.method, route, response.status_code, duration_ms)
        set_gauge_metric("http_requests_in_flight", self._inflight(-1))

        if duration_ms >= self._slow_ms:
            increment_metric("http_slow_requests_total")
            perf_logger.warning(
                "Slow request: %s %s took %.1fms (threshold %dms) [request_id=%s]",
                request.method,
                route,
                duration_ms,
                self._slow_ms,
                get_request_id(),
            )

        # Expose server processing time to clients / browser devtools.
        response.headers["Server-Timing"] = f"app;dur={duration_ms:.1f}"
        return response

    # Simple in-flight counter kept on the instance (single process).
    _inflight_count = 0

    def _inflight(self, delta: int) -> int:
        PerformanceMonitoringMiddleware._inflight_count = max(
            0, PerformanceMonitoringMiddleware._inflight_count + delta
        )
        return PerformanceMonitoringMiddleware._inflight_count


class RateLimitMiddleware(BaseHTTPMiddleware):
    """Throttle requests per client using the configured limiter.

    The health probe is exempt so orchestration checks are never throttled."""

    def __init__(self, app, limiter: RateLimiter | None = None) -> None:
        super().__init__(app)
        self._limiter = limiter or default_rate_limiter

    async def dispatch(self, request: Request, call_next):  # type: ignore[override]
        if request.url.path == settings.api.health_url:
            return await call_next(request)

        key = _client_ip(request) or "anonymous"
        result = self._limiter.check(
            key,
            limit=settings.security.rate_limit_per_minute,
            window_seconds=60,
        )
        if not result.allowed:
            increment_metric("rate_limited_requests_total")
            response = JSONResponse(
                status_code=429,
                content={
                    "success": False,
                    "error": {
                        "code": "rate_limited",
                        "message": "Too many requests. Please slow down.",
                        "details": [],
                    },
                },
            )
            response.headers["Retry-After"] = str(result.retry_after_seconds)
            return response

        response = await call_next(request)
        response.headers["X-RateLimit-Limit"] = str(result.limit)
        response.headers["X-RateLimit-Remaining"] = str(result.remaining)
        return response


class InputSanitizationMiddleware(BaseHTTPMiddleware):
    """Reject oversized/malformed request bodies before they reach handlers.

    * Enforces a maximum body size (declared ``Content-Length``) → 413.
    * Rejects textual (JSON/form) bodies that carry null bytes or disallowed
      control characters → 400, before deserialization.

    Multipart uploads are exempt from the control-character scan (binary payloads
    legitimately contain such bytes); the storage layer sanitizes file names and
    the size cap still applies. Field-level trimming remains Pydantic's job — this
    is a coarse, early gate, not a replacement for schema validation.
    """

    def __init__(self, app, *, max_body_bytes: int) -> None:
        super().__init__(app)
        self._max_body_bytes = max_body_bytes

    @staticmethod
    def _reject(code: str, message: str, status_code: int) -> JSONResponse:
        return JSONResponse(
            status_code=status_code,
            content={"success": False, "error": {"code": code, "message": message, "details": []}},
        )

    async def dispatch(self, request: Request, call_next):  # type: ignore[override]
        content_length = request.headers.get("content-length")
        if content_length is not None:
            try:
                if int(content_length) > self._max_body_bytes:
                    increment_metric("rejected_requests_total", reason="body_too_large")
                    return self._reject(
                        "request_too_large",
                        "Request body exceeds the maximum allowed size.",
                        413,
                    )
            except ValueError:
                return self._reject("invalid_request", "Malformed Content-Length header.", 400)

        content_type = request.headers.get("content-type", "")
        is_textual = (
            "application/json" in content_type
            or "application/x-www-form-urlencoded" in content_type
        )

        if request.method in ("POST", "PUT", "PATCH") and is_textual:
            body = await request.body()
            if len(body) > self._max_body_bytes:
                increment_metric("rejected_requests_total", reason="body_too_large")
                return self._reject(
                    "request_too_large", "Request body exceeds the maximum allowed size.", 413
                )
            if body:
                try:
                    decoded = body.decode("utf-8", errors="strict")
                except UnicodeDecodeError:
                    increment_metric("rejected_requests_total", reason="invalid_encoding")
                    return self._reject(
                        "invalid_encoding", "Request body must be valid UTF-8.", 400
                    )
                if contains_control_characters(decoded):
                    increment_metric("rejected_requests_total", reason="control_characters")
                    return self._reject(
                        "invalid_input",
                        "Request body contains disallowed control characters.",
                        400,
                    )
            # Body has been consumed; re-inject it so downstream handlers can read it.
            request._body = body  # noqa: SLF001 - Starlette's supported re-read seam

        return await call_next(request)


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """Attach standard hardening headers to every response (config-driven)."""

    def __init__(self, app) -> None:
        super().__init__(app)
        sec = settings.security
        headers = dict(_STATIC_SECURITY_HEADERS)
        if sec.hsts_enabled:
            headers["Strict-Transport-Security"] = "max-age=63072000; includeSubDomains"
        if sec.content_security_policy:
            headers["Content-Security-Policy"] = sec.content_security_policy
        if sec.permissions_policy:
            headers["Permissions-Policy"] = sec.permissions_policy
        self._headers = headers

    async def dispatch(self, request: Request, call_next):  # type: ignore[override]
        response = await call_next(request)
        for header, value in self._headers.items():
            response.headers.setdefault(header, value)
        return response


class MaintenanceModeMiddleware(BaseHTTPMiddleware):
    """When maintenance mode is on, short-circuit all but the health probe."""

    async def dispatch(self, request: Request, call_next):  # type: ignore[override]
        if request.url.path not in (settings.api.health_url, "/"):
            return JSONResponse(
                status_code=503,
                content={
                    "success": False,
                    "error": {
                        "code": "service_unavailable",
                        "message": "Service temporarily unavailable for maintenance.",
                        "details": [],
                    },
                },
            )
        return await call_next(request)


def register_middleware(app: FastAPI) -> None:
    """
    Register the middleware stack in the correct order.

    Starlette runs middleware in reverse registration order for the *request*
    path, so the LAST added runs FIRST. We add context last so it wraps
    everything — the request id is available to all inner middleware, metrics,
    and the exception handlers.

    Effective request order (outermost → innermost):
        context → access log → performance → rate limit → sanitization →
        security headers → maintenance → routing
    """
    obs = settings.observability

    if settings.features.enable_maintenance_mode:
        app.add_middleware(MaintenanceModeMiddleware)

    if settings.security.security_headers_enabled:
        app.add_middleware(SecurityHeadersMiddleware)

    if obs.input_sanitization_enabled:
        app.add_middleware(
            InputSanitizationMiddleware, max_body_bytes=obs.max_request_body_bytes
        )

    if settings.security.rate_limit_enabled:
        app.add_middleware(RateLimitMiddleware)

    if obs.performance_monitoring_enabled:
        app.add_middleware(
            PerformanceMonitoringMiddleware, slow_request_ms=obs.slow_request_ms
        )

    app.add_middleware(AccessLogMiddleware)
    # Added last → runs first → context ready for everything above.
    app.add_middleware(RequestContextMiddleware)
