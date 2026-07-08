"""
Datetime helpers.

Postgres (with ``DateTime(timezone=True)``) returns timezone-aware datetimes, but
SQLite — used by the test suite — returns *naive* ones for the same column type.
Comparing a naive and an aware datetime raises ``TypeError``. :func:`ensure_aware`
normalizes any value to UTC-aware so time comparisons in the domain models are
backend-portable.
"""

from __future__ import annotations

from datetime import datetime, timezone


def utcnow() -> datetime:
    """Current time as a timezone-aware UTC datetime."""
    return datetime.now(tz=timezone.utc)


def ensure_aware(value: datetime) -> datetime:
    """Return ``value`` as UTC-aware, assuming UTC if it is naive."""
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value
