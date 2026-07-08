"""
Observability package — metrics, error monitoring, and input sanitization.

Groups the enterprise monitoring primitives behind stable interfaces so backends
(in-process now; Prometheus/Sentry later) are swapped via configuration without
touching call sites. Re-exports the common surface for convenient imports.
"""

from app.core.observability.error_monitoring import (
    ErrorContext,
    ErrorReporter,
    LoggingErrorReporter,
    NullErrorReporter,
    get_error_reporter,
    report_exception,
    set_error_reporter,
)
from app.core.observability.metrics import (
    InMemoryMetricsCollector,
    MetricsCollector,
    MetricsSnapshot,
    default_metrics_collector,
    get_metrics_collector,
    render_json,
    render_prometheus,
)
from app.core.observability.sanitization import (
    contains_control_characters,
    sanitize_text,
)

__all__ = [
    # metrics
    "MetricsCollector",
    "InMemoryMetricsCollector",
    "MetricsSnapshot",
    "default_metrics_collector",
    "get_metrics_collector",
    "render_json",
    "render_prometheus",
    # error monitoring
    "ErrorReporter",
    "ErrorContext",
    "LoggingErrorReporter",
    "NullErrorReporter",
    "get_error_reporter",
    "set_error_reporter",
    "report_exception",
    # sanitization
    "sanitize_text",
    "contains_control_characters",
]
