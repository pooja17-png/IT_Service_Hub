"""
Error monitoring structure — one seam for capturing unhandled failures.

The global exception handler funnels every unexpected 5xx through an
:class:`ErrorReporter` so there is exactly one place errors are captured,
enriched with request context, and forwarded. The default
:class:`LoggingErrorReporter` records a structured event to the ``app.errors``
logger (always on, zero dependencies). When an operator sets an
``error_monitoring_dsn``, the factory can return a real SDK-backed reporter
(e.g. Sentry) instead — **no handler changes**, matching the extensibility
mandate.

Reporters must never raise: a failure while reporting an error must not mask the
original error or crash the response path, so every reporter is wrapped in a
defensive guard by :func:`report_exception`.
"""

from __future__ import annotations

import logging
from abc import ABC, abstractmethod
from dataclasses import dataclass

from app.core.metrics_bridge import increment_metric
from app.core.request_context import get_client_ip, get_request_id, get_user_agent

logger = logging.getLogger("app.errors")


@dataclass(frozen=True)
class ErrorContext:
    """The request-scoped facts attached to a captured error."""

    request_id: str | None
    method: str
    path: str
    client_ip: str | None
    user_agent: str | None


class ErrorReporter(ABC):
    """Interface every error-capture backend implements."""

    @abstractmethod
    def capture(self, exc: BaseException, context: ErrorContext) -> None:
        """Record one unhandled exception with its request context."""


class LoggingErrorReporter(ErrorReporter):
    """Default reporter — emits a structured, correlated error log with traceback."""

    def capture(self, exc: BaseException, context: ErrorContext) -> None:
        logger.error(
            "Unhandled exception %s on %s %s [request_id=%s client_ip=%s]",
            type(exc).__name__,
            context.method,
            context.path,
            context.request_id,
            context.client_ip,
            exc_info=exc,
        )


class NullErrorReporter(ErrorReporter):
    """No-op reporter used when error monitoring is disabled by config."""

    def capture(self, exc: BaseException, context: ErrorContext) -> None:  # noqa: D102
        return None


def _build_reporter() -> ErrorReporter:
    """Select the reporter from configuration (imported lazily to avoid cycles)."""
    from app.core.config import settings

    obs = settings.observability
    if not obs.error_monitoring_enabled:
        return NullErrorReporter()
    # A populated DSN would select an SDK-backed reporter here; until that
    # backend is added we log structurally, which is always safe and useful.
    return LoggingErrorReporter()


_reporter: ErrorReporter | None = None


def get_error_reporter() -> ErrorReporter:
    """Return the process-wide reporter, building it once from config."""
    global _reporter
    if _reporter is None:
        _reporter = _build_reporter()
    return _reporter


def set_error_reporter(reporter: ErrorReporter | None) -> None:
    """Override the reporter (tests / runtime backend swap)."""
    global _reporter
    _reporter = reporter


def report_exception(exc: BaseException, *, method: str, path: str) -> None:
    """Capture an exception through the active reporter — never raises.

    Also increments the unhandled-error metric so 5xx spikes are visible on the
    metrics endpoint even if the log sink is elsewhere.
    """
    try:
        increment_metric("unhandled_exceptions_total")
    except Exception:  # noqa: BLE001 - metrics must never break error reporting
        pass

    context = ErrorContext(
        request_id=get_request_id(),
        method=method,
        path=path,
        client_ip=get_client_ip(),
        user_agent=get_user_agent(),
    )
    try:
        get_error_reporter().capture(exc, context)
    except Exception:  # noqa: BLE001 - reporting failure must not mask the original
        logger.exception("Error reporter failed while capturing an exception.")
