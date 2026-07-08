"""
Thin, import-cycle-free helpers for emitting metrics from anywhere.

Modules deep in the request path (middleware, error monitoring) need to bump a
counter without importing the whole observability package or risking a circular
import. These free functions resolve the process-wide collector lazily and are
safe to call before the app is fully assembled.
"""

from __future__ import annotations


def increment_metric(name: str, value: float = 1.0, **labels: str) -> None:
    """Increment a named counter on the default metrics collector."""
    from app.core.observability.metrics import get_metrics_collector

    get_metrics_collector().increment(name, value, **labels)


def set_gauge_metric(name: str, value: float) -> None:
    """Set a named gauge on the default metrics collector."""
    from app.core.observability.metrics import get_metrics_collector

    get_metrics_collector().set_gauge(name, value)
